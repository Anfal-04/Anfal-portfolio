import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { projectSchema } from "@/lib/validation/schemas";
import { sanitizeText, slugify } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;

  const repo = getRepository();
  const [projects, categories] = await Promise.all([
    repo.listProjects(true),
    repo.listCategories(),
  ]);
  return NextResponse.json({ projects, categories });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const parsed = projectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const created = await getRepository().createProject({
    category_id: d.category_id ?? null,
    title: sanitizeText(d.title, 160),
    slug: d.slug ? slugify(d.slug) : slugify(d.title),
    summary: sanitizeText(d.summary, 600),
    description: sanitizeText(d.description, 20000),
    architecture_notes: d.architecture_notes
      ? sanitizeText(d.architecture_notes, 5000)
      : null,
    tech_stack: d.tech_stack,
    metrics: d.metrics,
    thumbnail_url: d.thumbnail_url ?? null,
    screenshots: d.screenshots,
    video_url: d.video_url ?? null,
    github_url: d.github_url ?? null,
    demo_url: d.demo_url ?? null,
    paper_url: d.paper_url ?? null,
    featured: d.featured,
    status: d.status,
    sort_order: d.sort_order,
  });

  revalidatePortfolioPaths();
  return NextResponse.json({ project: created }, { status: 201 });
}
