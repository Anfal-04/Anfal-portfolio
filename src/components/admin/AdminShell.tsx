"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BarChart3,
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
} from "lucide-react";
import type { AdminSessionUser } from "@/lib/auth/session";
import { AnalyticsOverviewPanel } from "./panels/AnalyticsOverviewPanel";
import { ProfilePanel } from "./panels/ProfilePanel";
import { ProjectsPanel } from "./panels/ProjectsPanel";
import { SkillsPanel } from "./panels/SkillsPanel";
import { CareerPanel } from "./panels/CareerPanel";
import { ResearchPanel } from "./panels/ResearchPanel";
import { InboxSocialPanel } from "./panels/InboxSocialPanel";
import { AiSeoPanel } from "./panels/AiSeoPanel";

type AdminTab =
  | "analytics"
  | "profile"
  | "projects"
  | "skills"
  | "career"
  | "research"
  | "inbox"
  | "ai-seo";

const NAV_TABS: Array<{ id: AdminTab; label: string; icon: typeof BarChart3 }> = [
  { id: "analytics", label: "Dashboard Analytics", icon: BarChart3 },
  { id: "profile", label: "Profile, Bio & CV", icon: UserCircle2 },
  { id: "projects", label: "Projects & Media", icon: FolderKanban },
  { id: "skills", label: "Technical Skills", icon: Cpu },
  { id: "career", label: "Experience & Edu", icon: Briefcase },
  { id: "research", label: "Research & Blog", icon: BookOpen },
  { id: "inbox", label: "Messages & Social", icon: Mail },
  { id: "ai-seo", label: "AI Agent, RAG & SEO", icon: Bot },
];

export function AdminShell({ admin }: { admin: AdminSessionUser }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminTab>("analytics");
  const [loggingOut, setLoggingOut] = useState(false);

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
            <Link
              href="/"
              target="_blank"
              title="Open Public Portfolio"
              className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground hover:border-purple-500/50"
            >
              <ExternalLink className="h-4 w-4" />
            </Link>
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
                  className={`flex items-center gap-2.5 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-medium transition ${
                    active
                      ? "bg-gradient-to-r from-violet-600/90 to-cyan-500/90 text-white shadow-glow"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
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

        {activeTab === "analytics" && <AnalyticsOverviewPanel />}
        {activeTab === "profile" && <ProfilePanel />}
        {activeTab === "projects" && <ProjectsPanel />}
        {activeTab === "skills" && <SkillsPanel />}
        {activeTab === "career" && <CareerPanel />}
        {activeTab === "research" && <ResearchPanel />}
        {activeTab === "inbox" && <InboxSocialPanel />}
        {activeTab === "ai-seo" && <AiSeoPanel />}
      </main>
    </div>
  );
}
