"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Mail, Plus, Trash2 } from "lucide-react";
import type { ContactMessage, SocialLink } from "@/types/database";

export function InboxSocialPanel() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);

  // New social link form
  const [platform, setPlatform] = useState("");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [icon, setIcon] = useState("globe");

  const loadAll = async () => {
    const [mRes, sRes] = await Promise.all([
      fetch("/api/admin/messages", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/social-links", { cache: "no-store" }).then((r) => r.json()),
    ]);
    setMessages(mRes.messages || []);
    setSocialLinks(sRes.socialLinks || []);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateMsgStatus = async (
    id: string,
    status: ContactMessage["status"]
  ) => {
    await fetch(`/api/admin/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadAll();
  };

  const deleteMsg = async (id: string) => {
    await fetch(`/api/admin/messages/${id}`, { method: "DELETE" });
    await loadAll();
  };

  const addSocial = async (e: FormEvent) => {
    e.preventDefault();
    await fetch("/api/admin/social-links", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platform,
        label: label || platform,
        url,
        icon,
        is_visible: true,
        sort_order: socialLinks.length + 1,
      }),
    });
    setPlatform("");
    setLabel("");
    setUrl("");
    await loadAll();
  };

  return (
    <div className="space-y-8">
      {/* Contact Messages Inbox */}
      <div className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Contact Messages Inbox
          </h2>
          <p className="text-xs text-muted-foreground">
            Review inquiries submitted through the portfolio contact form.
          </p>
        </div>

        {messages.length === 0 ? (
          <div className="glass-card p-8 text-center text-sm text-muted-foreground">
            <Mail className="h-6 w-6 mx-auto mb-2 opacity-60" />
            No contact inquiries received yet.
          </div>
        ) : (
          <div className="space-y-3">
            {messages.map((m) => (
              <div key={m.id} className="glass-card p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm">{m.subject}</span>
                      <span className="rounded-full border border-purple-500/40 bg-purple-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-purple-600 dark:text-purple-300">
                        {m.inquiry_type}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                          m.status === "unread"
                            ? "bg-cyan-500/20 text-cyan-500 font-bold"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {m.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      From <strong>{m.sender_name}</strong> ({m.sender_email})
                      {m.company ? ` · ${m.company}` : ""} ·{" "}
                      {new Date(m.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={m.status}
                      onChange={(e) =>
                        updateMsgStatus(
                          m.id,
                          e.target.value as ContactMessage["status"]
                        )
                      }
                      className="rounded-lg border border-border bg-background px-2.5 py-1 text-xs"
                    >
                      <option value="unread">Unread</option>
                      <option value="read">Read</option>
                      <option value="replied">Replied</option>
                      <option value="archived">Archived</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => deleteMsg(m.id)}
                      className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-foreground/90 whitespace-pre-line rounded-xl bg-background/60 p-3.5 border border-border/60">
                  {m.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Social Links Manager */}
      <div className="space-y-4 border-t border-border pt-6">
        <div>
          <h3 className="font-display text-xl font-bold">Social Links</h3>
          <p className="text-xs text-muted-foreground">
            Displayed across Hero, Contact, Footer, and AI Contact tool.
          </p>
        </div>

        <form
          onSubmit={addSocial}
          className="glass-card p-4 grid grid-cols-1 sm:grid-cols-5 gap-3"
        >
          <input
            required
            placeholder="Platform (GitHub)"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            placeholder="Display Label"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            required
            type="url"
            placeholder="https://..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            className="sm:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
          <div className="flex gap-2">
            <select
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className="rounded-xl border border-border bg-background px-2 py-2 text-xs"
            >
              <option value="github">GitHub</option>
              <option value="linkedin">LinkedIn</option>
              <option value="twitter">Twitter</option>
              <option value="graduation-cap">Scholar</option>
              <option value="globe">Globe</option>
            </select>
            <button
              type="submit"
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-3 py-2 text-xs font-semibold text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          </div>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {socialLinks.map((s) => (
            <div
              key={s.id}
              className="glass-card p-3.5 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold">{s.platform}</p>
                <p className="text-xs font-mono text-muted-foreground truncate">
                  {s.url}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await fetch(`/api/admin/social-links/${s.id}`, {
                    method: "DELETE",
                  });
                  await loadAll();
                }}
                className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
