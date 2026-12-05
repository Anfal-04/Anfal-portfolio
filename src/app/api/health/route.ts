import { NextResponse } from "next/server";
import { getDatabaseProvider } from "@/lib/db";

export async function GET() {
  const smtpConfigured = Boolean(
    process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
  );
  const resendConfigured = Boolean(process.env.RESEND_API_KEY?.trim());

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    databaseProvider: getDatabaseProvider(),
    openAiConfigured: Boolean(process.env.OPENAI_API_KEY),
    smtpConfigured: smtpConfigured || resendConfigured,
    emailProvider: smtpConfigured ? "smtp" : resendConfigured ? "resend" : null,
  });
}
