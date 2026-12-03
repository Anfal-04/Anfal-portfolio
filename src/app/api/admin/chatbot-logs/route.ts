import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const repo = getRepository();
  const [conversations, usage, spend] = await Promise.all([
    repo.listChatbotConversations(40),
    repo.listChatbotUsage(100),
    repo.getChatbotSpendSummary(),
  ]);

  const enrichedConversations = await Promise.all(
    conversations.slice(0, 15).map(async (conv) => ({
      ...conv,
      messages: await repo.getConversationMessages(conv.id, 20),
    }))
  );

  return NextResponse.json({
    conversations: enrichedConversations,
    usage,
    spend,
  });
}
