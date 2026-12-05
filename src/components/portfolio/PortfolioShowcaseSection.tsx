"use client";

import { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Award,
  BookOpen,
  Code2,
  Cpu,
  Database,
  Download,
  ExternalLink,
  FileText,
  GitBranch,
  Layers,
  Maximize2,
  MessageSquare,
  Sparkles,
  Terminal,
  Trophy,
  X,
} from "lucide-react";
import type {
  Achievement,
  BlogPost,
  Experience,
  Project,
  Publication,
  Skill,
} from "@/types/database";
import { formatDateLabel } from "@/lib/utils";
import { Tilt3DCard } from "./Tilt3DCard";

interface PortfolioShowcaseSectionProps {
  projects: Project[];
  skills: Skill[];
  publications: Publication[];
  blogPosts: BlogPost[];
  achievements: Achievement[];
  experience: Experience[];
}

type ShowcaseTab = "projects" | "certificates" | "achievements" | "techstack";

function getSkillVisual(name: string, category: string) {
  const n = `${name} ${category}`.toLowerCase();
  if (n.includes("python")) {
    return {
      bg: "from-blue-500/25 to-amber-400/20 border-blue-500/40 text-amber-300",
      Icon: Code2,
    };
  }
  if (n.includes("scikit") || n.includes("machine learning")) {
    return {
      bg: "from-orange-500/25 to-sky-500/20 border-orange-500/40 text-orange-300",
      Icon: Cpu,
    };
  }
  if (n.includes("numpy") || n.includes("pandas")) {
    return {
      bg: "from-cyan-500/25 to-indigo-500/20 border-cyan-500/40 text-cyan-300",
      Icon: Database,
    };
  }
  if (n.includes("prompt")) {
    return {
      bg: "from-violet-500/25 to-blue-500/20 border-violet-500/40 text-violet-300",
      Icon: Sparkles,
    };
  }
  if (n.includes("git")) {
    return {
      bg: "from-rose-500/25 to-orange-500/20 border-rose-500/40 text-rose-300",
      Icon: GitBranch,
    };
  }
  if (n.includes("linux")) {
    return {
      bg: "from-amber-500/25 to-slate-500/20 border-amber-400/40 text-amber-300",
      Icon: Terminal,
    };
  }
  if (n.includes("deep") || n.includes("core ai")) {
    return {
      bg: "from-sky-500/25 to-blue-600/20 border-sky-400/40 text-sky-300",
      Icon: Layers,
    };
  }
  if (n.includes("communication")) {
    return {
      bg: "from-emerald-500/25 to-teal-500/20 border-emerald-500/40 text-emerald-300",
      Icon: MessageSquare,
    };
  }
  if (n.includes("office")) {
    return {
      bg: "from-red-500/25 to-orange-500/20 border-red-400/40 text-orange-300",
      Icon: FileText,
    };
  }
  return {
    bg: "from-blue-600/25 to-sky-500/20 border-blue-500/40 text-blue-300",
    Icon: Code2,
  };
}

