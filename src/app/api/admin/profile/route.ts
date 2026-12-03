import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { profileUpdateSchema } from "@/lib/validation/schemas";
import { sanitizeText } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const profile = await getRepository().getProfile();
  return NextResponse.json({ profile });
}

export async function PUT(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updated = await getRepository().updateProfile({
    ...d,
    full_name: sanitizeText(d.full_name, 120),
    headline: sanitizeText(d.headline, 200),
    tagline: sanitizeText(d.tagline, 360),
    short_bio: sanitizeText(d.short_bio, 1200),
    full_bio: sanitizeText(d.full_bio, 8000),
    career_objectives: sanitizeText(d.career_objectives, 3000),
    professional_journey: sanitizeText(d.professional_journey, 5000),
    phone: d.phone ?? null,
  });

  revalidatePortfolioPaths();
  return NextResponse.json({ profile: updated });
}
