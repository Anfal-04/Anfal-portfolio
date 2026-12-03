import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { syncPortfolioKnowledgeBase } from "@/lib/ai/knowledge-sync";
import { logServer } from "@/lib/security/logger";

export async function POST() {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin"]);
  if (errorResponse) return errorResponse;

  try {
    const result = await syncPortfolioKnowledgeBase();
    return NextResponse.json(result);
  } catch (error) {
    logServer("error", { event: "knowledge_sync_failed", error });
    return NextResponse.json(
      { error: "Failed to synchronize knowledge base." },
      { status: 500 }
    );
  }
}
