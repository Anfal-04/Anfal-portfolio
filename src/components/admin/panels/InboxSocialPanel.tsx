"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import {
  BellRing,
  Check,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  Mail,
  MailOpen,
  Plus,
  RefreshCcw,
  Reply,
  Search,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import type { ContactMessage, Profile, SocialLink } from "@/types/database";

interface InboxSocialPanelProps {
  refreshSignal?: number;
  onMessagesChanged?: () => void;
  onOpenProfile?: () => void;
}

type StatusFilter = "all" | "unread" | "read" | "replied" | "archived";

export function InboxSocialPanel({
  refreshSignal = 0,
  onMessagesChanged,
  onOpenProfile,
}: InboxSocialPanelProps) {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Message search & filtering
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  // New social link form
  const [platform, setPlatform] = useState("");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [icon, setIcon] = useState("globe");

  // Edit social link state
  const [editingSocialId, setEditingSocialId] = useState<string | null>(null);
  const [editPlatform, setEditPlatform] = useState("");
  const [editLabel, setEditLabel] = useState("");
  const [editUrl, setEditUrl] = useState("");
  const [editIcon, setEditIcon] = useState("globe");
  const [editVisible, setEditVisible] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [mResponse, sResponse, pResponse] = await Promise.all([
        fetch("/api/admin/messages", { cache: "no-store" }),
        fetch("/api/admin/social-links", { cache: "no-store" }),
        fetch("/api/admin/profile", { cache: "no-store" }),
      ]);
      const [mRes, sRes, pRes] = await Promise.all([
        mResponse.json(),
        sResponse.json(),
        pResponse.json(),
      ]);

      const failedResponse = [mResponse, sResponse, pResponse].find(
        (response) => !response.ok
      );
      if (failedResponse) {
        const failedBody =
          failedResponse === mResponse
            ? mRes
            : failedResponse === sResponse
              ? sRes
              : pRes;
        throw new Error(
          failedBody.error || `Unable to load admin data (${failedResponse.status}).`
        );
      }

      setMessages(mRes.messages || []);
      setSocialLinks(sRes.socialLinks || []);
      setProfile(pRes.profile || null);
      setLoadError(null);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Unable to load inbox and social data."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll, refreshSignal]);

  const unreadCount = useMemo(
    () => messages.filter((m) => m.status === "unread").length,
    [messages]
  );

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((m) => {
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (!q) return true;
      const haystack = `${m.sender_name} ${m.sender_email} ${m.subject} ${
        m.company ?? ""
      } ${m.message}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [messages, searchQuery, statusFilter]);

  const updateMsgStatus = async (
    id: string,
    status: ContactMessage["status"]
  ) => {
    await adminFetch(`/api/admin/messages/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    await loadAll();
    onMessagesChanged?.();
  };

  const deleteMsg = async (id: string) => {
    if (!confirm("Delete this contact message permanently?")) return;
    await adminFetch(`/api/admin/messages/${id}`, { method: "DELETE" });
    await loadAll();
    onMessagesChanged?.();
  };

  const addSocial = async (e: FormEvent) => {
    e.preventDefault();
    await adminFetch("/api/admin/social-links", {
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

  const startEditSocial = (link: SocialLink) => {
    setEditingSocialId(link.id);
    setEditPlatform(link.platform);
    setEditLabel(link.label);
    setEditUrl(link.url);
    setEditIcon(link.icon);
    setEditVisible(link.is_visible);
  };

  const saveEditSocial = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingSocialId) return;
    await adminFetch(`/api/admin/social-links/${editingSocialId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        platform: editPlatform.trim(),
        label: editLabel.trim() || editPlatform.trim(),
        url: editUrl.trim(),
        icon: editIcon,
        is_visible: editVisible,
      }),
    });
    setEditingSocialId(null);
    await loadAll();
  };

  const toggleSocialVisibility = async (link: SocialLink) => {
    await adminFetch(`/api/admin/social-links/${link.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_visible: !link.is_visible }),
    });
    await loadAll();
  };

  const deleteSocial = async (id: string) => {
    if (!confirm("Delete this social link?")) return;
    await adminFetch(`/api/admin/social-links/${id}`, { method: "DELETE" });
    if (editingSocialId === id) setEditingSocialId(null);
    await loadAll();
  };

  return (
    <div className="space-y-8">
      {/* Contact Messages Inbox */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="font-display text-2xl font-bold">
                Contact Messages Inbox
              </h2>
              {unreadCount > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/40 bg-cyan-500/15 px-2.5 py-0.5 font-mono text-xs font-bold text-cyan-500">
                  <BellRing className="h-3.5 w-3.5" />
                  {unreadCount} unread
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              Search, filter, read, mark read/unread, reply, or delete visitor
              inquiries.
            </p>
          </div>

          <button
            type="button"
            onClick={loadAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:border-purple-500/50"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>

        {loadError && (
          <div
            role="alert"
            className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-500"
          >
            {loadError}
            <button
              type="button"
              onClick={loadAll}
              className="ml-2 font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        {/* Search & Status Filters */}
        <div className="glass-card p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by sender name, email, or message..."
              aria-label="Search messages"
              className="w-full rounded-xl border border-border bg-background pl-9 pr-3.5 py-2 text-sm outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "unread", "read", "replied", "archived"] as StatusFilter[]).map(
              (st) => {
                const count =
                  st === "all"
                    ? messages.length
                    : messages.filter((m) => m.status === st).length;
                const active = statusFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      active
                        ? "bg-gradient-to-r from-violet-600 to-cyan-500 text-white"
                        : "border border-border bg-background/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {st} ({count})
                  </button>
                );
              }
            )}
          </div>
        </div>

        {loading && messages.length === 0 ? (
          <div className="glass-card p-8 text-center text-sm text-muted-foreground">
            Loading messages...
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="glass-card p-8 text-center text-sm text-muted-foreground">
            <Mail className="h-6 w-6 mx-auto mb-2 opacity-60" />
            {messages.length === 0
              ? "No contact inquiries received yet."
              : "No messages match your current search or filter."}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredMessages.map((m) => (
              <div
                key={m.id}
                className={`glass-card p-5 space-y-3 ${
                  m.status === "unread" ? "border-cyan-500/45" : ""
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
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
                    <p className="text-xs text-muted-foreground mt-1">
                      From <strong>{m.sender_name}</strong> (
                      <a
                        href={`mailto:${m.sender_email}`}
                        className="text-cyan-500 hover:underline"
                      >
                        {m.sender_email}
                      </a>
                      ){m.company ? ` · ${m.company}` : ""} ·{" "}
                      {new Date(m.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateMsgStatus(
                          m.id,
                          m.status === "unread" ? "read" : "unread"
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:border-cyan-500"
                    >
                      {m.status === "unread" ? (
                        <>
                          <MailOpen className="h-3.5 w-3.5 text-cyan-500" />
                          Mark Read
                        </>
                      ) : (
                        <>
                          <Mail className="h-3.5 w-3.5" />
                          Mark Unread
                        </>
                      )}
                    </button>

                    <a
                      href={`mailto:${m.sender_email}?subject=${encodeURIComponent(
                        `Re: ${m.subject}`
                      )}`}
                      onClick={() => {
                        if (m.status === "unread") {
                          updateMsgStatus(m.id, "replied");
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:border-blue-500"
                    >
                      <Reply className="h-3.5 w-3.5" />
                      Reply
                    </a>

                    <select
                      aria-label="Message status"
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
                      aria-label="Delete message"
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

      {/* Social Links & Contact Identity Manager */}
      <div className="space-y-4 border-t border-border pt-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold">
              Social Links, Email & CV Links
            </h3>
            <p className="text-xs text-muted-foreground">
              Manage GitHub, LinkedIn, and other social links displayed across
              Hero, Contact, Footer, and AI Contact tool.
            </p>
          </div>
        </div>

        {profile && (
          <div className="glass-card p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                Portfolio Email:{" "}
                <strong className="text-foreground">{profile.contact_email}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <UserCheck className="h-3.5 w-3.5 text-cyan-500" />
                Active CV:{" "}
                <a
                  href={profile.cv_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-500 hover:underline font-mono"
                >
                  {profile.cv_filename}
                </a>
              </span>
            </div>
            {onOpenProfile && (
              <button
                type="button"
                onClick={onOpenProfile}
                className="rounded-lg border border-border px-3 py-1.5 font-medium hover:border-purple-500"
              >
                Edit Email / CV in Profile →
              </button>
            )}
          </div>
        )}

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
          {socialLinks.map((s) =>
            editingSocialId === s.id ? (
              <form
                key={s.id}
                onSubmit={saveEditSocial}
                className="glass-card p-4 space-y-3 border-purple-500/50"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] uppercase text-cyan-500">
                    Edit Social Link
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditingSocialId(null)}
                    className="rounded p-1 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    value={editPlatform}
                    onChange={(e) => setEditPlatform(e.target.value)}
                    placeholder="Platform"
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-sm"
                  />
                  <input
                    value={editLabel}
                    onChange={(e) => setEditLabel(e.target.value)}
                    placeholder="Label"
                    className="rounded-xl border border-border bg-background px-3 py-1.5 text-sm"
                  />
                </div>
                <input
                  required
                  value={editUrl}
                  onChange={(e) => setEditUrl(e.target.value)}
                  placeholder="https://... or mailto:..."
                  className="w-full rounded-xl border border-border bg-background px-3 py-1.5 text-sm"
                />
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <select
                      value={editIcon}
                      onChange={(e) => setEditIcon(e.target.value)}
                      className="rounded-lg border border-border bg-background px-2 py-1 text-xs"
                    >
                      <option value="github">GitHub</option>
                      <option value="linkedin">LinkedIn</option>
                      <option value="twitter">Twitter</option>
                      <option value="graduation-cap">Scholar</option>
                      <option value="globe">Globe</option>
                    </select>
                    <label className="inline-flex items-center gap-1.5 text-xs">
                      <input
                        type="checkbox"
                        checked={editVisible}
                        onChange={(e) => setEditVisible(e.target.checked)}
                      />
                      Visible
                    </label>
                  </div>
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
                key={s.id}
                className="glass-card p-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-semibold">{s.platform}</p>
                    {!s.is_visible && (
                      <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                        Hidden
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {s.label}
                  </p>
                  <p className="text-[11px] font-mono text-muted-foreground truncate">
                    {s.url}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleSocialVisibility(s)}
                    title={s.is_visible ? "Hide link" : "Show link"}
                    className="rounded-lg p-1.5 text-muted-foreground hover:text-foreground"
                  >
                    {s.is_visible ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => startEditSocial(s)}
                    aria-label={`Edit ${s.platform}`}
                    className="rounded-lg p-1.5 text-muted-foreground hover:text-cyan-400"
                  >
                    <Edit3 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSocial(s.id)}
                    aria-label={`Delete ${s.platform}`}
                    className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
