import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { projectSchema } from "@/lib/validation/schemas";
import { sanitizeText, slugify } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const body = await request.json();
  const parsed = projectSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const updated = await getRepository().updateProject(id, {
    ...d,
    title: d.title ? sanitizeText(d.title, 160) : undefined,
    slug: d.slug ? slugify(d.slug) : undefined,
    summary: d.summary ? sanitizeText(d.summary, 600) : undefined,
    description: d.description ? sanitizeText(d.description, 20000) : undefined,
  });

  revalidatePortfolioPaths();
  return NextResponse.json({ project: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin"]);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  await getRepository().deleteProject(id);
  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
