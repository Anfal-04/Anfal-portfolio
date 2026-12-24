"use client";

import { useEffect, useState, type FormEvent } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { Plus, Trash2 } from "lucide-react";
import type { Achievement, Education, Experience } from "@/types/database";

export function CareerPanel() {
  const [subTab, setSubTab] = useState<
    "experience" | "education" | "achievements"
  >("experience");
  const [experience, setExperience] = useState<Experience[]>([]);
  const [education, setEducation] = useState<Education[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Experience form
  const [expRole, setExpRole] = useState("");
  const [expCompany, setExpCompany] = useState("");
  const [expLocation, setExpLocation] = useState("");
  const [expType, setExpType] = useState<Experience["employment_type"]>("full_time");
  const [expStart, setExpStart] = useState("2025-01");
  const [expEnd, setExpEnd] = useState("");
  const [expCurrent, setExpCurrent] = useState(true);
  const [expSummary, setExpSummary] = useState("");
  const [expHighlights, setExpHighlights] = useState("");
  const [expTech, setExpTech] = useState("");

  // Education form
  const [eduInst, setEduInst] = useState("");
  const [eduDegree, setEduDegree] = useState("");
  const [eduField, setEduField] = useState("");
  const [eduStart, setEduStart] = useState("2022-09");
  const [eduEnd, setEduEnd] = useState("2024-05");
  const [eduGpa, setEduGpa] = useState("");
  const [eduThesis, setEduThesis] = useState("");

  // Achievement form
  const [achTitle, setAchTitle] = useState("");
  const [achIssuer, setAchIssuer] = useState("");
  const [achDate, setAchDate] = useState("2025-06");
  const [achCat, setAchCat] = useState("Award");
  const [achDesc, setAchDesc] = useState("");

  const loadAll = async () => {
    try {
      const responses = await Promise.all([
        fetch("/api/admin/experience", { cache: "no-store" }),
        fetch("/api/admin/education", { cache: "no-store" }),
        fetch("/api/admin/achievements", { cache: "no-store" }),
      ]);
      const [exRes, edRes, acRes] = responses;
      const [exData, edData, acData] = await Promise.all(
        responses.map((response) => response.json().catch(() => ({})))
      );
      if (responses.some((response) => !response.ok)) {
        throw new Error(
          [exRes, edRes, acRes].find((response) => !response.ok)
            ? "Unable to load all career records. Please refresh and try again."
            : "Unable to load career records."
        );
      }
      setExperience(exData.experience || []);
      setEducation(edData.education || []);
      setAchievements(acData.achievements || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load career records.");
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const addExperience = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminFetch("/api/admin/experience", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role: expRole,
          company: expCompany,
          location: expLocation,
          employment_type: expType,
          start_date: expStart,
          end_date: expCurrent ? null : expEnd || null,
          is_current: expCurrent,
          summary: expSummary,
          highlights: expHighlights.split("\n").map((s) => s.trim()).filter(Boolean),
          technologies: expTech.split(",").map((s) => s.trim()).filter(Boolean),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to add experience. Your form was kept.");
        return;
      }
      setExpRole("");
      setExpCompany("");
      setExpSummary("");
      setExpHighlights("");
      setExpTech("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while adding experience.");
    }
  };

  const addEducation = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminFetch("/api/admin/education", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          institution: eduInst,
          degree: eduDegree,
          field_of_study: eduField,
          start_date: eduStart,
          end_date: eduEnd || null,
          gpa: eduGpa || null,
          thesis_title: eduThesis || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to add education. Your form was kept.");
        return;
      }
      setEduInst("");
      setEduDegree("");
      setEduField("");
      setEduThesis("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while adding education.");
    }
  };

  const addAchievement = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminFetch("/api/admin/achievements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: achTitle,
          issuer: achIssuer,
          achieved_date: achDate,
          category: achCat,
          description: achDesc,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to add achievement. Your form was kept.");
        return;
      }
      setAchTitle("");
      setAchIssuer("");
      setAchDesc("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while adding achievement.");
    }
  };

  return (
    <div className="space-y-6">
      {error && <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-500">{error}</div>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Experience, Education & Achievements
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage work history, internships, academic credentials, and honors.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-border bg-surface p-1">
          {(["experience", "education", "achievements"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setSubTab(t)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize ${
                subTab === t
                  ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white"
                  : "text-muted-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {subTab === "experience" && (
        <div className="space-y-6">
          <form
            onSubmit={addExperience}
            className="glass-card p-5 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input
              required
              placeholder="Role / Title *"
              value={expRole}
              onChange={(e) => setExpRole(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Company / Lab *"
              value={expCompany}
              onChange={(e) => setExpCompany(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              placeholder="Location (e.g. Remote)"
              value={expLocation}
              onChange={(e) => setExpLocation(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <select
              value={expType}
              onChange={(e) =>
                setExpType(e.target.value as Experience["employment_type"])
              }
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="full_time">Full-Time</option>
              <option value="internship">Internship</option>
              <option value="research">Research</option>
              <option value="contract">Contract</option>
              <option value="freelance">Advisory / Freelance</option>
            </select>
            <input
              required
              placeholder="Start Date (YYYY-MM)"
              value={expStart}
              onChange={(e) => setExpStart(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="flex items-center gap-3">
              <input
                disabled={expCurrent}
                placeholder="End Date (YYYY-MM)"
                value={expEnd}
                onChange={(e) => setExpEnd(e.target.value)}
                className="flex-1 rounded-xl border border-border bg-background px-3 py-2 text-sm disabled:opacity-40"
              />
              <label className="inline-flex items-center gap-1.5 text-xs shrink-0">
                <input
                  type="checkbox"
                  checked={expCurrent}
                  onChange={(e) => setExpCurrent(e.target.checked)}
                />
                Current
              </label>
            </div>
            <textarea
              required
              rows={2}
              placeholder="Role summary *"
              value={expSummary}
              onChange={(e) => setExpSummary(e.target.value)}
              className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              placeholder="Impact highlights (one per line)"
              value={expHighlights}
              onChange={(e) => setExpHighlights(e.target.value)}
              className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              placeholder="Technologies (comma separated)"
              value={expTech}
              onChange={(e) => setExpTech(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              Add Experience
            </button>
          </form>

          <div className="space-y-3">
            {experience.map((item) => (
              <div
                key={item.id}
                className="glass-card p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-bold text-sm">
                    {item.role} ·{" "}
                    <span className="text-cyan-500">{item.company}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {item.start_date} — {item.is_current ? "Present" : item.end_date} ·{" "}
                    {item.employment_type}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    setError(null);
                    try {
                      const res = await adminFetch(`/api/admin/experience/${item.id}`, { method: "DELETE" });
                      if (res.ok) await loadAll();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Failed to delete experience.");
                    }
                  }}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "education" && (
        <div className="space-y-6">
          <form
            onSubmit={addEducation}
            className="glass-card p-5 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input
              required
              placeholder="Institution *"
              value={eduInst}
              onChange={(e) => setEduInst(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Degree (e.g. M.S.) *"
              value={eduDegree}
              onChange={(e) => setEduDegree(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Field of Study *"
              value={eduField}
              onChange={(e) => setEduField(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              placeholder="GPA (optional)"
              value={eduGpa}
              onChange={(e) => setEduGpa(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Start (YYYY-MM)"
              value={eduStart}
              onChange={(e) => setEduStart(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              placeholder="End (YYYY-MM)"
              value={eduEnd}
              onChange={(e) => setEduEnd(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              placeholder="Thesis Title (optional)"
              value={eduThesis}
              onChange={(e) => setEduThesis(e.target.value)}
              className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="md:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              Add Education
            </button>
          </form>

          <div className="space-y-3">
            {education.map((edu) => (
              <div
                key={edu.id}
                className="glass-card p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-bold text-sm">
                    {edu.degree} — {edu.field_of_study}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {edu.institution} · {edu.start_date} — {edu.end_date || "Present"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    setError(null);
                    try {
                      const res = await adminFetch(`/api/admin/education/${edu.id}`, { method: "DELETE" });
                      if (res.ok) await loadAll();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Failed to delete education.");
                    }
                  }}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "achievements" && (
        <div className="space-y-6">
          <form
            onSubmit={addAchievement}
            className="glass-card p-5 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input
              required
              placeholder="Achievement Title *"
              value={achTitle}
              onChange={(e) => setAchTitle(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Issuer / Organization *"
              value={achIssuer}
              onChange={(e) => setAchIssuer(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Date (YYYY-MM)"
              value={achDate}
              onChange={(e) => setAchDate(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              placeholder="Category (Award, Competition, Grant)"
              value={achCat}
              onChange={(e) => setAchCat(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={2}
              placeholder="Description *"
              value={achDesc}
              onChange={(e) => setAchDesc(e.target.value)}
              className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="md:col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-sm font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              Add Achievement
            </button>
          </form>

          <div className="space-y-3">
            {achievements.map((a) => (
              <div
                key={a.id}
                className="glass-card p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-bold text-sm">{a.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.issuer} · {a.achieved_date} · {a.category}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    setError(null);
                    try {
                      const res = await adminFetch(`/api/admin/achievements/${a.id}`, { method: "DELETE" });
                      if (res.ok) await loadAll();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : "Failed to delete achievement.");
                    }
                  }}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
