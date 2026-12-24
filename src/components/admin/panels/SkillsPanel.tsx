"use client";

import { useEffect, useState, type FormEvent } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { Check, Edit3, Plus, Trash2, X } from "lucide-react";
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
  "Professional Skills",
];

export function SkillsPanel() {
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [category, setCategory] = useState(SKILL_CATEGORIES[0]);
  const [proficiency, setProficiency] = useState(88);
  const [years, setYears] = useState(1.5);
  const [description, setDescription] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Edit state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editProficiency, setEditProficiency] = useState(80);
  const [editYears, setEditYears] = useState(1);
  const [editDescription, setEditDescription] = useState("");
  const [editFeatured, setEditFeatured] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminFetch("/api/admin/skills", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || "Failed to load skills");
      }
      setSkills(Array.isArray(data.skills) ? data.skills : []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while loading skills");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    try {
      const res = await adminFetch("/api/admin/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          category,
          proficiency,
          years_experience: years,
          description: description.trim() || null,
          is_featured: isFeatured,
          sort_order: skills.length + 1,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to add skill");
        return;
      }
      setName("");
      setDescription("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while adding skill");
    }
  };

  const startEdit = (skill: Skill) => {
    setEditingId(skill.id);
    setEditName(skill.name);
    setEditCategory(skill.category);
    setEditProficiency(skill.proficiency);
    setEditYears(skill.years_experience);
    setEditDescription(skill.description || "");
    setEditFeatured(skill.is_featured);
    setError(null);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingId) return;
    setError(null);
    try {
      const res = await adminFetch(`/api/admin/skills/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          category: editCategory.trim(),
          proficiency: editProficiency,
          years_experience: editYears,
          description: editDescription.trim() || null,
          is_featured: editFeatured,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to update skill");
        return;
      }
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while updating skill");
    }
  };

  const handleProficiencyChange = async (skill: Skill, nextVal: number) => {
    setError(null);
    setSkills((prev) =>
      prev.map((s) => (s.id === skill.id ? { ...s, proficiency: nextVal } : s))
    );
    try {
      const res = await adminFetch(`/api/admin/skills/${skill.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proficiency: nextVal }),
      });
      if (!res.ok) {
        setSkills((prev) =>
          prev.map((s) =>
            s.id === skill.id ? { ...s, proficiency: skill.proficiency } : s
          )
        );
      }
    } catch (err) {
      setSkills((prev) =>
        prev.map((s) =>
          s.id === skill.id ? { ...s, proficiency: skill.proficiency } : s
        )
      );
      setError(err instanceof Error ? err.message : "Network error while saving proficiency");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this skill from your portfolio?")) return;
    try {
      const res = await adminFetch(`/api/admin/skills/${id}`, { method: "DELETE" });
      if (!res.ok) return;
      if (editingId === id) setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while deleting skill");
    }
  };

  const categoryChoices = Array.from(
    new Set([...SKILL_CATEGORIES, ...skills.map((s) => s.category)])
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold">
          Technical Skills Manager
        </h2>
        <p className="text-xs text-muted-foreground">
          Add, edit, delete, and adjust live proficiency percentages across
          AI/ML domains.
        </p>
      </div>

      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-500">
          {error}
        </div>
      )}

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
            {categoryChoices.map((c) => (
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

      {/* Skills Grid */}
      {loading ? (
        <div className="glass-card p-6 text-sm text-muted-foreground">
          Loading skills...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {skills.map((skill) =>
            editingId === skill.id ? (
              <form
                key={skill.id}
                onSubmit={handleSaveEdit}
                className="glass-card p-4 space-y-3 border-purple-500/50"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase text-cyan-500">
                    Editing Skill
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <input
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Skill Name"
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-sm"
                  />
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-sm"
                  >
                    {categoryChoices.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Tools / description"
                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm"
                />
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-1 min-w-[140px]">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={editProficiency}
                      onChange={(e) => setEditProficiency(Number(e.target.value))}
                      className="flex-1 accent-violet-500"
                    />
                    <span className="font-mono text-xs font-bold w-10 text-right">
                      {editProficiency}%
                    </span>
                  </div>
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={editYears}
                    onChange={(e) => setEditYears(Number(e.target.value))}
                    className="w-20 rounded-xl border border-border bg-background px-2.5 py-1 text-xs"
                    title="Years experience"
                  />
                  <label className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={editFeatured}
                      onChange={(e) => setEditFeatured(e.target.checked)}
                    />
                    Featured
                  </label>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingId(null)}
                    className="rounded-lg border border-border px-3 py-1.5 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save
                  </button>
                </div>
              </form>
            ) : (
              <div
                key={skill.id}
                className="glass-card p-4 space-y-2.5 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10px] uppercase text-cyan-500">
                        {skill.category}
                      </span>
                      {skill.is_featured && (
                        <span className="rounded bg-purple-500/15 px-1.5 py-0.5 font-mono text-[9px] uppercase text-purple-400">
                          Featured
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-sm">{skill.name}</p>
                    {skill.description && (
                      <p className="text-xs text-muted-foreground">
                        {skill.description}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(skill)}
                      aria-label={`Edit ${skill.name}`}
                      className="rounded-lg p-1.5 text-muted-foreground hover:text-cyan-400"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(skill.id)}
                      aria-label={`Delete ${skill.name}`}
                      className="rounded-lg p-1.5 text-muted-foreground hover:text-red-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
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
            )
          )}
        </div>
      )}
    </div>
  );
}
