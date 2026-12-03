"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Skill } from "@/types/database";

const SKILL_CATEGORIES = [
  "Machine Learning",
  "Deep Learning",
  "NLP",
  "Computer Vision",
  "Python",
  "TensorFlow / PyTorch",
  "AI Automation",
  "Backend Development",
];

export function SkillsPanel() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(SKILL_CATEGORIES[0]);
  const [proficiency, setProficiency] = useState(88);
  const [years, setYears] = useState(3);
  const [description, setDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  const load = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/skills", { cache: "no-store" });
    const data = await res.json();
    setSkills(data.skills || []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await fetch("/api/admin/skills", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: name.trim(),
        category,
        proficiency,
        years_experience: years,
        description: description || null,
        is_featured: isFeatured,
        sort_order: skills.length + 1,
      }),
    });
    setName("");
    setDescription("");
    await load();
  };

  const handleProficiencyChange = async (skill: Skill, nextVal: number) => {
    setSkills((prev) =>
      prev.map((s) => (s.id === skill.id ? { ...s, proficiency: nextVal } : s))
    );
    await fetch(`/api/admin/skills/${skill.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ proficiency: nextVal }),
    });
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/admin/skills/${id}`, { method: "DELETE" });
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">
          Technical Skills Manager
        </h2>
        <p className="text-xs text-muted-foreground">
          Adjust live proficiency levels or add capabilities across AI/ML
          domains.
        </p>
      </div>

      {/* Add Skill Form */}
      <form
        onSubmit={handleAdd}
        className="glass-card p-5 grid grid-cols-1 md:grid-cols-6 gap-3 items-end"
      >
        <div className="md:col-span-2 space-y-1">
          <label className="text-xs text-muted-foreground">Skill Name *</label>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Reinforcement Learning (RLHF)"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div className="md:col-span-2 space-y-1">
          <label className="text-xs text-muted-foreground">Domain</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          >
            {SKILL_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">
            Level ({proficiency}%)
          </label>
          <input
            type="range"
            min={10}
            max={100}
            value={proficiency}
            onChange={(e) => setProficiency(Number(e.target.value))}
            className="w-full accent-violet-500"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Years</label>
          <input
            type="number"
            step="0.5"
            min={0}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div className="md:col-span-4 space-y-1">
          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Key tools / libraries (optional)"
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div className="md:col-span-2 flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              checked={isFeatured}
              onChange={(e) => setIsFeatured(e.target.checked)}
            />
            Featured
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-4 w-4" />
            Add Skill
          </button>
        </div>
      </form>

      {/* Skills Table */}
      {loading ? (
        <div className="glass-card p-6 text-sm text-muted-foreground">
          Loading skills...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {skills.map((skill) => (
            <div
              key={skill.id}
              className="glass-card p-4 space-y-2.5 flex flex-col justify-between"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] uppercase text-cyan-500">
                    {skill.category}
                  </span>
                  <p className="font-semibold text-sm">{skill.name}</p>
                  {skill.description && (
                    <p className="text-xs text-muted-foreground">
                      {skill.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(skill.id)}
                  aria-label={`Delete ${skill.name}`}
                  className="rounded-lg p-1.5 text-muted-foreground hover:text-red-500"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={skill.proficiency}
                  onChange={(e) =>
                    handleProficiencyChange(skill, Number(e.target.value))
                  }
                  className="flex-1 accent-violet-500"
                />
                <span className="font-mono text-xs font-bold w-10 text-right">
                  {skill.proficiency}%
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
