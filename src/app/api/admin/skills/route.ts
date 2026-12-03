import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { skillSchema } from "@/lib/validation/schemas";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const skills = await getRepository().listSkills();
  return NextResponse.json({ skills });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const parsed = skillSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const created = await getRepository().createSkill({
    name: d.name,
    category: d.category,
    proficiency: d.proficiency,
    years_experience: d.years_experience,
    description: d.description ?? null,
    icon: d.icon ?? null,
    is_featured: d.is_featured,
    sort_order: d.sort_order,
  });

  revalidatePortfolioPaths();
  return NextResponse.json({ skill: created }, { status: 201 });
}
