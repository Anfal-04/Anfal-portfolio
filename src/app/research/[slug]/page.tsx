import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, Eye } from "lucide-react";
import { getRepository } from "@/lib/db";
import { Navbar } from "@/components/portfolio/Navbar";
import { Footer } from "@/components/portfolio/Footer";
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";
import { formatDateLabel } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getRepository().getBlogPostBySlug(slug, false);
  if (!post) return { title: "Article Not Found" };
  return {
    title: post.title,
    description: post.excerpt,
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const repo = getRepository();
  const [post, profile, settings, socialLinks] = await Promise.all([
    repo.getBlogPostBySlug(slug, true),
    repo.getProfile(),
    repo.getSiteSettings(),
    repo.listSocialLinks(false),
  ]);

  if (!post || post.status !== "published") {
    notFound();
  }

  return (
    <div className="min-h-screen bg-neural-gradient">
      <Navbar
        ownerName={profile.full_name}
        chatbotEnabled={settings.chatbot_enabled}
      />

      <main className="section-container max-w-4xl pt-28 pb-24 space-y-8">
        <Link
          href="/research"
          className="inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Research & Articles
        </Link>

        <header className="glass-panel rounded-3xl p-6 sm:p-10 space-y-5">
          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-purple-500" />
              {formatDateLabel(post.published_at || post.created_at)}
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5 text-cyan-500" />
              {post.reading_time_minutes} min read
            </span>
            <span className="inline-flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 text-blue-500" />
              {post.view_count} views
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
            {post.title}
          </h1>

          <p className="text-base sm:text-lg text-muted-foreground leading-relaxed">
            {post.excerpt}
          </p>

          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-md border border-border bg-muted/60 px-2.5 py-0.5 font-mono text-xs"
              >
                #{tag}
              </span>
            ))}
          </div>
        </header>

        {post.cover_image_url && (
          <div className="glass-card overflow-hidden p-3">
            <img
              src={post.cover_image_url}
              alt={post.title}
              className="w-full max-h-[440px] rounded-xl object-cover"
            />
          </div>
        )}

        <article className="glass-card p-6 sm:p-10">
          <MarkdownRenderer content={post.content} />
        </article>
      </main>

      <Footer profile={profile} socialLinks={socialLinks} />
    </div>
  );
}
