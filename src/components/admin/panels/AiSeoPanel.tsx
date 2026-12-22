"use client";

import { useEffect, useState, type FormEvent } from "react";
import { adminFetch } from "@/lib/admin-fetch";
import {
  CheckCircle2,
  Database,
  Loader2,
  Plus,
  RefreshCcw,
  Save,
  Trash2,
} from "lucide-react";
import type {
  ChatbotConversation,
  ChatbotMessage,
  ChatbotUsage,
  KnowledgeDocument,
  SiteSettings,
} from "@/types/database";

interface ConversationWithMessages extends ChatbotConversation {
  messages: ChatbotMessage[];
}

export function AiSeoPanel() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [envStatus, setEnvStatus] = useState<{
    openAiConfigured: boolean;
    supabaseConfigured: boolean;
    smtpConfigured: boolean;
  } | null>(null);
  const [docs, setDocs] = useState<KnowledgeDocument[]>([]);
  const [conversations, setConversations] = useState<ConversationWithMessages[]>([]);
  const [usage, setUsage] = useState<ChatbotUsage[]>([]);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Custom knowledge document form
  const [docTitle, setDocTitle] = useState("");
  const [docContent, setDocContent] = useState("");

  const loadAll = async () => {
    try {
      const responses = await Promise.all([
        fetch("/api/admin/settings", { cache: "no-store" }),
        fetch("/api/admin/knowledge", { cache: "no-store" }),
        fetch("/api/admin/chatbot-logs", { cache: "no-store" }),
      ]);
      const [setData, kbData, logData] = await Promise.all(
        responses.map((response) => response.json().catch(() => ({})))
      );
      if (responses.some((response) => !response.ok)) {
        throw new Error("Unable to load all AI/SEO dashboard data.");
      }
      setSettings(setData.settings || null);
      setEnvStatus(setData.envStatus || null);
      setDocs(kbData.documents || []);
      setConversations(logData.conversations || []);
      setUsage(logData.usage || []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load AI/SEO dashboard data.");
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const saveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await adminFetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to save settings.");
        return;
      }
      setFeedback("SEO, AI Model & Budget Guardrail settings saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while saving settings.");
    } finally {
      setSaving(false);
    }
  };

  const syncKnowledgeBase = async () => {
    setSyncing(true);
    setFeedback(null);
    setError(null);
    try {
      const res = await adminFetch("/api/admin/knowledge/sync", { method: "POST" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Knowledge-base sync failed.");
        return;
      }
      setFeedback(`Synced ${data.indexedCount} knowledge chunks (${
        data.embeddedWithOpenAI ? "OpenAI vector embeddings" : "lexical + hybrid index"
      }).`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while syncing knowledge base.");
    } finally {
      setSyncing(false);
    }
  };

  const addCustomDoc = async (e: FormEvent) => {
    e.preventDefault();
    if (!docTitle.trim() || !docContent.trim()) return;
    setError(null);
    try {
      const res = await adminFetch("/api/admin/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: docTitle.trim(),
          source_type: "custom",
          content: docContent.trim(),
          is_active: true,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to add knowledge document. Your form was kept.");
        return;
      }
      setDocTitle("");
      setDocContent("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error while adding knowledge document.");
    }
  };

  if (!settings) {
    return (
      <div className="glass-card p-8 text-sm text-muted-foreground">
        Loading AI & SEO configuration...
      </div>
    );
  }

  return (
    <div className="space-y-8">\n      {error && <div role="alert" className="rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-500">{error}</div>}
      {/* Settings Form */}
      <form onSubmit={saveSettings} className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold">
              AI Assistant, RAG Knowledge Base & SEO
            </h2>
            <p className="text-xs text-muted-foreground">
              Configure OpenAI model parameters, budget circuit breakers, system
              guardrails, and SEO metadata.
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-5 py-2.5 text-sm font-semibold text-white shadow-glow"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save Settings
          </button>
        </div>

        {feedback && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-500">
            <CheckCircle2 className="h-4 w-4" />
            {feedback}
          </div>
        )}

        {/* Server-Side Secret Status */}
        {envStatus && (
          <div className="glass-card p-4 flex flex-wrap items-center gap-3 text-xs font-mono">
            <span className="text-muted-foreground">SERVER ENV STATUS:</span>
            <span
              className={
                envStatus.openAiConfigured ? "text-emerald-500" : "text-amber-500"
              }
            >
              OPENAI_API_KEY:{" "}
              {envStatus.openAiConfigured ? "SET (server-only)" : "MISSING"}
            </span>
            <span
              className={
                envStatus.supabaseConfigured ? "text-emerald-500" : "text-cyan-500"
              }
            >
              SUPABASE:{" "}
              {envStatus.supabaseConfigured ? "CONNECTED" : "LOCAL SQLITE MODE"}
            </span>
            <span
              className={
                envStatus.smtpConfigured ? "text-emerald-500" : "text-muted-foreground"
              }
            >
              SMTP: {envStatus.smtpConfigured ? "CONFIGURED" : "DB INBOX ONLY"}
            </span>
          </div>
        )}

        {/* AI Controls & Budget Protection */}
        <div className="glass-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <h3 className="md:col-span-2 font-display text-base font-bold">
            Chatbot Behavior, Model & Budget Limits
          </h3>

          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">
              Assistant Display Name
            </label>
            <input
              value={settings.chatbot_name}
              onChange={(e) =>
                setSettings({ ...settings, chatbot_name: e.target.value })
              }
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs text-muted-foreground">
              OpenAI Model
            </label>
            <select
              value={settings.ai_model}
              onChange={(e) =>
                setSettings({ ...settings, ai_model: e.target.value })
              }
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="gpt-4o-mini">gpt-4o-mini (Fast & Economical)</option>
              <option value="gpt-4o">gpt-4o (Flagship Reasoning)</option>
              <option value="gpt-4.1-mini">gpt-4.1-mini</option>
              <option value="gpt-4.1">gpt-4.1</option>
            </select>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:col-span-2">
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Temperature</label>
              <input
                type="number"
                step="0.05"
                min={0}
                max={1.5}
                value={settings.ai_temperature}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    ai_temperature: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">Max Tokens</label>
              <input
                type="number"
                min={128}
                max={4096}
                value={settings.ai_max_tokens}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    ai_max_tokens: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">
                Daily Cap (USD)
              </label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={settings.ai_daily_budget_usd}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    ai_daily_budget_usd: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-muted-foreground">
                Monthly Cap (USD)
              </label>
              <input
                type="number"
                step="1"
                min={0}
                value={settings.ai_monthly_budget_usd}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    ai_monthly_budget_usd: Number(e.target.value),
                  })
                }
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="text-xs text-muted-foreground">
              Welcome Message
            </label>
            <textarea
              rows={2}
              value={settings.chatbot_welcome_message}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  chatbot_welcome_message: e.target.value,
                })
              }
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
            />
          </div>

          <div className="md:col-span-2 space-y-1">
            <label className="text-xs text-muted-foreground">
              Grounding & Anti-Hallucination System Prompt
            </label>
            <textarea
              rows={4}
              value={settings.chatbot_system_prompt}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  chatbot_system_prompt: e.target.value,
                })
              }
              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-mono"
            />
          </div>

          <div className="md:col-span-2 flex flex-wrap gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={settings.chatbot_enabled}
                onChange={(e) =>
                  setSettings({ ...settings, chatbot_enabled: e.target.checked })
                }
              />
              Enable Public AI Assistant Widget
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={settings.analytics_enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    analytics_enabled: e.target.checked,
                  })
                }
              />
              Enable Visitor Analytics
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={settings.custom_cursor_enabled}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    custom_cursor_enabled: e.target.checked,
                  })
                }
              />
              Enable Custom Neural Cursor
            </label>
          </div>
        </div>

        {/* SEO Metadata */}
        <div className="glass-card p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
          <h3 className="md:col-span-2 font-display text-base font-bold">
            SEO & Open Graph Metadata
          </h3>
          <input
            value={settings.site_title}
            onChange={(e) =>
              setSettings({ ...settings, site_title: e.target.value })
            }
            placeholder="Site Title"
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            value={settings.canonical_url}
            onChange={(e) =>
              setSettings({ ...settings, canonical_url: e.target.value })
            }
            placeholder="Canonical URL"
            className="rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={settings.site_description}
            onChange={(e) =>
              setSettings({ ...settings, site_description: e.target.value })
            }
            placeholder="Meta Description"
            className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            value={settings.seo_keywords.join(", ")}
            onChange={(e) =>
              setSettings({
                ...settings,
                seo_keywords: e.target.value
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder="SEO Keywords (comma separated)"
            className="md:col-span-2 rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
      </form>

      {/* RAG Knowledge Base Section */}
      <div className="space-y-4 border-t border-border pt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-bold">
              RAG Knowledge Base ({docs.length} Chunks)
            </h3>
            <p className="text-xs text-muted-foreground">
              Re-sync automatically indexes Profile, Projects, Skills,
              Experience, Education, Publications, and Blog Posts into pgvector.
            </p>
          </div>
          <button
            type="button"
            onClick={syncKnowledgeBase}
            disabled={syncing}
            className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/50 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-600 dark:text-cyan-300"
          >
            {syncing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCcw className="h-3.5 w-3.5" />
            )}
            Sync & Re-Embed Portfolio DB
          </button>
        </div>

        <form onSubmit={addCustomDoc} className="glass-card p-4 space-y-3">
          <p className="text-xs font-semibold">
            Add Custom Knowledge Document (FAQ, CV Extract, Research Notes)
          </p>
          <input
            required
            placeholder="Document Title *"
            value={docTitle}
            onChange={(e) => setDocTitle(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
          <textarea
            required
            rows={4}
            placeholder="Paste factual text or Markdown the AI assistant can cite..."
            value={docContent}
            onChange={(e) => setDocContent(e.target.value)}
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white"
          >
            <Plus className="h-3.5 w-3.5" />
            Index Custom Document
          </button>
        </form>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-1">
          {docs.map((doc) => (
            <div
              key={doc.id}
              className="glass-card p-3.5 flex items-start justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-purple-500/15 px-2 py-0.5 font-mono text-[10px] uppercase text-purple-500">
                    {doc.source_type}
                  </span>
                  <span className="font-mono text-[10px] text-muted-foreground">
                    {doc.embedding ? "Vectorized" : "Lexical Ready"}
                  </span>
                </div>
                <p className="text-xs font-semibold truncate">{doc.title}</p>
                <p className="text-xs text-muted-foreground line-clamp-2">
                  {doc.content}
                </p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await adminFetch(`/api/admin/knowledge/${doc.id}`, {
                    method: "DELETE",
                  });
                  await loadAll();
                }}
                className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10 shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Chatbot Usage & Transcripts */}
      <div className="space-y-4 border-t border-border pt-6">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-cyan-500" />
          <h3 className="font-display text-xl font-bold">
            Recent Chatbot Conversations & API Usage ({usage.length} calls)
          </h3>
        </div>

        {conversations.length === 0 ? (
          <div className="glass-card p-6 text-xs text-muted-foreground">
            No visitor chatbot conversations logged yet.
          </div>
        ) : (
          <div className="space-y-3">
            {conversations.slice(0, 8).map((conv) => (
              <div key={conv.id} className="glass-card p-4 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{conv.title}</span>
                  <span className="font-mono text-muted-foreground">
                    {conv.message_count} msgs · {conv.total_tokens} tokens
                  </span>
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto">
                  {conv.messages.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-lg bg-background/60 px-3 py-1.5 text-xs"
                    >
                      <span className="font-mono font-bold uppercase text-cyan-500 mr-2">
                        {m.role}:
                      </span>
                      <span className="text-muted-foreground">
                        {m.content.slice(0, 260)}
                        {m.content.length > 260 ? "..." : ""}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
