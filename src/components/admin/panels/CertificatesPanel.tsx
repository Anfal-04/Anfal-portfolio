"use client";

import { useEffect, useState, type FormEvent } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import {
  Award,
  Check,
  Edit3,
  ExternalLink,
  FileText,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import type { Achievement } from "@/types/database";
import { FileUploadField } from "../FileUploadField";

interface CertFormState {
  id?: string;
  title: string;
  issuer: string;
  achieved_date: string;
  description: string;
  credential_url: string;
  sort_order: number;
}

const EMPTY_CERT: CertFormState = {
  title: "",
  issuer: "",
  achieved_date: new Date().toISOString().slice(0, 7),
  description: "",
  credential_url: "",
  sort_order: 10,
};

function isPdfUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.toLowerCase().split("?")[0].endsWith(".pdf");
}

export function CertificatesPanel() {
  const [certificates, setCertificates] = useState<Achievement[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<CertFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminFetch("/api/admin/achievements", { cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Failed to load certificates");
      const all = (data.achievements || []) as Achievement[];
      setCertificates(all.filter((a) => a.category.toLowerCase() === "certificate"));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load certificates");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const startEdit = (cert: Achievement) => {
    setEditing({
      id: cert.id,
      title: cert.title,
      issuer: cert.issuer,
      achieved_date: cert.achieved_date,
      description: cert.description,
      credential_url: cert.credential_url || "",
      sort_order: cert.sort_order,
    });
    setError(null);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);

    try {
      const url = editing.id
        ? `/api/admin/achievements/${editing.id}`
        : "/api/admin/achievements";
      const res = await adminFetch(url, {
        method: editing.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editing.title.trim(),
          issuer: editing.issuer.trim(),
          achieved_date: editing.achieved_date.trim(),
          category: "Certificate",
          description: editing.description.trim(),
          credential_url: editing.credential_url.trim() || null,
          sort_order: Number(editing.sort_order || 0),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save certificate");
      } else {
        setEditing(null);
        await load();
      }
    } catch {
      setError("Network error while saving certificate.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this certificate permanently?")) return;
    try {
      const res = await adminFetch(`/api/admin/achievements/${id}`, { method: "DELETE" });
      if (res.ok) await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete certificate");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Certificates & Credentials Manager
          </h2>
          <p className="text-xs text-muted-foreground">
            Add, edit, delete, and upload certificate images or PDF documents
            displayed in your public portfolio gallery.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              ...EMPTY_CERT,
              sort_order: certificates.length + 1,
            })
          }
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-white shadow-glow"
        >
          <Plus className="h-4 w-4" />
          Add Certificate
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="glass-panel rounded-2xl p-6 space-y-4 border-purple-500/40"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold">
              {editing.id ? "Edit Certificate" : "Add New Certificate"}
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
              placeholder="Certificate Title *"
              value={editing.title}
              onChange={(e) =>
                setEditing({ ...editing, title: e.target.value })
              }
              className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />
            <input
              required
              placeholder="Issuing Organization (e.g. Simplilearn, Cisco) *"
              value={editing.issuer}
              onChange={(e) =>
                setEditing({ ...editing, issuer: e.target.value })
              }
              className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />
            <input
              required
              placeholder="Issue Date (YYYY-MM or YYYY) *"
              value={editing.achieved_date}
              onChange={(e) =>
                setEditing({ ...editing, achieved_date: e.target.value })
              }
              className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              placeholder="Sort Order"
              value={editing.sort_order}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  sort_order: Number(e.target.value || 0),
                })
              }
              className="rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />
            <textarea
              required
              rows={2}
              placeholder="Description / Certificate Code / Verification Details *"
              value={editing.description}
              onChange={(e) =>
                setEditing({ ...editing, description: e.target.value })
              }
              className="md:col-span-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
            />
            <input
              placeholder="Certificate Image or PDF URL (or upload below)"
              value={editing.credential_url}
              onChange={(e) =>
                setEditing({ ...editing, credential_url: e.target.value })
              }
              className="md:col-span-2 rounded-xl border border-border bg-background px-3.5 py-2 text-sm font-mono"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-border/60">
            <div className="flex flex-wrap items-center gap-3">
              <FileUploadField
                label="Upload Certificate Image"
                kind="image"
                accept="image/jpeg,image/png,image/webp"
                onUploaded={(url) =>
                  setEditing({ ...editing, credential_url: url })
                }
              />
              <FileUploadField
                label="Upload Certificate PDF"
                kind="document"
                accept="application/pdf"
                onUploaded={(url) =>
                  setEditing({ ...editing, credential_url: url })
                }
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2 text-sm font-semibold text-white"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              {editing.id ? "Update Certificate" : "Save Certificate"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="glass-card p-6 text-sm text-muted-foreground">
          Loading certificates...
        </div>
      ) : certificates.length === 0 ? (
        <div className="glass-card p-8 text-center text-sm text-muted-foreground">
          <Award className="h-7 w-7 mx-auto mb-2 opacity-60" />
          No certificates added yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {certificates.map((cert) => (
            <div
              key={cert.id}
              className="glass-card p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-3">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-border bg-background/60 flex items-center justify-center">
                  {cert.credential_url ? (
                    isPdfUrl(cert.credential_url) ? (
                      <div className="flex flex-col items-center gap-2 text-cyan-400">
                        <FileText className="h-9 w-9" />
                        <span className="font-mono text-[11px]">PDF Document</span>
                      </div>
                    ) : (
                      <img
                        src={cert.credential_url}
                        alt={cert.title}
                        className="h-full w-full object-cover"
                      />
                    )
                  ) : (
                    <Award className="h-9 w-9 text-blue-400 opacity-60" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-cyan-500 truncate">
                      {cert.issuer}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                      {cert.achieved_date}
                    </span>
                  </div>
                  <p className="font-display text-sm font-bold leading-snug">
                    {cert.title}
                  </p>
                  <p className="text-xs text-muted-foreground line-clamp-2">
                    {cert.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                {cert.credential_url ? (
                  <a
                    href={cert.credential_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-cyan-500 hover:underline"
                  >
                    Open File
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ) : (
                  <span className="text-[11px] text-muted-foreground">No file</span>
                )}

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(cert)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs hover:border-purple-500"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(cert.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-red-500/40 px-2.5 py-1 text-xs text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
