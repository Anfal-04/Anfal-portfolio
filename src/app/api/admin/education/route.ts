import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { educationSchema } from "@/lib/validation/schemas";
import { sanitizeText } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const education = await getRepository().listEducation();
  return NextResponse.json({ education });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;
  const body = await request.json();
  const parsed = educationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const created = await getRepository().createEducation({
    institution: sanitizeText(d.institution, 160),
    degree: sanitizeText(d.degree, 140),
    field_of_study: sanitizeText(d.field_of_study, 140),
    location: sanitizeText(d.location, 140),
    start_date: d.start_date,
    end_date: d.end_date ?? null,
    gpa: d.gpa ?? null,
    thesis_title: d.thesis_title ? sanitizeText(d.thesis_title, 300) : null,
    coursework: d.coursework,
    honors: d.honors,
    sort_order: d.sort_order,
  });
  revalidatePortfolioPaths();
  return NextResponse.json({ education: created }, { status: 201 });
}
