"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Cpu, Layers, Sparkles } from "lucide-react";
import type { Skill } from "@/types/database";

interface SkillsSectionProps {
  skills: Skill[];
}

export function SkillsSection({ skills }: SkillsSectionProps) {
  const categories = useMemo(() => {
    const unique = Array.from(new Set(skills.map((s) => s.category)));
    return ["All", ...unique];
  }, [skills]);

  const [activeCategory, setActiveCategory] = useState("All");

  const filtered = useMemo(() => {
    if (activeCategory === "All") return skills;
    return skills.filter((s) => s.category === activeCategory);
  }, [skills, activeCategory]);

  const grouped = useMemo(() => {
    const map = new Map<string, Skill[]>();
    for (const sk of filtered) {
      const list = map.get(sk.category) ?? [];
      list.push(sk);
      map.set(sk.category, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <section id="skills" className="py-24 relative border-t border-border/50">
      <div className="section-container space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-purple-600 dark:text-cyan-400">
              02 // Technical Capabilities
            </span>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight">
              AI/ML Engineering{" "}
              <span className="neural-text-gradient">Skill Matrix</span>
            </h2>
            <p className="text-muted-foreground">
              Core capabilities across Machine Learning, Deep Learning, Python,
              AI Automation, and Software Engineering.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface/70 px-4 py-2.5 font-mono text-xs text-muted-foreground">
            <Cpu className="h-4 w-4 text-purple-500" />
            <span>{skills.length} tracked capabilities</span>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Skill categories"
          className="flex flex-wrap gap-2"
        >
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveCategory(cat)}
                className={`rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition ${
                  active
                    ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white shadow-glow"
                    : "border border-border bg-surface/70 text-muted-foreground hover:text-foreground hover:border-purple-500/45"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {skills.length === 0 ? (
          <div className="glass-card p-8 text-center text-muted-foreground">
            No skills configured yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {grouped.map(([category, items], groupIdx) => {
              const avg = Math.round(
                items.reduce((acc, s) => acc + s.proficiency, 0) / items.length
              );
              return (
                <motion.div
                  key={category}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ delay: groupIdx * 0.05 }}
                  className="glass-card p-6 space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-border/60 pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-300">
                        <Layers className="h-4 w-4" />
                      </span>
                      <h3 className="font-display text-base sm:text-lg font-bold">
                        {category}
                      </h3>
                    </div>
                    <span className="font-mono text-xs text-cyan-600 dark:text-cyan-400">
                      Avg {avg}%
                    </span>
                  </div>

                  <div className="space-y-4">
                    {items.map((skill) => (
                      <div key={skill.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-sm">
                          <div className="flex items-center gap-2 font-medium">
                            <span>{skill.name}</span>
                            {skill.is_featured && (
                              <Sparkles className="h-3.5 w-3.5 text-cyan-500" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground shrink-0">
                            <span>{skill.years_experience}y</span>
                            <span className="font-semibold text-foreground">
                              {skill.proficiency}%
                            </span>
                          </div>
                        </div>

                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <motion.div
                            initial={{ width: 0 }}
                            whileInView={{ width: `${skill.proficiency}%` }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.85, ease: "easeOut" }}
                            className="h-full rounded-full bg-gradient-to-r from-violet-600 via-blue-500 to-cyan-400"
                          />
                        </div>

                        {skill.description && (
                          <p className="text-xs text-muted-foreground">
                            {skill.description}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
