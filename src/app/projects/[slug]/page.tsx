import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  FileText,
  Github,
  PlayCircle,
} from "lucide-react";
import { getRepository } from "@/lib/db";
import { Navbar } from "@/components/portfolio/Navbar";
import { Footer } from "@/components/portfolio/Footer";
import { MarkdownRenderer } from "@/components/ui/MarkdownRenderer";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = await getRepository().getProjectBySlug(slug, false);
  if (!project) return { title: "Project Not Found" };
  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const repo = getRepository();
  const [project, profile, settings, socialLinks] = await Promise.all([
    repo.getProjectBySlug(slug, true),
    repo.getProfile(),
    repo.getSiteSettings(),
    repo.listSocialLinks(false),
  ]);

  if (!project || project.status !== "published") {
    notFound();
  }

  return (
    <div className="min-h-screen cosmic-bg relative">
      <Navbar
        ownerName={profile.full_name}
        chatbotEnabled={settings.chatbot_enabled}
      />

      <main className="section-container relative z-10 pt-28 pb-24 space-y-10">
        {/* Top Breadcrumb Row (Exact Video 00:38 Layout) */}
        <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm">
          <Link
            href="/#portfolio"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border dark:border-white/15 bg-surface/80 dark:bg-white/[0.04] px-3.5 py-1.5 font-medium transition hover:border-blue-500/60"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Link href="/#portfolio" className="hover:text-foreground">
              Projects
            </Link>
            <ChevronRight className="h-3.5 w-3.5" />
            <span className="text-foreground font-medium truncate max-w-xs sm:max-w-md">
              {project.title}
            </span>
          </div>
        </div>

        {/* Split Hero Details Grid (Exact Video 00:38 Layout) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left: Title, Summary, Technologies Used & Action Buttons */}
          <div className="lg:col-span-6 space-y-7">
            <div className="space-y-4">
              <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
                {project.title}
              </h1>
              <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                {project.summary}
              </p>
            </div>

            {/* Technologies Used Pills */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <Code2 className="h-4 w-4 text-blue-400" />
                <span>Technologies Used</span>
              </div>
              <div className="flex flex-wrap gap-2.5">
                {project.tech_stack.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-2 rounded-xl border border-border dark:border-white/12 bg-surface/80 dark:bg-[#0b1328] px-3.5 py-2 text-xs font-medium"
                  >
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {project.github_url && (
                <a
                  href={project.github_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_25px_-5px_rgba(37,99,235,0.8)] transition hover:bg-blue-500"
                >
                  <Github className="h-4 w-4" />
                  View on GitHub
                </a>
              )}
              {project.demo_url && (
                <a
                  href={project.demo_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-border dark:border-white/15 bg-surface/70 dark:bg-white/[0.04] px-5 py-2.5 text-sm font-semibold transition hover:border-blue-500/60"
                >
                  <ExternalLink className="h-4 w-4" />
                  Live Demo
                </a>
              )}
              {project.paper_url && (
                <a
                  href={project.paper_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl border border-border dark:border-white/15 px-4 py-2.5 text-sm font-semibold"
                >
                  <FileText className="h-4 w-4" />
                  PDF
                </a>
              )}
            </div>
          </div>

          {/* Right: Glossy Preview Showcase Frame */}
          <div className="lg:col-span-6">
            <div className="glass-panel rounded-3xl p-4 sm:p-5 overflow-hidden">
              {project.video_url ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-mono text-xs text-blue-400">
                    <PlayCircle className="h-4 w-4" />
                    PROJECT WALKTHROUGH
                  </div>
                  <video
                    src={project.video_url}
                    controls
                    className="w-full rounded-2xl bg-black max-h-[380px]"
                  />
                </div>
              ) : project.thumbnail_url ? (
                <img
                  src={project.thumbnail_url}
                  alt={project.title}
                  className="w-full rounded-2xl object-cover max-h-[380px]"
                />
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#050a18] p-6 space-y-5">
                  <div className="flex items-center justify-between border-b border-white/10 pb-3">
                    <div className="flex items-center gap-1.5">
                      <span className="h-3 w-3 rounded-full bg-rose-500/80" />
                      <span className="h-3 w-3 rounded-full bg-amber-400/80" />
                      <span className="h-3 w-3 rounded-full bg-emerald-400/80" />
                    </div>
                    <span className="font-mono text-xs text-blue-400">
                      {project.category?.name || "AI Architecture"}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] uppercase tracking-widest text-slate-400">
                      SYSTEM FLOW
                    </p>
                    <p className="font-mono text-sm text-sky-300 leading-relaxed">
                      {project.architecture_notes || project.summary}
                    </p>
                  </div>
                  {project.metrics.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
                      {project.metrics.map((m) => (
                        <div
                          key={m.label}
                          className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-center"
                        >
                          <p className="font-mono text-lg font-bold text-blue-400">
                            {m.value}
                          </p>
                          <p className="text-[11px] text-slate-400">{m.label}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Full Markdown Case Study + Screenshots */}
        <div className="glass-card p-6 sm:p-9">
          <MarkdownRenderer content={project.description} />
        </div>

        {project.screenshots.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {project.screenshots.map((shot, idx) => (
              <div key={idx} className="glass-card p-3 overflow-hidden">
                <img
                  src={shot}
                  alt={`${project.title} screenshot ${idx + 1}`}
                  className="w-full h-64 rounded-xl object-cover"
                />
              </div>
            ))}
          </div>
        )}
      </main>

      <Footer profile={profile} socialLinks={socialLinks} />
    </div>
  );
}
