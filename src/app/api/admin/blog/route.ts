import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { blogPostSchema } from "@/lib/validation/schemas";
import { sanitizeText, slugify } from "@/lib/security/sanitize";
import { revalidatePortfolioPaths } from "@/lib/cache/revalidate";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const blogPosts = await getRepository().listBlogPosts(true);
  return NextResponse.json({ blogPosts });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin", "editor"]);
  if (errorResponse) return errorResponse;
  const body = await request.json();
  const parsed = blogPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }
  const d = parsed.data;
  const created = await getRepository().createBlogPost({
    title: sanitizeText(d.title, 220),
    slug: d.slug ? slugify(d.slug) : slugify(d.title),
    excerpt: sanitizeText(d.excerpt, 600),
    content: sanitizeText(d.content, 40000),
    cover_image_url: d.cover_image_url ?? null,
    tags: d.tags,
    reading_time_minutes: d.reading_time_minutes,
    featured: d.featured,
    status: d.status,
    published_at: d.status === "published" ? new Date().toISOString() : null,
  });
  revalidatePortfolioPaths();
  return NextResponse.json({ blogPost: created }, { status: 201 });
}
