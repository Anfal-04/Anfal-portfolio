import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { publicationSchema } from "@/lib/validation/schemas";
import { sanitizeText, slugify } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const publications = await getRepository().listPublications(true);
  return NextResponse.json({ publications });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;
  const body = await request.json();
  const parsed = publicationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const created = await getRepository().createPublication({
    title: sanitizeText(d.title, 260),
    slug: d.slug ? slugify(d.slug) : slugify(d.title),
    authors: d.authors,
    venue: sanitizeText(d.venue, 200),
    publication_type: d.publication_type,
    published_date: d.published_date,
    abstract: sanitizeText(d.abstract, 5000),
    doi: d.doi ?? null,
    arxiv_url: d.arxiv_url ?? null,
    pdf_url: d.pdf_url ?? null,
    code_url: d.code_url ?? null,
    tags: d.tags,
    featured: d.featured,
    status: d.status,
  });
  revalidatePortfolioPaths();
  return NextResponse.json({ publication: created }, { status: 201 });
}
