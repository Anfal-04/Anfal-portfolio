import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { socialLinkSchema } from "@/lib/validation/schemas";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const socialLinks = await getRepository().listSocialLinks(true);
  return NextResponse.json({ socialLinks });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin"]);
  if (errorResponse) return errorResponse;
  const body = await request.json();
  const parsed = socialLinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  const created = await getRepository().createSocialLink(parsed.data);
  revalidatePortfolioPaths();
  return NextResponse.json({ socialLink: created }, { status: 201 });
}
