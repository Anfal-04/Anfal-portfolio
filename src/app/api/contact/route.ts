import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { contactMessageSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp, hashIp, sanitizeText } from "@/lib/security/sanitize";
import { sendContactNotificationEmail } from "@/lib/email/mailer";
import { logServer } from "@/lib/security/logger";

const DUPLICATE_WINDOW_MS = 2 * 60 * 1000;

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
          error: "Please check your name, email, and message.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    // Honeypot anti-spam check: bots often fill hidden `website` fields
    if (parsed.data.website && parsed.data.website.trim().length > 0) {
      logServer("warn", {
        event: "contact_honeypot_triggered",
        details: { ipHash },
      });
      return NextResponse.json(
        {
          message: "Thank you — your message has been received.",
          emailNotificationSent: false,
        },
        { status: 201 }
      );
    }

    const senderName = sanitizeText(parsed.data.sender_name, 120);
    const senderEmail = parsed.data.sender_email.trim().toLowerCase();
    const cleanMessage = sanitizeText(parsed.data.message, 5000);
    const subject = sanitizeText(
      parsed.data.subject || `Portfolio Inquiry from ${senderName}`,
      200
    );

    const repo = getRepository();

    // Prevent accidental duplicate submissions within 2 minutes
    const existingMessages = await repo.listContactMessages();
    const now = Date.now();
    const normalizedIncoming = cleanMessage.toLowerCase().replace(/\s+/g, " ").trim();
    // Persistent (database-backed) rate limit: the in-memory limiter above is
    // per serverless instance, so also count recent stored messages per visitor.
    const recentFromVisitor = existingMessages.filter(
      (m) =>
        m.ip_hash === ipHash &&
        now - new Date(m.created_at).getTime() < 10 * 60 * 1000
    ).length;
    if (recentFromVisitor >= 5) {
      return NextResponse.json(
        { error: "Too many messages sent. Please try again in a few minutes." },
        { status: 429 }
      );
    }

    const isDuplicate = existingMessages.some((existing) => {
      const ageMs = now - new Date(existing.created_at).getTime();
      if (ageMs < 0 || ageMs > DUPLICATE_WINDOW_MS) return false;
      const sameSender =
        existing.sender_email.toLowerCase() === senderEmail ||
        (existing.ip_hash && existing.ip_hash === ipHash);
      const sameBody =
        existing.message.toLowerCase().replace(/\s+/g, " ").trim() ===
        normalizedIncoming;
      return Boolean(sameSender && sameBody);
    });

    if (isDuplicate) {
      return NextResponse.json(
        {
          error:
            "This message was already submitted moments ago. Thank you for reaching out!",
        },
        { status: 409 }
      );
    }

    const created = await repo.createContactMessage({
      sender_name: senderName,
      sender_email: senderEmail,
      subject,
      company: parsed.data.company ? sanitizeText(parsed.data.company, 120) : null,
      inquiry_type: parsed.data.inquiry_type,
      message: cleanMessage,
      ip_hash: ipHash,
    });

    const profile = await repo.getProfile();
    const emailResult = await sendContactNotificationEmail({
      senderName: created.sender_name,
      senderEmail: created.sender_email,
      company: created.company,
      inquiryType: created.inquiry_type,
      subject: created.subject,
      message: created.message,
      submittedAt: created.created_at,
      recipientEmail: profile.contact_email,
    });

    return NextResponse.json(
      {
        message: emailResult.sent
          ? "Thank you — your message has been delivered!"
          : "Thank you — your message has been saved!",
        id: created.id,
        emailNotificationSent: emailResult.sent,
        emailProvider: emailResult.provider ?? null,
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
