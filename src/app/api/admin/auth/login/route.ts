import { NextRequest, NextResponse } from "next/server";
import { loginAdmin } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp, hashIp } from "@/lib/security/sanitize";
import { logServer } from "@/lib/security/logger";

export async function POST(request: NextRequest) {
  try {
    const ipHash = hashIp(getClientIp(request));
    const limit = checkRateLimit("admin_login", ipHash, 10, 15 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Too many login attempts. Retry in ${limit.resetAfterSeconds}s.`,
        },
        { status: 429 }
      );
    }

    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password." },
        { status: 400 }
      );
    }

    const result = await loginAdmin(parsed.data.email, parsed.data.password);
    if (!result.user) {
      logServer("warn", {
        event: "admin_login_failed",
        details: { email: parsed.data.email, ipHash },
      });
      return NextResponse.json(
        { error: result.error || "Invalid credentials." },
        { status: 401 }
      );
    }

    logServer("info", {
      event: "admin_login_success",
      details: { userId: result.user.id, role: result.user.role },
    });
    return NextResponse.json({ user: result.user });
  } catch (error) {
    logServer("error", { event: "admin_login_error", error });
    return NextResponse.json({ error: "Login failed." }, { status: 500 });
  }
}
