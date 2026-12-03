import { describe, expect, it } from "vitest";
import { sanitizeText, sanitizeUrl, slugify } from "@/lib/security/sanitize";
import { checkRateLimit } from "@/lib/security/rate-limit";
import {
  hashPasswordScrypt,
  verifyPasswordScrypt,
} from "@/lib/db/local-sqlite";
import {
  createSignedSessionToken,
  verifySignedSessionToken,
} from "@/lib/auth/session";
import {
  contactMessageSchema,
  projectSchema,
  skillSchema,
} from "@/lib/validation/schemas";

describe("Security & Validation Primitives", () => {
  it("strips dangerous script tags and event handlers while preserving markdown", () => {
    const raw =
      'Hello **world** <script>alert(1)</script><iframe src="evil"></iframe> onclick="steal()"';
    const clean = sanitizeText(raw);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("<iframe");
    expect(clean).not.toContain("onclick=");
    expect(clean).toContain("Hello **world**");
  });

  it("blocks javascript: and data: URLs while allowing safe https and relative paths", () => {
    expect(sanitizeUrl("javascript:alert(1)")).toBeNull();
    expect(sanitizeUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(sanitizeUrl("//evil.com/phish")).toBeNull();
    expect(sanitizeUrl("https://github.com/test")).toBe("https://github.com/test");
    expect(sanitizeUrl("/uploads/cv.pdf")).toBe("/uploads/cv.pdf");
    expect(sanitizeUrl("mailto:test@example.com")).toBe("mailto:test@example.com");
  });

  it("generates clean URL slugs", () => {
    expect(slugify("CortexGraph — Enterprise RAG v2.0!")).toBe(
      "cortexgraph-enterprise-rag-v2-0"
    );
  });

  it("enforces sliding-window rate limiting", () => {
    const ns = `test_ns_${Date.now()}`;
    expect(checkRateLimit(ns, "visitor_1", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(ns, "visitor_1", 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(ns, "visitor_1", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("hashes and verifies admin passwords with scrypt", () => {
    const hash = hashPasswordScrypt("UltraSecure!2026");
    expect(hash.startsWith("scrypt:")).toBe(true);
    expect(verifyPasswordScrypt("UltraSecure!2026", hash)).toBe(true);
    expect(verifyPasswordScrypt("WrongPassword", hash)).toBe(false);
  });

  it("signs session tokens and rejects tampered payloads", () => {
    const token = createSignedSessionToken({
      id: "admin-123",
      email: "admin@neuralfolio.dev",
      full_name: "Admin",
      role: "super_admin",
    });
    const verified = verifySignedSessionToken(token);
    expect(verified?.sub).toBe("admin-123");
    expect(verified?.role).toBe("super_admin");

    const tampered = token.slice(0, -4) + "AAAA";
    expect(verifySignedSessionToken(tampered)).toBeNull();
  });

  it("validates contact, skill, and project Zod schemas strictly", () => {
    expect(
      contactMessageSchema.safeParse({
        sender_name: "A",
        sender_email: "not-an-email",
        subject: "Hi",
        message: "short",
      }).success
    ).toBe(false);

    expect(
      skillSchema.safeParse({
        name: "PyTorch",
        category: "Deep Learning",
        proficiency: 120,
      }).success
    ).toBe(false);

    const validProj = projectSchema.safeParse({
      title: "Neural Search Engine",
      summary: "Production semantic retrieval architecture over pgvector.",
      description: "Full technical breakdown of hybrid dense + sparse retrieval.",
      github_url: "javascript:alert(1)",
      tech_stack: ["Python", "pgvector"],
    });
    expect(validProj.success).toBe(true);
    if (validProj.success) {
      expect(validProj.data.github_url).toBeNull();
    }
  });
});
