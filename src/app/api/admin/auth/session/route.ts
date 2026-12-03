import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { getDatabaseProvider } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getAdminSession();
  return NextResponse.json({
    authenticated: Boolean(user),
    user,
    provider: getDatabaseProvider(),
  });
}
