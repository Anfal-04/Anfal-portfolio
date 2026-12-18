"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Database,
  DollarSign,
  FolderKanban,
  Mail,
  MessageSquare,
  RefreshCcw,
  Sparkles,
  Users,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalyticsDashboardSummary, ContactMessage } from "@/types/database";

interface AnalyticsOverviewPanelProps {
  refreshSignal?: number;
  onOpenInbox?: () => void;
}

export function AnalyticsOverviewPanel({
  refreshSignal = 0,
  onOpenInbox,
}: AnalyticsOverviewPanelProps) {
  const [data, setData] = useState<AnalyticsDashboardSummary | null>(null);
  const [recentMessages, setRecentMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [analyticsRes, messagesRes] = await Promise.all([
        fetch("/api/admin/analytics", { cache: "no-store" }),
        fetch("/api/admin/messages", { cache: "no-store" }),
      ]);
      if (!analyticsRes.ok) throw new Error("Failed to load analytics");
      setData(await analyticsRes.json());
      if (messagesRes.ok) {
        const msgJson = (await messagesRes.json()) as {
          messages?: ContactMessage[];
        };
        setRecentMessages((msgJson.messages ?? []).slice(0, 5));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error loading analytics");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, refreshSignal]);

  if (loading && !data) {
    return (
      <div className="glass-card p-10 text-center text-sm text-muted-foreground">
        Loading live database analytics...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="glass-card p-6 text-sm text-red-500">
        {error || "Unable to fetch analytics"}
      </div>
    );
  }

  const statCards = [
    {
      label: "Page Views (30d)",
      value: data.totals.pageViews30d.toLocaleString(),
      sub: `${data.totals.uniqueSessions30d} unique visitor sessions`,
      icon: Users,
    },
    {
      label: "Total Projects",
      value: String(data.totals.publishedProjects),
      sub: `${data.totals.totalSkills} tracked skills`,
      icon: FolderKanban,
    },
    {
      label: "Unread Messages",
      value: String(data.totals.unreadMessages),
      sub: `${data.totals.totalMessages} total contact submissions`,
      icon: Mail,
    },
    {
      label: "AI Assistant Chats",
      value: String(data.totals.chatbotConversations),
      sub: `${data.totals.chatbotMessages} total messages`,
      icon: MessageSquare,
    },
    {
      label: "AI Tokens (30d)",
      value: data.totals.chatbotTokens30d.toLocaleString(),
      sub: `${data.totals.knowledgeChunks} RAG chunks active`,
      icon: Bot,
    },
    {
      label: "AI Spend (Today / Mo)",
      value: `$${data.totals.chatbotCostTodayUsd.toFixed(4)}`,
      sub: `$${data.totals.chatbotCostMonthUsd.toFixed(4)} this month`,
      icon: DollarSign,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Provider Health */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold">
            Live Analytics & Telemetry
          </h2>
          <p className="text-xs text-muted-foreground">
            Real-time metrics queried directly from PostgreSQL / SQLite tables
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-purple-500/40 bg-purple-500/10 px-3 py-1 font-mono text-[11px] font-medium text-purple-600 dark:text-purple-300">
            <Database className="h-3.5 w-3.5" />
            DB: {data.provider === "firebase" ? "Firebase Firestore" : data.provider === "supabase" ? "Supabase PostgreSQL" : "Local SQLite"}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium ${
              data.openAiConfigured
                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"
                : "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-300"
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            OpenAI: {data.openAiConfigured ? "Connected" : "Key Not Set (Grounded Mode)"}
          </span>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface px-3 py-1.5 text-xs font-medium hover:border-purple-500/50"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="glass-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{card.label}</span>
                <Icon className="h-4 w-4 text-cyan-500" />
              </div>
              <p className="font-display text-3xl font-bold neural-text-gradient">
                {card.value}
              </p>
              <p className="text-xs text-muted-foreground">{card.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Recent Contact Submissions */}
      <div className="glass-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Mail className="h-4 w-4 text-cyan-500" />
            <h3 className="font-display text-base font-bold">
              Recent Contact Messages
            </h3>
            {data.totals.unreadMessages > 0 && (
              <span className="rounded-full bg-cyan-500/20 px-2 py-0.5 font-mono text-[10px] font-bold text-cyan-500">
                {data.totals.unreadMessages} unread
              </span>
            )}
          </div>
          {onOpenInbox && (
            <button
              type="button"
              onClick={onOpenInbox}
              className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-500 hover:underline"
            >
              Manage All Messages
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {recentMessages.length === 0 ? (
          <p className="text-xs text-muted-foreground py-2">
            No contact form submissions yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {recentMessages.map((msg) => (
              <div
                key={msg.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/60 px-4 py-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold">{msg.sender_name}</span>
                    <span className="text-xs text-muted-foreground">
                      ({msg.sender_email})
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] uppercase ${
                        msg.status === "unread"
                          ? "bg-cyan-500/20 text-cyan-500 font-bold"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {msg.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-1">
                    {msg.message}
                  </p>
                </div>
                <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                  {new Date(msg.created_at).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Recharts Visualizations */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Activity className="h-4 w-4 text-purple-500" />
            14-Day Website Page Views & AI Requests
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.dailyTraffic}>
                <defs>
                  <linearGradient id="viewsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="chatGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => d.slice(5)}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b0f1e",
                    borderColor: "rgba(139,92,246,0.4)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="views"
                  name="Page Views"
                  stroke="#8b5cf6"
                  fill="url(#viewsGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="chatRequests"
                  name="AI Queries"
                  stroke="#06b6d4"
                  fill="url(#chatGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <BarChart3 className="h-4 w-4 text-cyan-500" />
            14-Day Chatbot Token Consumption
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailyTraffic}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                <XAxis
                  dataKey="date"
                  tickFormatter={(d: string) => d.slice(5)}
                  tick={{ fontSize: 11, fill: "#94a3b8" }}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0b0f1e",
                    borderColor: "rgba(6,182,212,0.4)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar
                  dataKey="tokens"
                  name="Tokens"
                  fill="#06b6d4"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Pages & Device Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card p-5 space-y-3">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Top Visited Pages (30d)
          </h3>
          {data.topPages.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">
              No visitor traffic recorded yet. Browse the public site to see live
              events populate here.
            </p>
          ) : (
            <div className="space-y-2">
              {data.topPages.map((p) => (
                <div
                  key={p.path}
                  className="flex items-center justify-between rounded-xl border border-border/70 bg-background/60 px-3.5 py-2 text-xs"
                >
                  <span className="font-mono truncate">{p.path}</span>
                  <span className="font-semibold text-cyan-500">{p.views}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-card p-5 space-y-3">
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-muted-foreground">
            Visitor Devices & Recent AI Events
          </h3>
          {data.deviceBreakdown.length === 0 ? (
            <p className="text-xs text-muted-foreground py-2">
              Device metrics will populate automatically as visitors browse.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 pb-2">
              {data.deviceBreakdown.map((d) => (
                <span
                  key={d.device}
                  className="rounded-lg border border-border bg-muted/60 px-3 py-1 font-mono text-xs capitalize"
                >
                  {d.device}: <strong>{d.count}</strong>
                </span>
              ))}
            </div>
          )}

          {data.recentUsage.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-border/60">
              <p className="text-[11px] font-mono uppercase text-muted-foreground">
                Latest Chatbot Calls
              </p>
              {data.recentUsage.slice(0, 5).map((u) => (
                <div
                  key={u.id}
                  className="flex items-center justify-between text-xs rounded-lg bg-background/60 px-3 py-1.5"
                >
                  <span className="font-mono truncate">
                    {u.model} · {u.status}
                  </span>
                  <span className="font-mono text-muted-foreground">
                    {u.total_tokens} tok · ${u.estimated_cost_usd.toFixed(5)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
