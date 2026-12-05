import nodemailer from "nodemailer";
import { logServer } from "@/lib/security/logger";

export interface ContactEmailPayload {
  senderName: string;
  senderEmail: string;
  company?: string | null;
  inquiryType: string;
  subject: string;
  message: string;
  submittedAt?: string;
  recipientEmail?: string | null;
}

export interface ContactEmailResult {
  sent: boolean;
  provider?: "smtp" | "resend";
  messageId?: string;
  reason?: string;
}

const DEFAULT_PORTFOLIO_EMAIL = "alianfal955@gmail.com";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatSubmissionTimestamp(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  const validDate = Number.isNaN(date.getTime()) ? new Date() : date;
  const pkt = validDate.toLocaleString("en-US", {
    timeZone: "Asia/Karachi",
    dateStyle: "medium",
    timeStyle: "medium",
  });
  return `${pkt} (PKT) · ${validDate.toISOString()}`;
}

function buildEmailContent(payload: ContactEmailPayload) {
  const timestamp = formatSubmissionTimestamp(payload.submittedAt);
  const subject = `[Portfolio Contact] ${payload.subject} — ${payload.senderName}`;

  const text = [
    "New Portfolio Contact Form Submission",
    "======================================",
    `Visitor Name: ${payload.senderName}`,
    `Visitor Email: ${payload.senderEmail}`,
    payload.company ? `Company: ${payload.company}` : null,
    `Category: ${payload.inquiryType}`,
    `Submitted At: ${timestamp}`,
    "",
    "Message:",
    payload.message,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 640px; margin: 0 auto; background: #070d1f; color: #e2e8f0; border: 1px solid #1e293b; border-radius: 16px; overflow: hidden;">
      <div style="background: linear-gradient(135deg, #1d4ed8, #0ea5e9); padding: 20px 24px;">
        <p style="margin: 0; font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase; color: #dbeafe;">Portfolio Notification</p>
        <h2 style="margin: 6px 0 0; font-size: 20px; color: #ffffff;">New Message from ${escapeHtml(payload.senderName)}</h2>
      </div>
      <div style="padding: 24px; space-y: 16px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
          <tr>
            <td style="padding: 6px 0; color: #94a3b8; width: 130px;">Visitor Name</td>
            <td style="padding: 6px 0; color: #f8fafc; font-weight: 600;">${escapeHtml(payload.senderName)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #94a3b8;">Visitor Email</td>
            <td style="padding: 6px 0;"><a href="mailto:${escapeHtml(payload.senderEmail)}" style="color: #38bdf8; text-decoration: none;">${escapeHtml(payload.senderEmail)}</a></td>
          </tr>
          ${
            payload.company
              ? `<tr><td style="padding: 6px 0; color: #94a3b8;">Company</td><td style="padding: 6px 0; color: #f8fafc;">${escapeHtml(payload.company)}</td></tr>`
              : ""
          }
          <tr>
            <td style="padding: 6px 0; color: #94a3b8;">Submitted At</td>
            <td style="padding: 6px 0; color: #cbd5e1; font-family: monospace; font-size: 12px;">${escapeHtml(timestamp)}</td>
          </tr>
        </table>
        <div style="margin-top: 18px; padding: 16px; background: #0b1328; border: 1px solid #1e293b; border-radius: 12px;">
          <p style="margin: 0 0 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 1.2px; color: #60a5fa;">Complete Message</p>
          <p style="margin: 0; font-size: 14px; line-height: 1.65; white-space: pre-wrap; color: #f1f5f9;">${escapeHtml(payload.message)}</p>
        </div>
        <p style="margin: 18px 0 0; font-size: 12px; color: #94a3b8;">
          Reply directly to this email to respond to <strong>${escapeHtml(payload.senderName)}</strong> (${escapeHtml(payload.senderEmail)}).
        </p>
      </div>
    </div>
  `.trim();

  return { subject, text, html };
}

export async function sendContactNotificationEmail(
  payload: ContactEmailPayload
): Promise<ContactEmailResult> {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  const host = process.env.SMTP_HOST?.trim() || (user ? "smtp.gmail.com" : "");
  const to =
    process.env.CONTACT_NOTIFICATION_EMAIL?.trim() ||
    payload.recipientEmail?.trim() ||
    DEFAULT_PORTFOLIO_EMAIL;

  const { subject, text, html } = buildEmailContent(payload);

  if (host && user && pass) {
    const port = Number(process.env.SMTP_PORT || (host === "smtp.gmail.com" ? 465 : 587));
    const secure = process.env.SMTP_SECURE
      ? process.env.SMTP_SECURE === "true"
      : port === 465;

    try {
      const transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: { user, pass },
      });

      const info = await transporter.sendMail({
        from: `"Portfolio Contact" <${user}>`,
        to,
        replyTo: payload.senderEmail,
        subject,
        text,
        html,
      });

      return {
        sent: true,
        provider: "smtp",
        messageId: info.messageId,
      };
    } catch (error) {
      logServer("error", {
        event: "smtp_contact_delivery_failed",
        error,
      });
      return {
        sent: false,
        provider: "smtp",
        reason: "SMTP delivery failed; message saved in database.",
      };
    }
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const fromAddress =
        process.env.RESEND_FROM_EMAIL?.trim() || "Portfolio Contact <onboarding@resend.dev>";
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromAddress,
          to: [to],
          reply_to: payload.senderEmail,
          subject,
          text,
          html,
        }),
      });
      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Resend HTTP ${res.status}: ${errBody}`);
      }
      const data = (await res.json()) as { id?: string };
      return {
        sent: true,
        provider: "resend",
        messageId: data.id,
      };
    } catch (error) {
      logServer("error", {
        event: "resend_contact_delivery_failed",
        error,
      });
      return {
        sent: false,
        provider: "resend",
        reason: "Resend delivery failed; message saved in database.",
      };
    }
  }

  return {
    sent: false,
    reason:
      "Email credentials (SMTP_USER/SMTP_PASS or RESEND_API_KEY) not configured; message saved in database.",
  };
}
