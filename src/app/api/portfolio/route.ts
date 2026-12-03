import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { logServer } from "@/lib/security/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const repo = getRepository();
    const snapshot = await repo.getPublicPortfolioSnapshot();
    return NextResponse.json(snapshot, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    logServer("error", { event: "public_portfolio_fetch_failed", error });
    return NextResponse.json(
      { error: "Failed to load portfolio data." },
      { status: 500 }
    );
  }
}
