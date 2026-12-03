"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  BookOpen,
  Clock,
  Code2,
  Download,
  ExternalLink,
  FileText,
} from "lucide-react";
import type { BlogPost, Publication } from "@/types/database";
import { formatDateLabel } from "@/lib/utils";

interface ResearchSectionProps {
  publications: Publication[];
  blogPosts: BlogPost[];
}

export function ResearchSection({
  publications,
  blogPosts,
}: ResearchSectionProps) {
  const [tab, setTab] = useState<"publications" | "articles">("publications");

  return (
    <section id="research" className="py-24 relative border-t border-border/50">
      <div className="section-container space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-purple-600 dark:text-cyan-400">
              05 // Publications & Technical Writing
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              Research Papers &{" "}
              <span className="neural-text-gradient">Engineering Articles</span>
            </h2>
            <p className="text-muted-foreground">
              Preprints, technical whitepapers, PDF resources, and deep dives
              into RAG systems, optimization, and applied machine learning.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-border bg-surface/80 p-1">
            <button
              type="button"
              onClick={() => setTab("publications")}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition ${
                tab === "publications"
                  ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Publications ({publications.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("articles")}
              className={`rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition ${
                tab === "articles"
                  ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Technical Blogs ({blogPosts.length})
            </button>
          </div>
        </div>

        {tab === "publications" ? (
          publications.length === 0 ? (
            <div className="glass-card p-8 text-center text-muted-foreground">
              No publications listed yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6">
              {publications.map((pub, idx) => (
                <motion.article
                  key={pub.id}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.06 }}
                  className="glass-card p-6 sm:p-7 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full border border-purple-500/40 bg-purple-500/10 px-3 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-purple-600 dark:text-purple-300">
                        {pub.publication_type}
                      </span>
                      <span className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
                        {pub.venue}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-muted-foreground">
                      {formatDateLabel(pub.published_date)}
                    </span>
                  </div>

                  <div className="space-y-2">
                    <h3 className="font-display text-lg sm:text-xl font-bold leading-snug">
                      {pub.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">Authors:</span>{" "}
                      {pub.authors.join(", ")}
                    </p>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {pub.abstract}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-4">
                    <div className="flex flex-wrap gap-1.5">
                      {pub.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md border border-border/80 bg-muted/60 px-2.5 py-0.5 font-mono text-[11px]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {pub.pdf_url && (
                        <a
                          href={pub.pdf_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-purple-500/15 border border-purple-500/40 px-3 py-1.5 text-xs font-semibold text-purple-600 dark:text-purple-300 hover:bg-purple-500/25"
                        >
                          <Download className="h-3.5 w-3.5" />
                          PDF Resource
                        </a>
                      )}
                      {pub.arxiv_url && (
                        <a
                          href={pub.arxiv_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-cyan-500/50"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          arXiv
                          <ExternalLink className="h-3 w-3 opacity-60" />
                        </a>
                      )}
                      {pub.code_url && (
                        <a
                          href={pub.code_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-cyan-500/50"
                        >
                          <Code2 className="h-3.5 w-3.5" />
                          Code
                        </a>
                      )}
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>
          )
        ) : blogPosts.length === 0 ? (
          <div className="glass-card p-8 text-center text-muted-foreground">
            No technical blog articles published yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {blogPosts.map((post, idx) => (
              <motion.article
                key={post.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06 }}
                className="glass-card flex flex-col justify-between p-6 space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 font-mono text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1 text-cyan-600 dark:text-cyan-400">
                      <BookOpen className="h-3.5 w-3.5" />
                      Technical Deep Dive
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {post.reading_time_minutes} min read
                    </span>
                  </div>

                  <Link
                    href={`/research/${post.slug}`}
                    className="block font-display text-xl font-bold leading-snug hover:text-purple-500 dark:hover:text-cyan-400 transition"
                  >
                    {post.title}
                  </Link>

                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-4">
                  <div className="flex flex-wrap gap-1.5">
                    {post.tags.slice(0, 4).map((tag) => (
                      <span
                        key={tag}
                        className="rounded-md border border-border/80 bg-muted/60 px-2 py-0.5 font-mono text-[11px]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  <Link
                    href={`/research/${post.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-purple-600 dark:text-cyan-400 hover:underline"
                  >
                    Read Article
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </motion.article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
