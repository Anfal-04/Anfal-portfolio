import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { chatRequestSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp, hashIp, sanitizeText } from "@/lib/security/sanitize";
import { runPortfolioAssistant } from "@/lib/ai/agent";
import { logServer } from "@/lib/security/logger";
import type { ChatStreamEvent } from "@/types/ai";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const sessionToken = searchParams.get("sessionToken");
  const repo = getRepository();
  const settings = await repo.getSiteSettings();

  if (!sessionToken) {
    return NextResponse.json({
      enabled: settings.chatbot_enabled,
      name: settings.chatbot_name,
      welcomeMessage: settings.chatbot_welcome_message,
      suggestedQuestions: settings.chatbot_suggested_questions,
      messages: [],
    });
  }

  const conv = await repo.getConversationByToken(sessionToken);
  const messages = conv ? await repo.getConversationMessages(conv.id, 40) : [];

  return NextResponse.json({
    enabled: settings.chatbot_enabled,
    name: settings.chatbot_name,
    welcomeMessage: settings.chatbot_welcome_message,
    suggestedQuestions: settings.chatbot_suggested_questions,
    conversationId: conv?.id ?? null,
    messages,
  });
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  const repo = getRepository();
  const ipHash = hashIp(getClientIp(request));

  try {
    const settings = await repo.getSiteSettings();
    if (!settings.chatbot_enabled) {
      return NextResponse.json(
        { error: "The AI assistant is currently disabled by the site administrator." },
        { status: 503 }
      );
    }

    // Per-visitor request throttling
    const rate = checkRateLimit(
      "chatbot",
      ipHash,
      settings.ai_rate_limit_per_min || 15,
      60 * 1000
    );
    if (!rate.allowed) {
      await repo.recordChatbotUsage({
        conversation_id: null,
        model: settings.ai_model,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        estimated_cost_usd: 0,
        tools_invoked: [],
        status: "rate_limited",
        error_message: "Per-minute rate limit exceeded",
        visitor_ip_hash: ipHash,
      });
      return NextResponse.json(
        {
          error: `Rate limit reached. Please wait ${rate.resetAfterSeconds}s before sending another question.`,
        },
        { status: 429 }
      );
    }

    // Budget circuit breaker
    const spend = await repo.getChatbotSpendSummary();
    if (
      process.env.OPENAI_API_KEY &&
      ((settings.ai_daily_budget_usd > 0 &&
        spend.todayUsd >= settings.ai_daily_budget_usd) ||
        (settings.ai_monthly_budget_usd > 0 &&
          spend.monthUsd >= settings.ai_monthly_budget_usd))
    ) {
      await repo.recordChatbotUsage({
        conversation_id: null,
        model: settings.ai_model,
        prompt_tokens: 0,
        completion_tokens: 0,
        total_tokens: 0,
        estimated_cost_usd: 0,
        tools_invoked: [],
        status: "budget_exceeded",
        error_message: "Configured daily or monthly AI spend cap reached",
        visitor_ip_hash: ipHash,
      });
      return NextResponse.json(
        {
          error:
            "AI assistant budget cap temporarily reached. Please use the Contact form to reach the engineer directly.",
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = chatRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid question (1–2000 characters)." },
        { status: 400 }
      );
    }

    const cleanMessage = sanitizeText(parsed.data.message, 2000);
    const sessionToken = parsed.data.sessionToken;

    const conversation = await repo.getOrCreateConversation(
      sessionToken,
      ipHash,
      cleanMessage
    );

    const priorMessages = await repo.getConversationMessages(conversation.id, 16);

    await repo.addChatbotMessage({
      conversation_id: conversation.id,
      role: "user",
      content: cleanMessage,
      tools_used: [],
      sources: [],
      prompt_tokens: 0,
      completion_tokens: 0,
      latency_ms: 0,
    });

    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        const sendEvent = (payload: ChatStreamEvent) => {
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`)
          );
        };

        try {
          sendEvent({
            type: "meta",
            conversationId: conversation.id,
            sessionToken,
          });

          const result = await runPortfolioAssistant(
            cleanMessage,
            priorMessages.map((m) => ({ role: m.role, content: m.content })),
            {
              onTool: (toolName) => sendEvent({ type: "tool", toolName }),
              onToken: (content) => sendEvent({ type: "token", content }),
            }
          );

          const latencyMs = Date.now() - startTime;

          if (result.sources.length > 0) {
            sendEvent({ type: "sources", sources: result.sources });
          }

          await repo.addChatbotMessage({
            conversation_id: conversation.id,
            role: "assistant",
            content: result.answer,
            tools_used: result.toolsUsed,
            sources: result.sources,
            prompt_tokens: result.promptTokens,
            completion_tokens: result.completionTokens,
            latency_ms: latencyMs,
          });

          await repo.recordChatbotUsage({
            conversation_id: conversation.id,
            model: result.model,
            prompt_tokens: result.promptTokens,
            completion_tokens: result.completionTokens,
            total_tokens: result.totalTokens,
            estimated_cost_usd: result.estimatedCostUsd,
            tools_invoked: result.toolsUsed,
            status: result.mode === "openai_langgraph" ? "success" : "fallback",
            error_message: null,
            visitor_ip_hash: ipHash,
          });

          sendEvent({
            type: "done",
            usage: {
              promptTokens: result.promptTokens,
              completionTokens: result.completionTokens,
              totalTokens: result.totalTokens,
              estimatedCostUsd: result.estimatedCostUsd,
              model: result.model,
              mode: result.mode,
            },
          });
        } catch (err) {
          logServer("error", { event: "chat_stream_error", error: err });
          await repo.recordChatbotUsage({
            conversation_id: conversation.id,
            model: settings.ai_model,
            prompt_tokens: 0,
            completion_tokens: 0,
            total_tokens: 0,
            estimated_cost_usd: 0,
            tools_invoked: [],
            status: "error",
            error_message: err instanceof Error ? err.message : "Unknown error",
            visitor_ip_hash: ipHash,
          });
          sendEvent({
            type: "error",
            error: "An error interrupted the AI response. Please retry.",
          });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    logServer("error", { event: "chat_endpoint_failed", error });
    return NextResponse.json(
      { error: "Unable to process chat request." },
      { status: 500 }
    );
  }
}
