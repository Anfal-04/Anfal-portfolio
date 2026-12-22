"use client";

import { useEffect, useState, type FormEvent } from "react";
import { CheckCircle2, FileText, Loader2, Save } from "lucide-react";
import { adminFetch } from "@/lib/admin-fetch";
import type { Profile } from "@/types/database";
import { FileUploadField } from "../FileUploadField";

export function ProfilePanel() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await adminFetch("/api/admin/profile", { cache: "no-store" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || "Failed to load profile");
        if (!data.profile) throw new Error("Profile data was not returned by the server");
        setProfile(data.profile);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError(null);
    setStatusMsg(null);
    try {
      const res = await adminFetch("/api/admin/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Failed to save profile");
      } else {
        setProfile(data.profile);
        setStatusMsg("Profile saved & public portfolio updated.");
      }
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="glass-card p-8 text-sm text-muted-foreground">
        Loading profile editor...
      </div>
    );
  }

  if (!profile) {
    return (
      <div role="alert" className="glass-card p-6 text-sm text-red-500">
        {error || "Profile could not be loaded. Please refresh and try again."}
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Profile, Biography & CV Manager
          </h2>
          <p className="text-xs text-muted-foreground">
            Changes immediately appear in the Hero, About, Contact, and RAG
            assistant.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-glow disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          Save Profile
        </button>
      </div>

      {statusMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-500">
          <CheckCircle2 className="h-4 w-4" />
          {statusMsg}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-500">
          {error}
        </div>
      )}

      {/* Avatar & CV Uploads */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="glass-card p-5 flex items-center gap-4">
          <img
            src={profile.avatar_url || "/images/profile.jpg"}
            alt="Profile avatar"
            className="h-20 w-20 rounded-2xl object-cover border border-border shrink-0"
          />
          <div className="space-y-2 min-w-0">
            <p className="text-sm font-semibold">Profile Portrait</p>
            <p className="text-xs font-mono text-muted-foreground truncate">
              {profile.avatar_url}
            </p>
            <FileUploadField
              label="Upload New Portrait"
              kind="image"
              accept="image/jpeg,image/png,image/webp"
              onUploaded={(url) => setProfile({ ...profile, avatar_url: url })}
            />
          </div>
        </div>

        <div className="glass-card p-5 flex items-center gap-4">
          <span className="flex h-20 w-20 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-500 shrink-0">
            <FileText className="h-8 w-8" />
          </span>
          <div className="space-y-2 min-w-0">
            <p className="text-sm font-semibold">Curriculum Vitae (PDF)</p>
            <a
              href={profile.cv_url}
              target="_blank"
              rel="noopener noreferrer"
              className="block text-xs font-mono text-cyan-500 hover:underline truncate"
            >
              {profile.cv_filename}
            </a>
            <FileUploadField
              label="Upload New CV PDF"
              kind="document"
              accept="application/pdf"
              onUploaded={(url, filename) =>
                setProfile({ ...profile, cv_url: url, cv_filename: filename })
              }
            />
          </div>
        </div>
      </div>

      {/* Core Identity */}
      <div className="glass-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Full Name
          </label>
          <input
            required
            value={profile.full_name}
            onChange={(e) =>
              setProfile({ ...profile, full_name: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Professional Headline
          </label>
          <input
            required
            value={profile.headline}
            onChange={(e) =>
              setProfile({ ...profile, headline: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="md:col-span-2 space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Hero Tagline
          </label>
          <input
            required
            value={profile.tagline}
            onChange={(e) =>
              setProfile({ ...profile, tagline: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Contact Email
          </label>
          <input
            type="email"
            required
            value={profile.contact_email}
            onChange={(e) =>
              setProfile({ ...profile, contact_email: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Location
          </label>
          <input
            value={profile.location}
            onChange={(e) =>
              setProfile({ ...profile, location: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Phone Number
          </label>
          <input
            value={profile.phone ?? ""}
            onChange={(e) =>
              setProfile({ ...profile, phone: e.target.value || null })
            }
            placeholder="+92 ..."
            className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Availability Status
          </label>
          <select
            value={profile.availability_status}
            onChange={(e) =>
              setProfile({
                ...profile,
                availability_status: e.target
                  .value as Profile["availability_status"],
              })
            }
            className="w-full rounded-xl border border-border bg-background px-3.5 py-2 text-sm"
          >
            <option value="available">Available</option>
            <option value="open_to_offers">Open to Offers</option>
            <option value="consulting">Consulting / Advisory</option>
            <option value="unavailable">Unavailable</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Availability Banner Text
          </label>
          <input
            value={profile.availability_text}
            onChange={(e) =>
              setProfile({ ...profile, availability_text: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-3 gap-3 md:col-span-2 pt-2">
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">Years Exp.</label>
            <input
              type="number"
              min={0}
              value={profile.years_experience}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  years_experience: Number(e.target.value),
                })
              }
              className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">
              Completed Systems
            </label>
            <input
              type="number"
              min={0}
              value={profile.projects_completed}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  projects_completed: Number(e.target.value),
                })
              }
              className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">
              Publications
            </label>
            <input
              type="number"
              min={0}
              value={profile.papers_published}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  papers_published: Number(e.target.value),
                })
              }
              className="w-full rounded-xl border border-border bg-background/80 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Biography Narratives */}
      <div className="glass-card p-6 space-y-4">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Short Introduction
          </label>
          <textarea
            rows={2}
            value={profile.short_bio}
            onChange={(e) =>
              setProfile({ ...profile, short_bio: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Full Biography
          </label>
          <textarea
            rows={5}
            value={profile.full_bio}
            onChange={(e) =>
              setProfile({ ...profile, full_bio: e.target.value })
            }
            className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Professional Journey
            </label>
            <textarea
              rows={4}
              value={profile.professional_journey}
              onChange={(e) =>
                setProfile({ ...profile, professional_journey: e.target.value })
              }
              className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Career Objectives
            </label>
            <textarea
              rows={4}
              value={profile.career_objectives}
              onChange={(e) =>
                setProfile({ ...profile, career_objectives: e.target.value })
              }
              className="w-full rounded-xl border border-border bg-background/80 px-3.5 py-2 text-sm"
            />
          </div>
        </div>
      </div>
    </form>
  );
}
