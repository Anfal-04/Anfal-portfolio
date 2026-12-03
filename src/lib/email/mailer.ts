import nodemailer from "nodemailer";
import { logServer } from "@/lib/security/logger";

export interface ContactEmailPayload {
  senderName: string;
  senderEmail: string;
  company?: string | null;
  inquiryType: string;
  subject: string;
  message: string;
}

export async function sendContactNotificationEmail(
  payload: ContactEmailPayload
): Promise<{ sent: boolean; reason?: string }> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const to = process.env.CONTACT_NOTIFICATION_EMAIL;

  if (!host || !user || !pass || !to) {
    return {
      sent: false,
      reason: "SMTP environment variables not configured; message persisted in database.",
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: `"Portfolio Contact" <${user}>`,
      to,
      replyTo: payload.senderEmail,
      subject: `[Portfolio · ${payload.inquiryType.toUpperCase()}] ${payload.subject}`,
      text: [
        `New inquiry from ${payload.senderName} (${payload.senderEmail})`,
        payload.company ? `Company: ${payload.company}` : null,
        `Category: ${payload.inquiryType}`,
        "",
        payload.message,
      ]
        .filter(Boolean)
        .join("\n"),
    });

    return { sent: true };
  } catch (error) {
    logServer("error", {
      event: "smtp_contact_delivery_failed",
      error,
    });
    return { sent: false, reason: "SMTP delivery failed; message saved in database." };
  }
}
