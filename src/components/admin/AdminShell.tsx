"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  BrainCircuit,
  Briefcase,
  Cpu,
  ExternalLink,
  FolderKanban,
  LogOut,
  Mail,
  UserCircle2,
  X,
} from "lucide-react";
import type { AdminSessionUser } from "@/lib/auth/session";
import type { ContactMessage } from "@/types/database";
import { AnalyticsOverviewPanel } from "./panels/AnalyticsOverviewPanel";
import { ProfilePanel } from "./panels/ProfilePanel";
import { ProjectsPanel } from "./panels/ProjectsPanel";
import { SkillsPanel } from "./panels/SkillsPanel";
import { CertificatesPanel } from "./panels/CertificatesPanel";
import { CareerPanel } from "./panels/CareerPanel";
import { ResearchPanel } from "./panels/ResearchPanel";
import { InboxSocialPanel } from "./panels/InboxSocialPanel";
import { AiSeoPanel } from "./panels/AiSeoPanel";

export type AdminTab =
  | "analytics"
  | "profile"
  | "projects"
  | "skills"
  | "certificates"
  | "career"
  | "research"
  | "inbox"
  | "ai-seo";

const NAV_TABS: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
  { id: "analytics", label: "Dashboard Analytics", icon: BarChart3 },
  { id: "profile", label: "Profile, Bio & CV", icon: UserCircle2 },
  { id: "projects", label: "Projects & Media", icon: FolderKanban },
  { id: "skills", label: "Technical Skills", icon: Cpu },
  { id: "certificates", label: "Certificates", icon: Award },
  { id: "career", label: "Experience & Edu", icon: Briefcase },
  { id: "research", label: "Research & Blog", icon: BookOpen },
  { id: "inbox", label: "Messages & Social", icon: Mail },
  { id: "ai-seo", label: "AI Agent, RAG & SEO", icon: Bot },
];

export function AdminShell({ admin }: { admin: AdminSessionUser }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("analytics");
  const [loggingOut, setLoggingOut] = useState(false);

  // Live notification state backed by real database polling
  const [unreadCount, setUnreadCount] = useState(0);
  const [refreshSignal, setRefreshSignal] = useState(0);
  const [liveBanner, setLiveBanner] = useState<ContactMessage | null>(null);
  const initializedRef = useRef(false);
  const knownMessageIdsRef = useRef<Set<string>>(new Set());

  const pollMessages = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/messages", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        messages?: ContactMessage[];
        unreadCount?: number;
      };
      const msgs = data.messages ?? [];
      const nextUnread =
        typeof data.unreadCount === "number"
          ? data.unreadCount
          : msgs.filter((m) => m.status === "unread").length;

      setUnreadCount(nextUnread);

      if (!initializedRef.current) {
        knownMessageIdsRef.current = new Set(msgs.map((m) => m.id));
        initializedRef.current = true;
      } else {
        const brandNew = msgs.find(
          (m) => m.status === "unread" && !knownMessageIdsRef.current.has(m.id)
        );
        if (brandNew) {
          setLiveBanner(brandNew);
          setRefreshSignal((s) => s + 1);
        }
        knownMessageIdsRef.current = new Set(msgs.map((m) => m.id));
      }
    } catch {
      // Ignore transient network errors during background polling
    }
  }, []);

  useEffect(() => {
    pollMessages();

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        pollMessages();
      }
    }, 10000);

    const onFocusOrVisible = () => {
      if (document.visibilityState === "visible") {
        pollMessages();
      }
    };

    window.addEventListener("focus", onFocusOrVisible);
    document.addEventListener("visibilitychange", onFocusOrVisible);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocusOrVisible);
      document.removeEventListener("visibilitychange", onFocusOrVisible);
    };
  }, [pollMessages]);

  const handleLogout = async () => {
    setLoggingOut(true);
    await fetch("/api/admin/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-68 lg:min-h-screen shrink-0 border-b lg:border-b-0 lg:border-r border-border bg-surface/80 backdrop-blur-xl p-4 sm:p-5 flex flex-col justify-between gap-6">
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 to-cyan-500 text-white shadow-glow">
                <BrainCircuit className="h-5 w-5" />
              </span>
              <div>
                <p className="font-display text-sm font-bold leading-tight">
                  Portfolio CMS
                </p>
                <p className="font-mono text-[10px] uppercase tracking-wider text-cyan-500">
                  {admin.role}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab("inbox")}
                  title={`${unreadCount} unread message(s)`}
                  className="relative rounded-lg border border-cyan-500/40 bg-cyan-500/10 p-1.5 text-cyan-500 hover:bg-cyan-500/20"
                >
                  <Bell className="h-4 w-4" />
                  <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                </button>
              )}
              <Link
                href="/"
                target="_blank"
                title="Open Public Portfolio"
                className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground hover:border-purple-500/50"
              >
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0">
            {NAV_TABS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-2 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium transition ${
                    active
                      ? "bg-gradient-to-r from-violet-600/90 to-cyan-500/90 text-white shadow-glow"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.id === "inbox" && unreadCount > 0 && (
                    <span
                      className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-bold ${
                        active
                          ? "bg-white text-blue-700"
                          : "bg-cyan-500/20 text-cyan-500 border border-cyan-500/40"
                      }`}
                    >
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="hidden lg:flex flex-col gap-3 border-t border-border pt-4">
          <div className="text-xs">
            <p className="font-semibold truncate">{admin.full_name}</p>
            <p className="text-muted-foreground truncate">{admin.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-xs font-medium text-muted-foreground transition hover:border-red-500/50 hover:text-red-500"
          >
            <LogOut className="h-3.5 w-3.5" />
            {loggingOut ? "Signing out..." : "Sign Out"}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
        <div className="flex lg:hidden items-center justify-between border-b border-border pb-3">
          <span className="text-xs text-muted-foreground truncate">
            Signed in as <strong>{admin.email}</strong>
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs"
          >
            <LogOut className="h-3.5 w-3.5" />
            Logout
          </button>
        </div>

        {/* Real-time New Contact Message Toast Banner */}
        {liveBanner && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-500/50 bg-cyan-500/10 px-4 py-3 text-xs sm:text-sm shadow-glow"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-400">
                <Bell className="h-4 w-4 animate-bounce" />
              </span>
              <div>
                <p className="font-semibold text-foreground">
                  New contact message from {liveBanner.sender_name}
                </p>
                <p className="text-xs text-muted-foreground line-clamp-1">
                  {liveBanner.sender_email} · {liveBanner.message}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActiveTab("inbox");
                  setLiveBanner(null);
                }}
                className="rounded-lg bg-gradient-to-r from-violet-600 to-cyan-500 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Open Inbox
              </button>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setLiveBanner(null)}
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === "analytics" && (
          <AnalyticsOverviewPanel
            refreshSignal={refreshSignal}
            onOpenInbox={() => setActiveTab("inbox")}
          />
        )}
        {activeTab === "profile" && <ProfilePanel />}
        {activeTab === "projects" && <ProjectsPanel />}
        {activeTab === "skills" && <SkillsPanel />}
        {activeTab === "certificates" && <CertificatesPanel />}
        {activeTab === "career" && <CareerPanel />}
        {activeTab === "research" && <ResearchPanel />}
        {activeTab === "inbox" && (
          <InboxSocialPanel
            refreshSignal={refreshSignal}
            onMessagesChanged={pollMessages}
            onOpenProfile={() => setActiveTab("profile")}
          />
        )}
        {activeTab === "ai-seo" && <AiSeoPanel />}
      </main>
    </div>
  );
}
