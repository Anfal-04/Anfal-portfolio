import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { achievementSchema } from "@/lib/validation/schemas";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;
  const { id } = await context.params;
  const body = await request.json();
  const parsed = achievementSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Validation failed" }, { status: 400 });
  }
  const updated = await getRepository().updateAchievement(id, parsed.data);
  revalidatePortfolioPaths();
  return NextResponse.json({ achievement: updated });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin"]);
  if (errorResponse) return errorResponse;
  const { id } = await context.params;
  await getRepository().deleteAchievement(id);
  revalidatePortfolioPaths();
  return NextResponse.json({ ok: true });
}
