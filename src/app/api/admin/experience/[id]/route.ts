import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { experienceSchema } from "@/lib/validation/schemas";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;
  const { id } = await context.params;
  const body = await request.json();
  const parsed = experienceSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }
  const updated = await getRepository().updateExperience(id, parsed.data);
  revalidatePortfolioPaths();
  return NextResponse.json({ experience: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin"]);
  if (errorResponse) return errorResponse;
  const { id } = await context.params;
  await getRepository().deleteExperience(id);
  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
