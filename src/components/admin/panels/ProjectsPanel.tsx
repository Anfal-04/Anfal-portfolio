"use client";

import { useEffect, useState, type FormEvent } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import {
  Edit3,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type { Project, ProjectCategory } from "@/types/database";
import { FileUploadField } from "../FileUploadField";

interface ProjectFormState {
  id?: string;
  category_id: string;
  title: string;
  slug: string;
  summary: string;
  description: string;
  architecture_notes: string;
  tech_stack_csv: string;
  metrics_lines: string;
  thumbnail_url: string;
  screenshots: string[];
  video_url: string;
  github_url: string;
  demo_url: string;
  paper_url: string;
  featured: boolean;
  status: Project["status"];
  sort_order: number;
}

const EMPTY_FORM: ProjectFormState = {
  category_id: "",
  title: "",
  slug: "",
  summary: "",
  description: "",
  architecture_notes: "",
  tech_stack_csv: "Python, PyTorch, LangGraph",
  metrics_lines: "Accuracy: 95%\nLatency: 35ms",
  thumbnail_url: "",
  screenshots: [],
  video_url: "",
  github_url: "",
  demo_url: "",
  paper_url: "",
  featured: false,
  status: "published",
  sort_order: 10,
};

export function ProjectsPanel() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [categories, setCategories] = useState<ProjectCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ProjectFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Quick category creation
  const [newCatName, setNewCatName] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/projects", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to load projects.");
      }
      setProjects(data.projects || []);
      setCategories(data.categories || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load projects.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = (p: Project) => {
    setEditing({
      id: p.id,
      category_id: p.category_id || "",
      title: p.title,
      slug: p.slug,
      summary: p.summary,
      description: p.description,
      architecture_notes: p.architecture_notes || "",
      tech_stack_csv: p.tech_stack.join(", "),
      metrics_lines: p.metrics.map((m) => `${m.label}: ${m.value}`).join("\n"),
      thumbnail_url: p.thumbnail_url || "",
      screenshots: p.screenshots || [],
      video_url: p.video_url || "",
      github_url: p.github_url || "",
      demo_url: p.demo_url || "",
      paper_url: p.paper_url || "",
      featured: p.featured,
      status: p.status,
      sort_order: p.sort_order,
    });
    setError(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);

    const payload = {
      category_id: editing.category_id || null,
      title: editing.title,
      slug: editing.slug || undefined,
      summary: editing.summary,
      description: editing.description,
      architecture_notes: editing.architecture_notes || null,
      tech_stack: editing.tech_stack_csv
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      metrics: editing.metrics_lines
        .split("\n")
        .map((line) => {
          const [label, ...rest] = line.split(":");
          const value = rest.join(":").trim();
          return label?.trim() && value
            ? { label: label.trim(), value }
            : null;
        })
        .filter(Boolean),
      thumbnail_url: editing.thumbnail_url || null,
      screenshots: editing.screenshots,
      video_url: editing.video_url || null,
      github_url: editing.github_url || null,
      demo_url: editing.demo_url || null,
      paper_url: editing.paper_url || null,
      featured: editing.featured,
      status: editing.status,
      sort_order: Number(editing.sort_order || 0),
    };

    try {
      const url = editing.id
        ? `/api/admin/projects/${editing.id}`
        : "/api/admin/projects";
      const res = await adminFetch(url, {
        method: editing.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save project");
      } else {
        setEditing(null);
        await load();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save project.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this project permanently?")) return;
    await adminFetch(`/api/admin/projects/${id}`, { method: "DELETE" });
    await load();
  };

  const handleAddCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    await adminFetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newCatName.trim(), accent_color: "#8b5cf6" }),
    });
    setNewCatName("");
    await load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Projects & Media Manager
          </h2>
          <p className="text-xs text-muted-foreground">
            Create, edit, upload screenshots/videos, and publish AI/ML case
            studies.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              ...EMPTY_FORM,
              category_id: categories[0]?.id || "",
            })
          }
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-glow"
        >
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Categories Strip */}
      <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-xs text-muted-foreground uppercase">
            Categories:
          </span>
          {categories.map((c) => (
            <span
              key={c.id}
              className="rounded-full border border-border bg-background/70 px-3 py-1 text-xs font-medium"
            >
              {c.name}
            </span>
          ))}
        </div>
        <form onSubmit={handleAddCategory} className="flex items-center gap-2">
          <input
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Add category..."
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs"
          />
          <button
            type="submit"
            className="rounded-lg border border-purple-500/40 bg-purple-500/10 px-3 py-1.5 text-xs font-semibold text-purple-600 dark:text-purple-300"
          >
            Add
          </button>
        </form>
      </div>

      {/* Editor Modal / Card */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="glass-panel rounded-2xl p-6 space-y-4 border-purple-500/40"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold">
              {editing.id ? "Edit Project" : "Create New Project"}
            </h3>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="rounded-lg border border-border p-1.5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {error && (
            <p className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              required
              placeholder="Project Title *"
              value={editing.title}
              onChange={(e) =>
                setEditing({ ...editing, title: e.target.value })
              }
              className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />
            <select
              value={editing.category_id}
              onChange={(e) =>
                setEditing({ ...editing, category_id: e.target.value })
              }
              className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            >
              <option value="">No Category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              required
              placeholder="One-paragraph Summary *"
              value={editing.summary}
              onChange={(e) =>
                setEditing({ ...editing, summary: e.target.value })
              }
              className="md:col-span-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />

            <textarea
              required
              rows={6}
              placeholder="Detailed Case Study (Markdown supported) *"
              value={editing.description}
              onChange={(e) =>
                setEditing({ ...editing, description: e.target.value })
              }
              className="md:col-span-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-mono"
            />

            <input
              placeholder="Architecture Pipeline Flow (e.g. Client -> LangGraph -> pgvector)"
              value={editing.architecture_notes}
              onChange={(e) =>
                setEditing({ ...editing, architecture_notes: e.target.value })
              }
              className="md:col-span-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />

            <input
              placeholder="Tech Stack (comma separated: Python, PyTorch, pgvector)"
              value={editing.tech_stack_csv}
              onChange={(e) =>
                setEditing({ ...editing, tech_stack_csv: e.target.value })
              }
              className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />

            <textarea
              rows={2}
              placeholder="Metrics (one per line: Label: Value)"
              value={editing.metrics_lines}
              onChange={(e) =>
                setEditing({ ...editing, metrics_lines: e.target.value })
              }
              className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-mono"
            />

            <input
              placeholder="GitHub URL"
              value={editing.github_url}
              onChange={(e) =>
                setEditing({ ...editing, github_url: e.target.value })
              }
              className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />
            <input
              placeholder="Live Demo URL"
              value={editing.demo_url}
              onChange={(e) =>
                setEditing({ ...editing, demo_url: e.target.value })
              }
              className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />
          </div>

          {/* Media Upload Row */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border/60">
            <FileUploadField
              label="Upload Thumbnail"
              kind="image"
              accept="image/jpeg,image/png,image/webp"
              onUploaded={(url) =>
                setEditing({ ...editing, thumbnail_url: url })
              }
            />
            <FileUploadField
              label="Add Screenshot"
              kind="image"
              accept="image/jpeg,image/png,image/webp"
              onUploaded={(url) =>
                setEditing({
                  ...editing,
                  screenshots: [...editing.screenshots, url],
                })
              }
            />
            <FileUploadField
              label="Upload Demo Video (MP4/WebM)"
              kind="video"
              accept="video/mp4,video/webm"
              onUploaded={(url) => setEditing({ ...editing, video_url: url })}
            />
            <FileUploadField
              label="Upload Paper PDF"
              kind="document"
              accept="application/pdf"
              onUploaded={(url) => setEditing({ ...editing, paper_url: url })}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <div className="flex items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={editing.featured}
                  onChange={(e) =>
                    setEditing({ ...editing, featured: e.target.checked })
                  }
                />
                Featured Project
              </label>

              <select
                value={editing.status}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    status: e.target.value as Project["status"],
                  })
                }
                className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs"
              >
                <option value="published">Published</option>
                <option value="draft">Draft</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2 text-sm font-semibold text-white"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {editing.id ? "Update Project" : "Publish Project"}
            </button>
          </div>
        </form>
      )}

      {/* Projects List */}
      {error && !editing && (
        <p role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500">
          {error}
        </p>
      )}
      {loading ? (
        <div className="glass-card p-6 text-sm text-muted-foreground">
          Loading projects...
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {projects.map((p) => (
            <div
              key={p.id}
              className="glass-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold truncate">
                    {p.title}
                  </h3>
                  <span className="rounded-full border border-border px-2 py-0.5 font-mono text-[10px] uppercase">
                    {p.status}
                  </span>
                  {p.featured && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-cyan-500/15 px-2 py-0.5 text-[10px] font-semibold text-cyan-500">
                      <Sparkles className="h-3 w-3" />
                      Featured
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {p.summary}
                </p>
                <p className="font-mono text-[11px] text-muted-foreground">
                  {p.tech_stack.slice(0, 6).join(" · ")} · {p.view_count} views
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(p)}
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:border-purple-500"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(p.id)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-3 py-1.5 text-xs font-medium text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
