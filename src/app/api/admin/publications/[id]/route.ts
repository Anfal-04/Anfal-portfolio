import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { publicationSchema } from "@/lib/validation/schemas";
import { slugify } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;
  const { id } = await context.params;
  const body = await request.json();
  const parsed = publicationSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }
  const updated = await getRepository().updatePublication(id, {
    ...parsed.data,
    slug: parsed.data.slug ? slugify(parsed.data.slug) : undefined,
  });
  revalidatePortfolioPaths();
  return NextResponse.json({ publication: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin"]);
  if (errorResponse) return errorResponse;
  const { id } = await context.params;
  await getRepository().deletePublication(id);
  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
