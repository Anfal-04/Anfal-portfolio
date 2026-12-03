import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { achievementSchema } from "@/lib/validation/schemas";
import { sanitizeText } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const achievements = await getRepository().listAchievements();
  return NextResponse.json({ achievements });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;
  const body = await request.json();
  const parsed = achievementSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }
  const d = parsed.data;
  const created = await getRepository().createAchievement({
    title: sanitizeText(d.title, 180),
    issuer: sanitizeText(d.issuer, 140),
    achieved_date: d.achieved_date,
    category: sanitizeText(d.category, 60),
    description: sanitizeText(d.description, 1000),
    credential_url: d.credential_url ?? null,
    sort_order: d.sort_order,
  });
  revalidatePortfolioPaths();
  return NextResponse.json({ achievement: created }, { status: 201 });
}
