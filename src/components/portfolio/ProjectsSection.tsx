"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  ExternalLink,
  FileText,
  Github,
  PlayCircle,
  Search,
  Sparkles,
} from "lucide-react";
import type { Project, ProjectCategory } from "@/types/database";
import { Tilt3DCard } from "./Tilt3DCard";

interface ProjectsSectionProps {
  projects: Project[];
  categories: ProjectCategory[];
  showAllLink?: boolean;
}

export function ProjectsSection({
  projects,
  categories,
  showAllLink = true,
}: ProjectsSectionProps) {
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (featuredOnly && !p.featured) return false;
      if (
        selectedCategory !== "all" &&
        p.category?.slug !== selectedCategory
      ) {
        return false;
      }
      if (q) {
        const haystack = `${p.title} ${p.summary} ${p.tech_stack.join(" ")} ${
          p.category?.name ?? ""
        }`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [projects, selectedCategory, searchQuery, featuredOnly]);

  return (
    <section id="projects" className="py-24 relative border-t border-border/50">
      <div className="section-container space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-purple-600 dark:text-cyan-400">
              03 // Engineered Systems
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Featured AI &{" "}
              <span className="neural-text-gradient">Machine Learning Projects</span>
            </h2>
            <p className="text-muted-foreground">
              End-to-end research architectures, production RAG agents, vision
              models, and evaluation platforms with verifiable benchmarks.
            </p>
          </div>
          {showAllLink && (
            <Link
              href="/projects"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-purple-600 dark:text-cyan-400 hover:underline"
            >
              Explore Full Archive
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {/* Search & Filter Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition ${
                selectedCategory === "all"
                  ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-glow"
                  : "border border-border bg-surface/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              All ({projects.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`rounded-full px-4 py-1.5 text-xs sm:text-sm font-medium transition ${
                  selectedCategory === cat.slug
                    ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-glow"
                    : "border border-border bg-surface/70 text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search stack, title, domain..."
                aria-label="Search projects"
                className="w-full rounded-xl border border-border bg-surface/80 pl-9 pr-3.5 py-2 text-sm outline-none transition focus:border-purple-500"
              />
            </div>

            <button
              type="button"
              onClick={() => setFeaturedOnly((f) => !f)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                featuredOnly
                  ? "border-cyan-500/60 bg-cyan-500/15 text-cyan-600 dark:text-cyan-300"
                  : "border-border bg-surface/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Featured
            </button>
          </div>
        </div>

        {/* Project Cards Grid */}
        {filtered.length === 0 ? (
          <div className="glass-card p-10 text-center space-y-2">
            <p className="font-display text-lg font-semibold">
              No matching projects found
            </p>
            <p className="text-sm text-muted-foreground">
              Try adjusting your search query or clearing category filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filtered.map((project, idx) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ delay: idx * 0.06 }}
              >
                <Tilt3DCard
                  as="article"
                  maxTilt={4}
                  className="glass-card group flex h-full flex-col overflow-hidden"
                >
                {/* Visual Header / Thumbnail */}
                <Link
                  href={`/projects/${project.slug}`}
                  className="relative h-48 w-full overflow-hidden border-b border-border/60 bg-gradient-to-br from-violet-950/60 via-slate-900 to-cyan-950/60 block"
                >
                  {project.thumbnail_url ? (
                    <img
                      src={project.thumbnail_url}
                      alt={project.title}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col justify-between p-5 neural-grid-bg">
                      <div className="flex items-center justify-between">
                        <span
                          className="rounded-full px-3 py-1 font-mono text-[11px] font-semibold text-white"
                          style={{
                            backgroundColor:
                              project.category?.accent_color || "#8b5cf6",
                          }}
                        >
                          {project.category?.name || "AI System"}
                        </span>
                        {project.featured && (
                          <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/50 bg-cyan-500/20 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-200">
                            <Sparkles className="h-3 w-3" />
                            FEATURED
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <p className="font-mono text-[11px] text-cyan-300/80 uppercase tracking-widest">
                          ARCHITECTURE OVERVIEW
                        </p>
                        <p className="font-mono text-xs text-slate-300 line-clamp-2">
                          {project.architecture_notes || project.summary}
                        </p>
                      </div>
                    </div>
                  )}

                  {project.video_url && (
                    <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-black/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-md">
                      <PlayCircle className="h-3.5 w-3.5 text-cyan-400" />
                      Demo Video
                    </span>
                  )}
                </Link>

                {/* Body */}
                <div className="flex flex-1 flex-col justify-between p-6 space-y-5">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="font-display text-xl font-bold tracking-tight transition group-hover:text-purple-500 dark:group-hover:text-cyan-400"
                      >
                        {project.title}
                      </Link>
                      <Link
                        href={`/projects/${project.slug}`}
                        aria-label={`View ${project.title} details`}
                        className="shrink-0 rounded-lg border border-border p-1.5 text-muted-foreground transition group-hover:border-purple-500/50 group-hover:text-foreground"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>

                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {project.summary}
                    </p>

                    {/* Benchmarks / Metrics */}
                    {project.metrics.length > 0 && (
                      <div className="grid grid-cols-3 gap-2 pt-1">
                        {project.metrics.slice(0, 3).map((m) => (
                          <div
                            key={m.label}
                            className="rounded-xl border border-border/70 bg-background/70 px-2.5 py-2 text-center"
                          >
                            <p className="font-mono text-sm font-bold text-purple-600 dark:text-cyan-400">
                              {m.value}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate">
                              {m.label}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Tech Stack */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {project.tech_stack.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-border/80 bg-muted/60 px-2.5 py-0.5 font-mono text-[11px] text-foreground/90"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Links Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                    <div className="flex items-center gap-3">
                      {project.github_url && (
                        <a
                          href={project.github_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          <Github className="h-3.5 w-3.5" />
                          Code
                        </a>
                      )}
                      {project.demo_url && (
                        <a
                          href={project.demo_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Live Demo
                        </a>
                      )}
                      {project.paper_url && (
                        <a
                          href={project.paper_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Paper
                        </a>
                      )}
                    </div>

                    <Link
                      href={`/projects/${project.slug}`}
                      className="text-xs font-semibold text-purple-600 dark:text-cyan-400 hover:underline"
                    >
                      Case Study →
                    </Link>
                  </div>
                </div>
                </Tilt3DCard>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
