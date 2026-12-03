import { NextResponse } from "next/server";
import { getDatabaseProvider } from "@/lib/db";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    databaseProvider: getDatabaseProvider(),
    openAiConfigured: Boolean(process.env.OPENAI_API_KEY),
    smtpConfigured: Boolean(process.env.SMTP_HOST && process.env.SMTP_USER),
  });
}
