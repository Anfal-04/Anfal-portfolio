import crypto from "node:crypto";

/**
 * Sanitizes plain text input by removing null bytes and dangerous HTML tags/scripts
 * while preserving readable markdown and punctuation.
 */
export function sanitizeText(input: string, maxLength = 20000): string {
  return input
    .replace(/\0/g, "")
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, "")
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, "")
    .trim()
    .slice(0, maxLength);
}

/**
 * Validates and sanitizes URLs to prevent javascript:, vbscript:, or unexpected URI schemes.
 * Allows relative paths starting with "/" or safe http/https/mailto URLs.
 */
export function sanitizeUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (["http:", "https:", "mailto:"].includes(parsed.protocol)) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Generates a URL-safe slug from any title.
 */
export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

/**
 * Hashes visitor IP addresses with a server-side salt so raw IPs are never stored.
 */
export function hashIp(ip: string): string {
  const salt = process.env.ADMIN_SESSION_SECRET || "neuralfolio-ip-hash-salt";
  return crypto
    .createHash("sha256")
    .update(`${salt}:${ip}`)
    .digest("hex")
    .slice(0, 24);
}

/**
 * Extracts client IP address safely from Next.js Request headers.
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return (
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip") ||
    "127.0.0.1"
  );
}
