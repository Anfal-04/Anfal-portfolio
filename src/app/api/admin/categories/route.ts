import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { categorySchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const categories = await getRepository().listCategories();
  return NextResponse.json({ categories });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const created = await getRepository().createCategory({
    name: parsed.data.name,
    slug: parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.name),
    description: parsed.data.description ?? null,
    accent_color: parsed.data.accent_color,
    sort_order: parsed.data.sort_order,
  });
  revalidatePortfolioPaths();
  return NextResponse.json({ category: created }, { status: 201 });
}
