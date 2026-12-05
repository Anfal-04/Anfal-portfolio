import { describe, expect, it, vi, afterEach } from "vitest";
import nodemailer from "nodemailer";
import { contactMessageSchema } from "@/lib/validation/schemas";
import { sendContactNotificationEmail } from "@/lib/email/mailer";
import { LocalSqliteRepository } from "@/lib/db/local-sqlite";

describe("Contact Email, Anti-Spam & Admin CRUD Upgrades", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  it("validates contact form fields and preserves honeypot field", () => {
    const valid = contactMessageSchema.safeParse({
      sender_name: "Sarah Khan",
      sender_email: "sarah@example.com",
      message: "Hello, we would like to discuss an ML internship role.",
      website: "",
    });
    expect(valid.success).toBe(true);

    const invalidEmail = contactMessageSchema.safeParse({
      sender_name: "Sarah Khan",
      sender_email: "invalid-email",
      message: "Hello, we would like to discuss an ML internship role.",
    });
    expect(invalidEmail.success).toBe(false);
  });

  it("sends Gmail SMTP email with Reply-To, timestamp, and complete message when configured", async () => {
    process.env.SMTP_HOST = "smtp.gmail.com";
    process.env.SMTP_PORT = "465";
    process.env.SMTP_SECURE = "true";
    process.env.SMTP_USER = "alianfal955@gmail.com";
    process.env.SMTP_PASS = "test-app-password";
    process.env.CONTACT_NOTIFICATION_EMAIL = "alianfal955@gmail.com";

    const sendMailMock = vi.fn().mockResolvedValue({ messageId: "<msg-123>" });
    const createTransportSpy = vi
      .spyOn(nodemailer, "createTransport")
      .mockReturnValue({ sendMail: sendMailMock } as never);

    const result = await sendContactNotificationEmail({
      senderName: "Recruiter Jane",
      senderEmail: "jane@company.com",
      inquiryType: "hiring",
      subject: "Portfolio Inquiry from Recruiter Jane",
      message: "We saw your Scikit-learn project and want to schedule an interview.",
      submittedAt: "2026-12-06T10:00:00.000Z",
    });

    expect(result.sent).toBe(true);
    expect(result.provider).toBe("smtp");
    expect(createTransportSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        host: "smtp.gmail.com",
        port: 465,
        secure: true,
      })
    );
    expect(sendMailMock).toHaveBeenCalledWith(
      expect.objectContaining({
        to: "alianfal955@gmail.com",
        replyTo: "jane@company.com",
      })
    );
    const mailArgs = sendMailMock.mock.calls[0]?.[0] as { text: string; html: string };
    expect(mailArgs.text).toContain("Recruiter Jane");
    expect(mailArgs.text).toContain("jane@company.com");
    expect(mailArgs.text).toContain("2026-12-06T10:00:00.000Z");
    expect(mailArgs.html).toContain("Recruiter Jane");
  });

  it("supports full admin CRUD for skills, certificates, social links, and contact messages", async () => {
    const repo = new LocalSqliteRepository(":memory:");

    // Edit existing skill percentage & name
    const skills = await repo.listSkills();
    const updatedSkill = await repo.updateSkill(skills[0].id, {
      proficiency: 95,
      name: `${skills[0].name} Pro`,
    });
    expect(updatedSkill.proficiency).toBe(95);
    expect(updatedSkill.name).toContain("Pro");

    // Add, edit, and delete certificate
    const cert = await repo.createAchievement({
      title: "Deep Learning Specialization",
      issuer: "DeepLearning.AI",
      achieved_date: "2026-05",
      category: "Certificate",
      description: "Verified certificate",
      credential_url: "/uploads/cert-sample.pdf",
      sort_order: 99,
    });
    const editedCert = await repo.updateAchievement(cert.id, {
      title: "Deep Learning Specialization (Honors)",
    });
    expect(editedCert.title).toBe("Deep Learning Specialization (Honors)");
    await repo.deleteAchievement(cert.id);
    const allAch = await repo.listAchievements();
    expect(allAch.some((a) => a.id === cert.id)).toBe(false);

    // Edit social link
    const links = await repo.listSocialLinks(true);
    const editedLink = await repo.updateSocialLink(links[0].id, {
      label: "Updated Handle",
    });
    expect(editedLink.label).toBe("Updated Handle");

    // Contact message read/unread & delete flow
    const msg = await repo.createContactMessage({
      sender_name: "Test Visitor",
      sender_email: "visitor@test.com",
      subject: "Test Inquiry",
      company: null,
      inquiry_type: "general",
      message: "Checking full inbox workflow end to end.",
      ip_hash: "hash_test",
    });
    expect(msg.status).toBe("unread");

    const readMsg = await repo.updateContactMessage(msg.id, { status: "read" });
    expect(readMsg.status).toBe("read");

    const unreadAgain = await repo.updateContactMessage(msg.id, { status: "unread" });
    expect(unreadAgain.status).toBe("unread");

    await repo.deleteContactMessage(msg.id);
    const remaining = await repo.listContactMessages();
    expect(remaining.some((m) => m.id === msg.id)).toBe(false);
  });
});
