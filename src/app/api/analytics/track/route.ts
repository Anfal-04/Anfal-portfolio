import { NextRequest, NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { analyticsTrackSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { getClientIp, hashIp } from "@/lib/security/sanitize";

export async function POST(request: NextRequest) {
  try {
    const ipHash = hashIp(getClientIp(request));
    const limit = checkRateLimit("analytics", ipHash, 60, 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const repo = getRepository();
    const settings = await repo.getSiteSettings();
    if (!settings.analytics_enabled) {
      return NextResponse.json({ ok: true, skipped: true });
    }

    const body = await request.json();
    const parsed = analyticsTrackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    await repo.recordAnalyticsEvent({
      path: parsed.data.path.slice(0, 300),
      referrer: parsed.data.referrer ? parsed.data.referrer.slice(0, 500) : null,
      device_type: parsed.data.device_type,
      session_hash: parsed.data.session_hash,
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