export function PortfolioShowcaseSection({
  projects,
  skills,
  publications,
  blogPosts,
  achievements,
  experience,
}: PortfolioShowcaseSectionProps) {
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("projects");
  const [previewCert, setPreviewCert] = useState<Achievement | null>(null);

  const certificates = achievements.filter(
    (a) => a.category.toLowerCase() === "certificate"
  );
  const nonCertAchievements = achievements.filter(
    (a) => a.category.toLowerCase() !== "certificate"
  );

  const tabs: Array<{ id: ShowcaseTab; label: string; icon: typeof Code2 }> = [
    { id: "projects", label: "Projects", icon: Code2 },
    { id: "certificates", label: "Certificates", icon: Award },
    { id: "achievements", label: "Achievements", icon: Trophy },
    { id: "techstack", label: "Tech Stack", icon: Cpu },
  ];

  return (
    <section id="portfolio" className="py-24 relative z-10">
      <div className="section-container space-y-12">
        {/* Centered Heading */}
        <div className="text-center space-y-5">
          <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
            Portfolio
          </h2>

          {/* Centered 4-Tab Bar (Exact Video Geometry) */}
          <div
            role="tablist"
            aria-label="Portfolio showcase tabs"
            className="mx-auto inline-flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-border/80 dark:border-white/10 bg-surface/80 dark:bg-[#080e1f]/80 p-1.5 backdrop-blur-xl"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-semibold transition-all ${
                    active
                      ? "bg-[#2563eb] text-white shadow-[0_0_24px_-4px_rgba(37,99,235,0.75)]"
                      : "text-muted-foreground hover:text-foreground hover:bg-white/5"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <AnimatePresence mode="wait">
          {/* 1. PROJECTS TAB */}
          {activeTab === "projects" && (
            <motion.div
              key="projects"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {projects.length === 0 ? (
                <div className="md:col-span-3 glass-card p-10 text-center text-sm text-muted-foreground">
                  No projects published yet.
                </div>
              ) : (
                projects.map((project) => (
                  <Tilt3DCard
                    as="article"
                    key={project.id}
                    maxTilt={4.5}
                    className="glass-card group flex flex-col overflow-hidden p-4 space-y-4"
                  >
                    <Link
                      href={`/projects/${project.slug}`}
                      className="relative h-48 w-full overflow-hidden rounded-xl border border-white/10 bg-gradient-to-br from-[#0b1530] via-[#070d1d] to-[#0c1d3d] block"
                    >
                      {project.thumbnail_url ? (
                        <img
                          src={project.thumbnail_url}
                          alt={project.title}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col justify-between p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
                              <span className="h-2.5 w-2.5 rounded-full bg-amber-400/70" />
                              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/70" />
                            </div>
                            <span className="rounded-md bg-blue-600/25 border border-blue-400/30 px-2 py-0.5 font-mono text-[10px] text-blue-300">
                              {project.category?.name || "AI / ML"}
                            </span>
                          </div>

                          <div className="rounded-lg border border-white/10 bg-[#050a18]/90 p-3 space-y-1.5">
                            <p className="font-mono text-[10px] uppercase tracking-wider text-blue-400">
                              PIPELINE
                            </p>
                            <p className="font-mono text-[11px] text-slate-300 line-clamp-2 leading-relaxed">
                              {project.architecture_notes || project.summary}
                            </p>
                          </div>

                          <div className="flex flex-wrap gap-1">
                            {project.tech_stack.slice(0, 3).map((t) => (
                              <span
                                key={t}
                                className="rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[10px] text-slate-300"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col justify-between space-y-4 px-1 pb-1">
                      <div className="space-y-2">
                        <h3 className="font-display text-lg font-bold tracking-tight leading-snug group-hover:text-blue-400 transition">
                          <Link href={`/projects/${project.slug}`}>
                            {project.title}
                          </Link>
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed line-clamp-3">
                          {project.summary}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <Link
                          href={`/projects/${project.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-foreground transition hover:text-blue-400"
                        >
                          Details
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                        </Link>
                        {project.github_url && (
                          <a
                            href={project.github_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-[11px] text-muted-foreground hover:text-blue-400"
                          >
                            GitHub ↗
                          </a>
                        )}
                      </div>
                    </div>
                  </Tilt3DCard>
                ))
              )}
            </motion.div>
          )}

          {/* 2. CERTIFICATES GALLERY TAB (Exact Video 00:30 Visual Gallery + Lightbox!) */}
          {activeTab === "certificates" && (
            <motion.div
              key="certificates"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="space-y-8"
            >
              {certificates.length === 0 &&
              publications.length === 0 &&
              blogPosts.length === 0 ? (
                <div className="glass-card p-10 text-center space-y-3">
                  <Award className="h-8 w-8 mx-auto text-blue-400" />
                  <h3 className="font-display text-lg font-bold">
                    Certificates & Credentials
                  </h3>
                  <p className="max-w-md mx-auto text-sm text-muted-foreground">
                    Certifications and technical credentials will appear here.
                  </p>
                </div>
              ) : (
                <>
                  {certificates.length > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {certificates.map((cert) => (
                        <Tilt3DCard
                          as="article"
                          key={cert.id}
                          maxTilt={4}
                          onClick={() => setPreviewCert(cert)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              setPreviewCert(cert);
                            }
                          }}
                          className="glass-card group cursor-pointer overflow-hidden p-3.5 flex flex-col justify-between space-y-3.5 hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          <div className="relative aspect-[16/10.6] w-full overflow-hidden rounded-xl border border-white/10 bg-white">
                            {cert.credential_url ? (
                              cert.credential_url.toLowerCase().split("?")[0].endsWith(".pdf") ? (
                                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-[#091022] text-blue-400">
                                  <FileText className="h-10 w-10" />
                                  <span className="font-mono text-[11px] text-slate-300">
                                    PDF Certificate
                                  </span>
                                </div>
                              ) : (
                                <img
                                  src={cert.credential_url}
                                  alt={`${cert.title} certificate`}
                                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                                />
                              )
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-[#091022]">
                                <Award className="h-10 w-10 text-blue-400" />
                              </div>
                            )}

                            <div className="absolute inset-0 bg-black/0 transition group-hover:bg-black/35 flex items-center justify-center">
                              <span className="opacity-0 group-hover:opacity-100 transition inline-flex items-center gap-1.5 rounded-full bg-black/75 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
                                <Maximize2 className="h-3.5 w-3.5 text-blue-400" />
                                View Certificate
                              </span>
                            </div>
                          </div>

                          <div className="space-y-1 px-1 pb-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-blue-400 truncate">
                                {cert.issuer}
                              </span>
                              <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                                {formatDateLabel(cert.achieved_date)}
                              </span>
                            </div>
                            <h3 className="font-display text-sm sm:text-base font-bold leading-snug group-hover:text-blue-400 transition">
                              {cert.title}
                            </h3>
                            <p className="text-[11px] text-muted-foreground line-clamp-1">
                              {cert.description}
                            </p>
                          </div>
                        </Tilt3DCard>
                      ))}
                    </div>
                  )}

                  {(publications.length > 0 || blogPosts.length > 0) && (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-4">
                      {publications.map((pub) => (
                        <article
                          key={pub.id}
                          className="glass-card p-5 flex flex-col justify-between space-y-4"
                        >
                          <div className="space-y-2">
                            <span className="inline-block rounded-md bg-blue-600/15 border border-blue-500/30 px-2.5 py-0.5 font-mono text-[10px] uppercase text-blue-400">
                              {pub.publication_type} ·{" "}
                              {formatDateLabel(pub.published_date)}
                            </span>
                            <h3 className="font-display text-base font-bold">
                              {pub.title}
                            </h3>
                            <p className="text-xs text-muted-foreground line-clamp-3">
                              {pub.abstract}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 pt-2 border-t border-border/60">
                            {pub.pdf_url && (
                              <a
                                href={pub.pdf_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:underline"
                              >
                                <Download className="h-3.5 w-3.5" />
                                PDF
                              </a>
                            )}
                            {pub.arxiv_url && (
                              <a
                                href={pub.arxiv_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
                              >
                                Link <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </article>
                      ))}

                      {blogPosts.map((post) => (
                        <article
                          key={post.id}
                          className="glass-card p-5 flex flex-col justify-between space-y-4"
                        >
                          <div className="space-y-2">
                            <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/15 px-2.5 py-0.5 font-mono text-[10px] text-sky-400">
                              <BookOpen className="h-3 w-3" />
                              {post.reading_time_minutes} min read
                            </span>
                            <h3 className="font-display text-base font-bold">
                              <Link
                                href={`/research/${post.slug}`}
                                className="hover:text-blue-400"
                              >
                                {post.title}
                              </Link>
                            </h3>
                            <p className="text-xs text-muted-foreground line-clamp-3">
                              {post.excerpt}
                            </p>
                          </div>
                          <Link
                            href={`/research/${post.slug}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-400 hover:underline"
                          >
                            Read Article <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </article>
                      ))}
                    </div>
                  )}
                </>
              )}
            </motion.div>
          )}

          {/* 3. ACHIEVEMENTS & EXPERIENCE HIGHLIGHTS TAB */}
          {activeTab === "achievements" && (
            <motion.div
              key="achievements"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {nonCertAchievements.map((a) => (
                <div key={a.id} className="glass-card p-6 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-blue-600/15 px-2.5 py-0.5 font-mono text-[10px] uppercase text-blue-400">
                      {a.category}
                    </span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatDateLabel(a.achieved_date)}
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold">{a.title}</h3>
                  <p className="text-xs text-blue-400">{a.issuer}</p>
                  <p className="text-sm text-muted-foreground">
                    {a.description}
                  </p>
                </div>
              ))}

              {experience.flatMap((exp) =>
                exp.highlights.map((h, idx) => (
                  <div
                    key={`${exp.id}-${idx}`}
                    className="glass-card p-5 flex items-start gap-3.5"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-400">
                      <Trophy className="h-4 w-4" />
                    </span>
                    <div className="space-y-1">
                      <p className="font-mono text-[10px] uppercase tracking-wider text-blue-400">
                        {exp.company} · {formatDateLabel(exp.start_date)} –{" "}
                        {exp.is_current
                          ? "Present"
                          : formatDateLabel(exp.end_date)}
                      </p>
                      <p className="text-sm text-foreground/95 leading-relaxed">
                        {h}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          )}

          {/* 4. TECH STACK ICON-TILE GRID */}
          {activeTab === "techstack" && (
            <motion.div
              key="techstack"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4"
            >
              {skills.map((skill) => {
                const visual = getSkillVisual(skill.name, skill.category);
                const Icon = visual.Icon;
                return (
                  <Tilt3DCard
                    key={skill.id}
                    maxTilt={6}
                    className="glass-card group flex flex-col items-center justify-center text-center p-5 min-h-[150px] hover:-translate-y-1"
                  >
                    <div
                      className={`flex h-14 w-14 items-center justify-center rounded-2xl border bg-gradient-to-br ${visual.bg} mb-3 transition-transform duration-300 group-hover:scale-110`}
                    >
                      <Icon className="h-7 w-7" />
                    </div>
                    <p className="text-xs sm:text-sm font-semibold leading-snug">
                      {skill.name}
                    </p>
                    <p className="mt-1 font-mono text-[10px] text-muted-foreground">
                      {skill.category} · {skill.proficiency}%
                    </p>
                  </Tilt3DCard>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Fullscreen Certificate Lightbox Modal */}
      <AnimatePresence>
        {previewCert && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPreviewCert(null)}
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 backdrop-blur-md p-4 sm:p-8"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full rounded-2xl border border-white/15 bg-[#080f22] p-4 sm:p-5 shadow-2xl space-y-4"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold text-blue-400">
                    {previewCert.issuer}
                  </p>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white">
                    {previewCert.title}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {previewCert.description}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close certificate preview"
                  onClick={() => setPreviewCert(null)}
                  className="rounded-xl border border-white/15 bg-white/5 p-2 text-white hover:bg-white/15"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {previewCert.credential_url &&
                (previewCert.credential_url.toLowerCase().split("?")[0].endsWith(".pdf") ? (
                  <div className="space-y-3">
                    <iframe
                      src={previewCert.credential_url}
                      title={previewCert.title}
                      className="h-[65vh] w-full rounded-xl border border-white/10 bg-white"
                    />
                    <div className="flex justify-end">
                      <a
                        href={previewCert.credential_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#2563eb] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download Certificate PDF
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="overflow-hidden rounded-xl border border-white/10 bg-white">
                    <img
                      src={previewCert.credential_url}
                      alt={previewCert.title}
                      className="w-full max-h-[72vh] object-contain mx-auto"
                    />
                  </div>
                ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
