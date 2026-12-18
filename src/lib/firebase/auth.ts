import { getAdminAuth } from "./admin";

export const FIREBASE_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** Only these emails may administer the portfolio (comma separated). */
export function getAllowedAdminEmails(): string[] {
  const raw = process.env.ADMIN_EMAILS || process.env.INITIAL_ADMIN_EMAIL || "";
  return raw
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedAdminEmail(email: string | undefined | null): boolean {
  if (!email) return false;
  return getAllowedAdminEmails().includes(email.trim().toLowerCase());
}

export interface FirebaseSignInResult {
  ok: boolean;
  idToken?: string;
  error?: string;
}

/**
 * Verifies email/password against Firebase Authentication through the Identity
 * Toolkit REST API (server-side, so the login page needs no Firebase client SDK).
 */
export async function firebaseSignInWithPassword(
  email: string,
  password: string
): Promise<FirebaseSignInResult> {
  const apiKey = process.env.FIREBASE_API_KEY?.trim();
  if (!apiKey) {
    return { ok: false, error: "FIREBASE_API_KEY is not configured on the server." };
  }
  const res = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, returnSecureToken: true }),
      cache: "no-store",
    }
  );
  if (!res.ok) {
    return { ok: false, error: "Invalid email or password." };
  }
  const data = (await res.json()) as { idToken?: string };
  if (!data.idToken) return { ok: false, error: "Invalid email or password." };
  return { ok: true, idToken: data.idToken };
}

export async function createFirebaseSessionCookie(idToken: string): Promise<string> {
  return getAdminAuth().createSessionCookie(idToken, {
    expiresIn: FIREBASE_SESSION_TTL_MS,
  });
}

export async function verifyFirebaseSessionCookie(cookie: string) {
  try {
    // checkRevoked=true so that logout/password change invalidates sessions.
    return await getAdminAuth().verifySessionCookie(cookie, true);
  } catch {
    return null;
  }
}
