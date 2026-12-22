"use client";

import { useEffect, useState, type FormEvent } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import { Plus, Trash2 } from "lucide-react";
import type { BlogPost, Publication } from "@/types/database";
import { FileUploadField } from "../FileUploadField";

export function ResearchPanel() {
  const [subTab, setSubTab] = useState<"publications" | "blog">("publications");
  const [publications, setPublications] = useState<Publication[]>([]);
  const [blogPosts, setBlogPosts] = useState<BlogPost[]>([]);\n  const [error, setError] = useState<string | null>(null);

  // Publication form
  const [pubTitle, setPubTitle] = useState("");
  const [pubAuthors, setPubAuthors] = useState("");
  const [pubVenue, setPubVenue] = useState("");
  const [pubType, setPubType] = useState<Publication["publication_type"]>("paper");
  const [pubDate, setPubDate] = useState("2025-11");
  const [pubAbstract, setPubAbstract] = useState("");
  const [pubPdfUrl, setPubPdfUrl] = useState("");
  const [pubArxivUrl, setPubArxivUrl] = useState("");
  const [pubTags, setPubTags] = useState("NLP, RAG");

  // Blog form
  const [blogTitle, setBlogTitle] = useState("");
  const [blogExcerpt, setBlogExcerpt] = useState("");
  const [blogContent, setBlogContent] = useState("");
  const [blogTags, setBlogTags] = useState("AI Engineering, PyTorch");
  const [blogReadTime, setBlogReadTime] = useState(5);
  const [blogCover, setBlogCover] = useState("");

  const loadAll = async () => {
    try {
      const responses = await Promise.all([
        fetch("/api/admin/publications", { cache: "no-store" }),
        fetch("/api/admin/blog", { cache: "no-store" }),
      ]);
      const [pData, bData] = await Promise.all(
        responses.map((response) => response.json().catch(() => ({})))
      );
      if (responses.some((response) => !response.ok)) {
        throw new Error("Unable to load publications and blog posts.");
      }
      setPublications(pData.publications || []);
      setBlogPosts(bData.blogPosts || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load research content.");
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const addPublication = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminFetch("/api/admin/publications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: pubTitle,
          authors: pubAuthors.split(",").map((s) => s.trim()).filter(Boolean),
          venue: pubVenue,
          publication_type: pubType,
          published_date: pubDate,
          abstract: pubAbstract,
          pdf_url: pubPdfUrl || null,
          arxiv_url: pubArxivUrl || null,
          tags: pubTags.split(",").map((s) => s.trim()).filter(Boolean),
          status: "published",
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to publish research. Your form was kept.");
        return;
      }
      setPubTitle("");
      setPubAuthors("");
      setPubVenue("");
      setPubAbstract("");
      setPubPdfUrl("");
      setPubArxivUrl("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while publishing research.");
    }
  };

  const addBlog = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await adminFetch("/api/admin/blog", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: blogTitle,
          excerpt: blogExcerpt,
          content: blogContent,
          cover_image_url: blogCover || null,
          tags: blogTags.split(",").map((s) => s.trim()).filter(Boolean),
          reading_time_minutes: blogReadTime,
          status: "published",
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to publish blog post. Your form was kept.");
        return;
      }
      setBlogTitle("");
      setBlogExcerpt("");
      setBlogContent("");
      setBlogCover("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while publishing blog post.");
    }
  };

  return (
    <div className="space-y-6">\n      {error && <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-500">{error}</div>}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Research Publications & Technical Blog
          </h2>
          <p className="text-xs text-muted-foreground">
            Publish research papers, PDF resources, and Markdown engineering
            articles.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-border bg-surface p-1">
          <button
            type="button"
            onClick={() => setSubTab("publications")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              subTab === "publications"
                ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white"
                : "text-muted-foreground"
            }`}
          >
            Publications ({publications.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("blog")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              subTab === "blog"
                ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white"
                : "text-muted-foreground"
            }`}
          >
            Blog Articles ({blogPosts.length})
          </button>
        </div>
      </div>

      {subTab === "publications" ? (
        <div className="space-y-6">
          <form
            onSubmit={addPublication}
            className="glass-card p-5 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input
              required
              placeholder="Paper / Publication Title *"
              value={pubTitle}
              onChange={(e) => setPubTitle(e.target.value)}
              className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Authors (comma separated) *"
              value={pubAuthors}
              onChange={(e) => setPubAuthors(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Venue / Conference / Journal *"
              value={pubVenue}
              onChange={(e) => setPubVenue(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <select
              value={pubType}
              onChange={(e) =>
                setPubType(e.target.value as Publication["publication_type"])
              }
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="paper">Paper</option>
              <option value="preprint">Preprint</option>
              <option value="whitepaper">Whitepaper</option>
              <option value="workshop">Workshop</option>
              <option value="patent">Patent</option>
            </select>
            <input
              required
              placeholder="Published Date (YYYY-MM)"
              value={pubDate}
              onChange={(e) => setPubDate(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={3}
              placeholder="Abstract *"
              value={pubAbstract}
              onChange={(e) => setPubAbstract(e.target.value)}
              className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              placeholder="arXiv / External Link"
              value={pubArxivUrl}
              onChange={(e) => setPubArxivUrl(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              placeholder="Tags (comma separated)"
              value={pubTags}
              onChange={(e) => setPubTags(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <FileUploadField
                  label="Upload Paper PDF"
                  kind="document"
                  accept="application/pdf"
                  onUploaded={(url) => setPubPdfUrl(url)}
                />
                {pubPdfUrl && (
                  <span className="font-mono text-xs text-cyan-500 truncate max-w-xs">
                    {pubPdfUrl}
                  </span>
                )}
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                Publish Paper
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {publications.map((pub) => (
              <div
                key={pub.id}
                className="glass-card p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-bold text-sm">{pub.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {pub.venue} · {pub.published_date} · {pub.authors.join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminFetch(`/api/admin/publications/${pub.id}`, {
                      method: "DELETE",
                    });
                    await loadAll();
                  }}
                  className="rounded-lg p-2 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <form
            onSubmit={addBlog}
            className="glass-card p-5 grid grid-cols-1 md:grid-cols-2 gap-3"
          >
            <input
              required
              placeholder="Article Title *"
              value={blogTitle}
              onChange={(e) => setBlogTitle(e.target.value)}
              className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Short Excerpt *"
              value={blogExcerpt}
              onChange={(e) => setBlogExcerpt(e.target.value)}
              className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <textarea
              required
              rows={7}
              placeholder="Full Article Content (Markdown supported) *"
              value={blogContent}
              onChange={(e) => setBlogContent(e.target.value)}
              className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm font-mono"
            />
            <input
              placeholder="Tags (comma separated)"
              value={blogTags}
              onChange={(e) => setBlogTags(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={1}
              placeholder="Read Time (minutes)"
              value={blogReadTime}
              onChange={(e) => setBlogReadTime(Number(e.target.value))}
              className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
            <div className="md:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <FileUploadField
                label="Upload Cover Image"
                kind="image"
                accept="image/jpeg,image/png,image/webp"
                onUploaded={(url) => setBlogCover(url)}
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2 text-sm font-semibold text-white"
              >
                <Plus className="h-4 w-4" />
                Publish Article
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {blogPosts.map((bp) => (
              <div
                key={bp.id}
                className="glass-card p-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="font-bold text-sm">{bp.title}</p>
                  <p className="text-xs text-muted-foreground">
                    /research/{bp.slug} · {bp.reading_time_minutes} min ·{" "}
                    {bp.view_count} views
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminFetch(`/api/admin/blog/${bp.id}`, {
                      method: "DELETE",
                    });
                    await loadAll();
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
