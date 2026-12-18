import crypto from "node:crypto";
import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import type { AdminRole, AdminUser } from "@/types/database";
import { getRepository } from "@/lib/db";
import { verifyPasswordScrypt } from "@/lib/auth/password";
import {
  getSupabaseAuthServerClient,
  isSupabaseConfigured,
} from "@/lib/db/supabase-client";
import { isFirebaseConfigured, getAdminAuth } from "@/lib/firebase/admin";
import {
  FIREBASE_SESSION_TTL_MS,
  createFirebaseSessionCookie,
  firebaseSignInWithPassword,
  isAllowedAdminEmail,
  verifyFirebaseSessionCookie,
} from "@/lib/firebase/auth";

const SESSION_COOKIE = "nf_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSessionUser {
  id: string;
  email: string;
  full_name: string;
  role: AdminRole;
}

// Used only outside production when ADMIN_SESSION_SECRET is unset.
const devSessionSecret = crypto.randomBytes(32).toString("hex");

function getSessionSecret(): string {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("ADMIN_SESSION_SECRET must be set (at least 32 characters).");
  }
  return devSessionSecret;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSessionSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createSignedSessionToken(user: AdminSessionUser): string {
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const payloadB64 = Buffer.from(
    JSON.stringify({ sub: user.id, email: user.email, role: user.role, exp }),
    "utf8"
  ).toString("base64url");
  const sig = signPayload(payloadB64);
  return `${payloadB64}.${sig}`;
}

export function verifySignedSessionToken(
  token: string
): { sub: string; email: string; role: AdminRole; exp: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  let expectedSig: string;
  try {
    expectedSig = signPayload(payloadB64);
  } catch {
    return null; // no usable secret: reject every token
  }
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(payloadB64, "base64url").toString("utf8")
    ) as { sub: string; email: string; role: AdminRole; exp: number };
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export async function loginAdmin(
  email: string,
  password: string
): Promise<{ user: AdminSessionUser | null; error?: string }> {
  const normalizedEmail = email.trim().toLowerCase();

  if (isFirebaseConfigured()) {
    // Authorise by allow-list BEFORE contacting Firebase so non-admin accounts
    // get the same generic error and never receive a session.
    if (!isAllowedAdminEmail(normalizedEmail)) {
      return { user: null, error: "Invalid email or password." };
    }
    const signIn = await firebaseSignInWithPassword(normalizedEmail, password);
    if (!signIn.ok || !signIn.idToken) {
      return { user: null, error: signIn.error || "Invalid email or password." };
    }
    const sessionCookie = await createFirebaseSessionCookie(signIn.idToken);
    const decoded = await verifyFirebaseSessionCookie(sessionCookie);
    if (!decoded || !isAllowedAdminEmail(decoded.email)) {
      return { user: null, error: "Invalid email or password." };
    }
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE, sessionCookie, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: Math.floor(FIREBASE_SESSION_TTL_MS / 1000),
    });
    return { user: firebaseSessionUser(decoded.uid, decoded.email ?? normalizedEmail, decoded.name) };
  }

  const repo = getRepository();

  if (isSupabaseConfigured()) {
    const supabaseAuth = await getSupabaseAuthServerClient();
    if (!supabaseAuth) {
      return { user: null, error: "Supabase Auth is not properly configured." };
    }
    const { data, error } = await supabaseAuth.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error || !data.user) {
      return { user: null, error: "Invalid email or password." };
    }

    const adminRecord =
      (await repo.findAdminByAuthUserId(data.user.id)) ??
      (await repo.findAdminByEmail(normalizedEmail));

    if (!adminRecord || !adminRecord.is_active) {
      await supabaseAuth.auth.signOut();
      return {
        user: null,
        error: "Account does not have active admin privileges in admin_users.",
      };
    }

    await repo.updateAdminLastLogin(adminRecord.id);
    return {
      user: {
        id: adminRecord.id,
        email: adminRecord.email,
        full_name: adminRecord.full_name,
        role: adminRecord.role,
      },
    };
  }

  // Local SQLite real credential verification
  const admin = await repo.findAdminByEmail(normalizedEmail);
  if (!admin || !admin.is_active || !admin.password_hash) {
    return { user: null, error: "Invalid email or password." };
  }

  if (!verifyPasswordScrypt(password, admin.password_hash)) {
    return { user: null, error: "Invalid email or password." };
  }

  await repo.updateAdminLastLogin(admin.id);

  const sessionUser: AdminSessionUser = {
    id: admin.id,
    email: admin.email,
    full_name: admin.full_name,
    role: admin.role,
  };

  const token = createSignedSessionToken(sessionUser);
  const hdrs = await headers();
  const forwardedProto = hdrs.get("x-forwarded-proto") || "";
  const isHttps =
    forwardedProto.split(",")[0]?.trim() === "https" ||
    process.env.VERCEL === "1";

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });

  return { user: sessionUser };
}

function firebaseSessionUser(uid: string, email: string, name?: string): AdminSessionUser {
  return {
    id: uid,
    email,
    full_name: name || "Portfolio Administrator",
    role: "super_admin",
  };
}

export async function logoutAdmin(): Promise<void> {
  if (isFirebaseConfigured()) {
    const store = await cookies();
    const cookie = store.get(SESSION_COOKIE)?.value;
    if (cookie) {
      const decoded = await verifyFirebaseSessionCookie(cookie);
      if (decoded) {
        try {
          await getAdminAuth().revokeRefreshTokens(decoded.uid);
        } catch {
          // best effort: the cookie is still deleted below
        }
      }
    }
    store.delete(SESSION_COOKIE);
    return;
  }
  if (isSupabaseConfigured()) {
    const supabaseAuth = await getSupabaseAuthServerClient();
    if (supabaseAuth) {
      await supabaseAuth.auth.signOut();
    }
  }
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE);
}

export async function getAdminSession(): Promise<AdminSessionUser | null> {
  if (isFirebaseConfigured()) {
    const store = await cookies();
    const cookie = store.get(SESSION_COOKIE)?.value;
    if (!cookie) return null;
    const decoded = await verifyFirebaseSessionCookie(cookie);
    if (!decoded || !isAllowedAdminEmail(decoded.email)) return null;
    return firebaseSessionUser(decoded.uid, decoded.email!, decoded.name);
  }

  const repo = getRepository();

  if (isSupabaseConfigured()) {
    const supabaseAuth = await getSupabaseAuthServerClient();
    if (!supabaseAuth) return null;
    const {
      data: { user },
    } = await supabaseAuth.auth.getUser();
    if (!user) return null;
    const admin =
      (await repo.findAdminByAuthUserId(user.id)) ??
      (user.email ? await repo.findAdminByEmail(user.email) : null);
    if (!admin || !admin.is_active) return null;
    return {
      id: admin.id,
      email: admin.email,
      full_name: admin.full_name,
      role: admin.role,
    };
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifySignedSessionToken(token);
  if (!payload) return null;
  const admin: AdminUser | null = await repo.findAdminById(payload.sub);
  if (!admin || !admin.is_active) return null;
  return {
    id: admin.id,
    email: admin.email,
    full_name: admin.full_name,
    role: admin.role,
  };
}

/**
 * Role-based access control guard for admin API route handlers.
 */
export async function requireAdminApi(
  allowedRoles: AdminRole[] = ["super_admin", "admin", "editor"]
): Promise<
  | { session: AdminSessionUser; errorResponse: null }
  | { session: null; errorResponse: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }
  if (!allowedRoles.includes(session.role)) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Insufficient role permissions." },
        { status: 403 }
      ),
    };
  }
  return { session, errorResponse: null };
}
