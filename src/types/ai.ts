import type { ChatbotSourceRef } from "./database";

export interface ChatTurnInput {
  sessionToken: string;
  message: string;
}

export interface ChatStreamEvent {
  type: "meta" | "tool" | "token" | "sources" | "done" | "error";
  conversationId?: string;
  sessionToken?: string;
  toolName?: string;
  content?: string;
  sources?: ChatbotSourceRef[];
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
    estimatedCostUsd: number;
    model: string;
    mode: "openai_langgraph" | "grounded_local_rag";
  };
  error?: string;
}

export interface RagRetrievalHit {
  id: string;
  title: string;
  source_type: string;
  content: string;
  score: number;
}
