import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { experienceSchema } from "@/lib/validation/schemas";
import { sanitizeText } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const experience = await getRepository().listExperience();
  return NextResponse.json({ experience });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const parsed = experienceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const created = await getRepository().createExperience({
    role: sanitizeText(d.role, 140),
    company: sanitizeText(d.company, 140),
    company_url: d.company_url ?? null,
    location: sanitizeText(d.location, 140),
    employment_type: d.employment_type,
    start_date: d.start_date,
    end_date: d.is_current ? null : (d.end_date ?? null),
    is_current: d.is_current,
    summary: sanitizeText(d.summary, 1500),
    highlights: d.highlights,
    technologies: d.technologies,
    sort_order: d.sort_order,
  });
  revalidatePortfolioPaths();
  return NextResponse.json({ experience: created }, { status: 201 });
}
