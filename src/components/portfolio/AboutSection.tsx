"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Bot,
  Briefcase,
  Code2,
  Cpu,
  Download,
  GraduationCap,
  Send,
  Sparkles,
} from "lucide-react";
import type {
  Achievement,
  Education,
  Experience,
  Profile,
  Skill,
} from "@/types/database";
import { formatDateLabel } from "@/lib/utils";
import { Tilt3DCard } from "./Tilt3DCard";

interface AboutSectionProps {
  profile: Profile;
  education: Education[];
  experience: Experience[];
  achievements: Achievement[];
  skills: Skill[];
  projectsCount: number;
  chatbotEnabled: boolean;
}

export function AboutSection({
  profile,
  education,
  experience,
  achievements,
  skills,
  projectsCount,
  chatbotEnabled,
}: AboutSectionProps) {
  const reducedMotion = useReducedMotion();
  const bioParagraphs = profile.full_bio
    .split(/\n\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const certificateCount = achievements.filter(
    (a) => a.category.toLowerCase() === "certificate"
  ).length;

  const openAssistant = () => {
    window.dispatchEvent(new CustomEvent("open-portfolio-chatbot"));
  };

  return (
    <section id="about" className="py-24 relative z-10">
      <div className="section-container space-y-20">
        {/* Centered Title */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          className="text-center"
        >
          <h2 className="font-display text-4xl sm:text-5xl font-bold tracking-tight">
            About Me
          </h2>
        </motion.div>

        {/* 3-Column Spotlight (Exact Video Layout: Left Greeting | Center Glowing Portrait | Right Bio) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          {/* Left Identity */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            className="lg:col-span-4 space-y-5 text-center lg:text-left"
          >
            <div className="space-y-1">
              <p className="font-display text-3xl sm:text-4xl font-bold text-[#2b7fff]">
                Hi, I&apos;m
              </p>
              <h3 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-[1.08]">
                {profile.full_name}
              </h3>
            </div>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
              <a
                href="#contact"
                className="inline-flex items-center gap-2 rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_0_25px_-5px_rgba(37,99,235,0.75)] transition hover:bg-blue-500"
              >
                <Send className="h-3.5 w-3.5" />
                Contact Me
              </a>
              <a
                href={profile.cv_url}
                download={profile.cv_filename}
                className="inline-flex items-center gap-2 rounded-xl border border-border dark:border-white/15 bg-surface/70 dark:bg-white/[0.04] px-4 py-2.5 text-xs font-semibold transition hover:border-blue-500/60"
              >
                <Download className="h-3.5 w-3.5" />
                Download CV
              </a>
            </div>
          </motion.div>

          {/* Center Glowing Portrait */}
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true, amount: 0.25 }}
            className="lg:col-span-4 flex justify-center"
          >
            <Tilt3DCard maxTilt={5} className="relative group w-64 sm:w-72 rounded-3xl">
              <div
                aria-hidden="true"
                className="absolute -inset-4 rounded-full bg-blue-600/25 blur-3xl transition duration-500 group-hover:bg-blue-500/40"
              />
              <div className="relative overflow-hidden rounded-3xl border border-blue-500/30 bg-[#080f22] shadow-2xl">
                <img
                  src={profile.avatar_url || "/images/profile.jpg"}
                  alt={`${profile.full_name} portrait`}
                  className="aspect-[4/4.8] w-full object-cover object-top transition duration-500 group-hover:scale-[1.04]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#050914] via-[#050914]/40 to-transparent"
                />
              </div>
            </Tilt3DCard>
          </motion.div>

          {/* Right Bio Paragraphs + View Projects Button */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            className="lg:col-span-4 space-y-4 text-sm sm:text-[15px] text-muted-foreground leading-relaxed"
          >
            {bioParagraphs.slice(0, 2).map((para, i) => (
              <p key={i}>{para}</p>
            ))}

            {profile.career_objectives && (
              <p className="text-foreground/90 font-medium">
                {profile.career_objectives}
              </p>
            )}

            <div className="pt-2">
              <a
                href="#portfolio"
                className="inline-flex items-center gap-2 rounded-xl border border-border dark:border-white/15 bg-surface/70 dark:bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-foreground transition hover:border-blue-500/60"
              >
                <Code2 className="h-3.5 w-3.5 text-blue-400" />
                View Projects
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </motion.div>
        </div>

        {/* 2-Column Education & Experience Timeline (Exact Video Layout) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Education Column */}
          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold">Education</h3>
            {education.length === 0 ? (
              <div className="glass-card p-5 text-sm text-muted-foreground">
                Education details coming soon.
              </div>
            ) : (
              <div className="space-y-4">
                {education.map((edu) => (
                  <div
                    key={edu.id}
                    className="glass-card p-5 flex items-start gap-4"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-400">
                      <GraduationCap className="h-6 w-6" />
                    </span>
                    <div className="space-y-1.5 min-w-0">
                      <h4 className="font-display text-base font-bold leading-snug">
                        {edu.institution}
                      </h4>
                      <p className="text-sm text-blue-400 font-medium">
                        {edu.degree} — {edu.field_of_study}
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        {formatDateLabel(edu.start_date)} –{" "}
                        {formatDateLabel(edu.end_date)}
                        {edu.location ? ` · ${edu.location}` : ""}
                      </p>
                      {edu.honors.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {edu.honors.map((h) => (
                            <span
                              key={h}
                              className="rounded-md border border-blue-500/30 bg-blue-500/10 px-2 py-0.5 font-mono text-[11px] text-blue-300"
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Experience Column */}
          <div className="space-y-4">
            <h3 className="font-display text-xl font-bold">Experience</h3>
            {experience.length === 0 ? (
              <div className="glass-card p-5 text-sm text-muted-foreground">
                Experience details coming soon.
              </div>
            ) : (
              <div className="space-y-4">
                {experience.map((exp) => (
                  <div key={exp.id} className="glass-card p-5 space-y-3">
                    <div className="flex items-start gap-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-600/15 border border-blue-500/30 text-blue-400">
                        <Briefcase className="h-6 w-6" />
                      </span>
                      <div className="space-y-1 min-w-0">
                        <h4 className="font-display text-base font-bold leading-snug">
                          {exp.role}
                        </h4>
                        <p className="text-sm text-blue-400 font-medium">
                          {exp.company}
                          {exp.location ? ` · ${exp.location}` : ""}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {formatDateLabel(exp.start_date)} –{" "}
                          {exp.is_current
                            ? "Present"
                            : formatDateLabel(exp.end_date)}
                        </p>
                      </div>
                    </div>

                    {exp.highlights.length > 0 && (
                      <ul className="space-y-1.5 pl-1 text-xs sm:text-sm text-muted-foreground">
                        {exp.highlights.slice(0, 4).map((h, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                            <span>{h}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3 Bold Horizontal Metric Cards (Exact Video Style) */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.45 }}
          className="grid grid-cols-1 sm:grid-cols-3 gap-5"
        >
          <Tilt3DCard
            maxTilt={4.5}
            className="glass-card p-6 flex flex-col justify-between min-h-[144px]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-blue-400">
                <Code2 className="h-5 w-5" />
              </span>
              <span className="font-display text-4xl font-bold tabular-nums">
                {projectsCount}
              </span>
            </div>
            <div className="pt-5">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">
                PROJECTS
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                AI & Python projects built
              </p>
            </div>
          </Tilt3DCard>

          <Tilt3DCard
            maxTilt={4.5}
            className="glass-card p-6 flex flex-col justify-between min-h-[144px]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-blue-400">
                <Award className="h-5 w-5" />
              </span>
              <span className="font-display text-4xl font-bold tabular-nums">
                {certificateCount}
              </span>
            </div>
            <div className="pt-5">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">
                CERTIFICATES
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Verified AI, Python & Cisco certifications
              </p>
            </div>
          </Tilt3DCard>

          <Tilt3DCard
            maxTilt={4.5}
            className="glass-card p-6 flex flex-col justify-between min-h-[144px]"
          >
            <div className="flex items-center justify-between">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-blue-400">
                <Cpu className="h-5 w-5" />
              </span>
              <span className="font-display text-4xl font-bold tabular-nums">
                {skills.length}
              </span>
            </div>
            <div className="pt-5">
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-foreground">
                SKILLS
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Core AI, ML & Python capabilities
              </p>
            </div>
          </Tilt3DCard>
        </motion.div>

        {/* Sleek Dark Split Feature Card (Inspired by video's "A little music. A lot of ideas." card) */}
        <div className="rounded-3xl border border-border/80 dark:border-white/10 bg-surface/85 dark:bg-[#070d1f]/90 p-6 sm:p-10 shadow-2xl">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-5">
              <h3 className="font-display text-3xl sm:text-4xl font-bold tracking-tight leading-tight">
                A little code.
                <br />
                <span className="text-[#2b7fff]">A lot of ideas.</span>
              </h3>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {profile.professional_journey}
              </p>
              {chatbotEnabled && (
                <button
                  type="button"
                  onClick={openAssistant}
                  className="inline-flex items-center gap-2 rounded-full border border-blue-500/40 bg-blue-600/15 px-4 py-2 text-xs font-semibold text-blue-500 dark:text-blue-300 transition hover:bg-blue-600/25"
                >
                  <Bot className="h-4 w-4" />
                  Chat with Anfal AI Assistant
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Right Interactive Track-List Card (CV Skills & Focus Topics) */}
            <div className="lg:col-span-7 rounded-2xl border border-border/70 dark:border-white/10 bg-background/80 dark:bg-[#0b1328] overflow-hidden">
              <div className="flex items-center justify-between gap-3 border-b border-border/60 dark:border-white/10 bg-gradient-to-r from-blue-600/20 via-indigo-600/15 to-transparent p-4 sm:p-5">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-sky-500 text-white shadow-lg">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-display text-base font-bold">
                      AI Learning & Engineering Stack
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {profile.full_name} · Live from Portfolio Database
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-blue-600/20 px-3 py-1 font-mono text-[11px] font-semibold text-blue-400">
                  {skills.length} tracks
                </span>
              </div>

              <div className="divide-y divide-border/50 dark:divide-white/[0.06] max-h-64 overflow-y-auto">
                {skills.slice(0, 7).map((sk, idx) => (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={openAssistant}
                    className="w-full flex items-center justify-between gap-4 px-4 sm:px-5 py-3 text-left transition hover:bg-blue-600/10"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="font-mono text-xs text-muted-foreground w-4">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium truncate">
                          {sk.name}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {sk.description || sk.category}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs text-blue-400 shrink-0">
                      {sk.proficiency}%
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
