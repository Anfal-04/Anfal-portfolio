import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const messages = await getRepository().listContactMessages();
  const unreadCount = messages.filter((m) => m.status === "unread").length;

  return NextResponse.json({
    messages,
    unreadCount,
    totalCount: messages.length,
    latestCreatedAt: messages[0]?.created_at ?? null,
  });
}
