"use client";

import { motion } from "framer-motion";
import { Briefcase, Calendar, ExternalLink, MapPin } from "lucide-react";
import type { Experience } from "@/types/database";
import { formatDateLabel } from "@/lib/utils";

interface ExperienceSectionProps {
  experience: Experience[];
}

const TYPE_LABELS: Record<Experience["employment_type"], string> = {
  full_time: "Full-Time",
  internship: "Internship",
  research: "Research",
  contract: "Contract",
  freelance: "Advisory",
};

export function ExperienceSection({ experience }: ExperienceSectionProps) {
  return (
    <section id="experience" className="py-24 relative border-t border-border/50">
      <div className="section-container space-y-12">
        <div className="space-y-3 max-w-2xl">
          <span className="font-mono text-xs uppercase tracking-[0.2em] text-purple-600 dark:text-cyan-400">
            04 // Career Trajectory
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
            Professional{" "}
            <span className="neural-text-gradient">Experience & Internships</span>
          </h2>
          <p className="text-muted-foreground">
            Work history, applied ML research roles, and practical engineering
            experience.
          </p>
        </div>

        {experience.length === 0 ? (
          <div className="glass-card p-8 text-center text-muted-foreground">
            No experience entries published yet.
          </div>
        ) : (
          <div className="relative pl-6 sm:pl-10 space-y-8 before:absolute before:left-2 sm:before:left-3.5 before:top-2 before:bottom-2 before:w-px before:bg-gradient-to-b before:from-violet-500 before:via-blue-500/50 before:to-cyan-500/20">
            {experience.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: idx * 0.07 }}
                className="relative"
              >
                {/* Timeline node */}
                <span
                  aria-hidden="true"
                  className={`absolute -left-[22px] sm:-left-[34px] top-6 flex h-4 w-4 items-center justify-center rounded-full border-2 border-background ${
                    item.is_current
                      ? "bg-cyan-400 shadow-[0_0_16px_rgba(34,211,238,0.85)]"
                      : "bg-violet-500"
                  }`}
                />

                <div className="glass-card p-6 sm:p-7 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-purple-500/30 bg-purple-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-purple-600 dark:text-purple-300">
                          {TYPE_LABELS[item.employment_type] || item.employment_type}
                        </span>
                        {item.is_current && (
                          <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-emerald-600 dark:text-emerald-300">
                            Current Role
                          </span>
                        )}
                      </div>
                      <h3 className="font-display text-xl font-bold">
                        {item.role}
                      </h3>
                      <div className="flex flex-wrap items-center gap-3 text-sm">
                        {item.company_url ? (
                          <a
                            href={item.company_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-purple-600 dark:text-cyan-400 hover:underline"
                          >
                            <Briefcase className="h-3.5 w-3.5" />
                            {item.company}
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-purple-600 dark:text-cyan-400">
                            <Briefcase className="h-3.5 w-3.5" />
                            {item.company}
                          </span>
                        )}
                        {item.location && (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3.5 w-3.5" />
                            {item.location}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background/70 px-3 py-1.5 font-mono text-xs text-muted-foreground shrink-0">
                      <Calendar className="h-3.5 w-3.5 text-cyan-500" />
                      <span>
                        {formatDateLabel(item.start_date)} —{" "}
                        {item.is_current ? "Present" : formatDateLabel(item.end_date)}
                      </span>
                    </div>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.summary}
                  </p>

                  {item.highlights.length > 0 && (
                    <ul className="space-y-2 text-sm text-foreground/90">
                      {item.highlights.map((bullet, bIdx) => (
                        <li key={bIdx} className="flex items-start gap-2.5">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                          <span className="leading-relaxed">{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {item.technologies.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {item.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-border/80 bg-muted/60 px-2.5 py-0.5 font-mono text-[11px]"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
