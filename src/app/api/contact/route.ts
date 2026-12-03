import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { contactMessageSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp, hashIp, sanitizeText } from "@/lib/security/sanitize";
import { sendContactNotificationEmail } from "@/lib/email/mailer";
import { logServer } from "@/lib/security/logger";

export async function POST(request: NextRequest) {
  try {
    const ipHash = hashIp(getClientIp(request));
    const limit = checkRateLimit("contact", ipHash, 5, 10 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Too many messages sent. Please wait ${limit.resetAfterSeconds}s before trying again.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = contactMessageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const created = await repo.createContactMessage({
      sender_name: sanitizeText(parsed.data.sender_name, 120),
      sender_email: parsed.data.sender_email.toLowerCase(),
      subject: sanitizeText(parsed.data.subject, 200),
      company: parsed.data.company ? sanitizeText(parsed.data.company, 120) : null,
      inquiry_type: parsed.data.inquiry_type,
      message: sanitizeText(parsed.data.message, 5000),
      ip_hash: ipHash,
    });

    const emailResult = await sendContactNotificationEmail({
      senderName: created.sender_name,
      senderEmail: created.sender_email,
      company: created.company,
      inquiryType: created.inquiry_type,
      subject: created.subject,
      message: created.message,
    });

    return NextResponse.json(
      {
        message: "Thank you — your message has been received.",
        id: created.id,
        emailNotificationSent: emailResult.sent,
      },
      { status: 201 }
    );
  } catch (error) {
    logServer("error", { event: "contact_submission_failed", error });
    return NextResponse.json(
      { error: "Unable to submit contact message." },
      { status: 500 }
    );
  }
}
