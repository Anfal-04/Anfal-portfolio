import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { PortfolioRepository } from "./repository";
import {
  hashPasswordScrypt,
  verifyPasswordScrypt,
} from "@/lib/auth/password";

export { hashPasswordScrypt, verifyPasswordScrypt };

// Stable admin id derived from the email, so every serverless instance
// issues and recognises the same id (random ids broke sessions on Vercel).
export function stableAdminId(email: string): string {
  const h = crypto
    .createHash("sha256")
    .update(`admin:${email.trim().toLowerCase()}`)
    .digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}


interface SqliteStatementLike {
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
  run(...params: unknown[]): unknown;
}

interface SqliteDatabaseLike {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatementLike;
  close?: () => void;
}

function loadDatabaseSyncCtor(): new (dbPath: string) => SqliteDatabaseLike {
  const proc = process as unknown as {
    getBuiltinModule?: (id: string) => unknown;
  };
  const mod = proc.getBuiltinModule?.("node:sqlite") as
    | { DatabaseSync?: new (dbPath: string) => SqliteDatabaseLike }
    | undefined;
  if (!mod?.DatabaseSync) {
    throw new Error("node:sqlite DatabaseSync is unavailable in this Node runtime.");
  }
  return mod.DatabaseSync;
}
import {
  SEED_ACHIEVEMENTS,
  SEED_BLOG_POSTS,
  SEED_CATEGORIES,
  SEED_EDUCATION,
  SEED_EXPERIENCE,
  SEED_PROFILE,
  SEED_PROJECTS,
  SEED_PUBLICATIONS,
  SEED_SETTINGS,
  SEED_SKILLS,
  SEED_SOCIAL_LINKS,
} from "./seed-data";
import type {
  Achievement,
  AdminUser,
  AnalyticsDashboardSummary,
  BlogPost,
  ChatbotConversation,
  ChatbotMessage,
  ChatbotUsage,
  ContactMessage,
  Education,
  Experience,
  KnowledgeDocument,
  PortfolioSnapshot,
  Profile,
  Project,
  ProjectCategory,
  Publication,
  SiteAnalyticsEvent,
  SiteSettings,
  Skill,
  SocialLink,
} from "@/types/database";
import type { RagRetrievalHit } from "@/types/ai";

function parseJson<T>(val: unknown, fallback: T): T {
  if (typeof val !== "string") return (val as T) ?? fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

function lexicalOverlapScore(query: string, docText: string): number {
  const tokenize = (str: string) =>
    str
      .toLowerCase()
      .replace(/[^a-z0-9\s+#.-]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 1);
  const qTokens = Array.from(new Set(tokenize(query)));
  if (!qTokens.length) return 0;
  const docLower = docText.toLowerCase();
  let hits = 0;
  for (const tok of qTokens) {
    if (docLower.includes(tok)) hits += 1;
  }
  return hits / qTokens.length;
}

const SCHEMA_SQL = `
PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  auth_user_id TEXT UNIQUE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'editor')),
  password_hash TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS profile (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  headline TEXT NOT NULL,
  tagline TEXT NOT NULL,
  short_bio TEXT NOT NULL,
  full_bio TEXT NOT NULL,
  career_objectives TEXT NOT NULL DEFAULT '',
  professional_journey TEXT NOT NULL DEFAULT '',
  avatar_url TEXT NOT NULL,
  cv_url TEXT NOT NULL,
  cv_filename TEXT NOT NULL,
  location TEXT NOT NULL,
  contact_email TEXT NOT NULL,
  phone TEXT,
  availability_status TEXT NOT NULL DEFAULT 'available',
  availability_text TEXT NOT NULL,
  years_experience INTEGER NOT NULL DEFAULT 0,
  projects_completed INTEGER NOT NULL DEFAULT 0,
  papers_published INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS project_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT,
  accent_color TEXT NOT NULL DEFAULT '#8b5cf6',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  category_id TEXT REFERENCES project_categories(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  summary TEXT NOT NULL,
  description TEXT NOT NULL,
  architecture_notes TEXT,
  tech_stack TEXT NOT NULL DEFAULT '[]',
  metrics TEXT NOT NULL DEFAULT '[]',
  thumbnail_url TEXT,
  screenshots TEXT NOT NULL DEFAULT '[]',
  video_url TEXT,
  github_url TEXT,
  demo_url TEXT,
  paper_url TEXT,
  featured INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'draft', 'archived')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS skills (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  proficiency INTEGER NOT NULL CHECK (proficiency BETWEEN 0 AND 100),
  years_experience REAL NOT NULL DEFAULT 1.0,
  description TEXT,
  icon TEXT,
  is_featured INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS experience (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  company TEXT NOT NULL,
  company_url TEXT,
  location TEXT NOT NULL,
  employment_type TEXT NOT NULL DEFAULT 'full_time',
  start_date TEXT NOT NULL,
  end_date TEXT,
  is_current INTEGER NOT NULL DEFAULT 0,
  summary TEXT NOT NULL,
  highlights TEXT NOT NULL DEFAULT '[]',
  technologies TEXT NOT NULL DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS education (
  id TEXT PRIMARY KEY,
  institution TEXT NOT NULL,
  degree TEXT NOT NULL,
  field_of_study TEXT NOT NULL,
  location TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  gpa TEXT,
  thesis_title TEXT,
  coursework TEXT NOT NULL DEFAULT '[]',
  honors TEXT NOT NULL DEFAULT '[]',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS achievements (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  issuer TEXT NOT NULL,
  achieved_date TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  credential_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS publications (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  authors TEXT NOT NULL DEFAULT '[]',
  venue TEXT NOT NULL,
  publication_type TEXT NOT NULL DEFAULT 'paper',
  published_date TEXT NOT NULL,
  abstract TEXT NOT NULL,
  doi TEXT,
  arxiv_url TEXT,
  pdf_url TEXT,
  code_url TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  featured INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS blog_posts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  excerpt TEXT NOT NULL,
  content TEXT NOT NULL,
  cover_image_url TEXT,
  tags TEXT NOT NULL DEFAULT '[]',
  reading_time_minutes INTEGER NOT NULL DEFAULT 5,
  featured INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'published',
  published_at TEXT,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS social_links (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'globe',
  is_visible INTEGER NOT NULL DEFAULT 1,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  company TEXT,
  inquiry_type TEXT NOT NULL DEFAULT 'general',
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread',
  admin_notes TEXT,
  ip_hash TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chatbot_conversations (
  id TEXT PRIMARY KEY,
  session_token TEXT NOT NULL UNIQUE,
  visitor_ip_hash TEXT,
  title TEXT NOT NULL,
  message_count INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  last_message_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chatbot_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL REFERENCES chatbot_conversations(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant', 'system', 'tool')),
  content TEXT NOT NULL,
  tools_used TEXT NOT NULL DEFAULT '[]',
  sources TEXT NOT NULL DEFAULT '[]',
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS knowledge_documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  source_type TEXT NOT NULL,
  source_ref_id TEXT,
  content TEXT NOT NULL,
  chunk_index INTEGER NOT NULL DEFAULT 0,
  embedding TEXT,
  metadata TEXT NOT NULL DEFAULT '{}',
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS chatbot_usage (
  id TEXT PRIMARY KEY,
  conversation_id TEXT REFERENCES chatbot_conversations(id) ON DELETE SET NULL,
  model TEXT NOT NULL,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  estimated_cost_usd REAL NOT NULL DEFAULT 0,
  tools_invoked TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'success',
  error_message TEXT,
  visitor_ip_hash TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS site_settings (
  id TEXT PRIMARY KEY,
  site_title TEXT NOT NULL,
  site_description TEXT NOT NULL,
  seo_keywords TEXT NOT NULL DEFAULT '[]',
  og_image_url TEXT,
  canonical_url TEXT NOT NULL,
  twitter_handle TEXT,
  chatbot_enabled INTEGER NOT NULL DEFAULT 1,
  chatbot_name TEXT NOT NULL,
  chatbot_welcome_message TEXT NOT NULL,
  chatbot_system_prompt TEXT NOT NULL,
  chatbot_suggested_questions TEXT NOT NULL DEFAULT '[]',
  ai_model TEXT NOT NULL,
  ai_temperature REAL NOT NULL DEFAULT 0.2,
  ai_max_tokens INTEGER NOT NULL DEFAULT 900,
  ai_daily_budget_usd REAL NOT NULL DEFAULT 5.0,
  ai_monthly_budget_usd REAL NOT NULL DEFAULT 50.0,
  ai_rate_limit_per_min INTEGER NOT NULL DEFAULT 15,
  analytics_enabled INTEGER NOT NULL DEFAULT 1,
  custom_cursor_enabled INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS site_analytics (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  referrer TEXT,
  device_type TEXT NOT NULL DEFAULT 'desktop',
  session_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_projects_slug ON projects(slug);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status, featured, sort_order);
CREATE INDEX IF NOT EXISTS idx_skills_cat ON skills(category, sort_order);
CREATE INDEX IF NOT EXISTS idx_chat_msg_conv ON chatbot_messages(conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_chat_usage_created ON chatbot_usage(created_at);
CREATE INDEX IF NOT EXISTS idx_analytics_created ON site_analytics(created_at);
`;

type SqlRow = Record<string, unknown>;

export class LocalSqliteRepository implements PortfolioRepository {
  public readonly provider = "local" as const;
  private db: SqliteDatabaseLike;

  constructor(dbPath?: string) {
    const DatabaseSyncCtor = loadDatabaseSyncCtor();
    const defaultPath = process.env.VERCEL
      ? path.join(os.tmpdir(), "portfolio.db")
      : path.join(process.cwd(), "data", "portfolio.db");
    const resolvedPath = dbPath || defaultPath;
    if (resolvedPath !== ":memory:") {
      fs.mkdirSync(path.dirname(resolvedPath), { recursive: true });
    }
    this.db = new DatabaseSyncCtor(resolvedPath);
    this.db.exec(SCHEMA_SQL);
    this.seedIfEmpty();
  }

  private seedIfEmpty(): void {
    const now = new Date().toISOString();

    // Ensure initial admin account exists for local mode
    const adminCount = (
      this.db.prepare("SELECT COUNT(*) as c FROM admin_users").get() as {
        c: number;
      }
    ).c;

    // No default password: the admin is created only when one is configured.
    const initialPassword = process.env.INITIAL_ADMIN_PASSWORD;
    if (adminCount === 0 && initialPassword) {
      const email = (
        process.env.INITIAL_ADMIN_EMAIL || "admin@neuralfolio.dev"
      ).toLowerCase();
      this.db
        .prepare(
          `INSERT INTO admin_users (id, auth_user_id, email, full_name, role, password_hash, is_active, created_at, updated_at)
           VALUES (?, NULL, ?, ?, 'super_admin', ?, 1, ?, ?)`
        )
        .run(
          stableAdminId(email),
          email,
          "Portfolio Administrator",
          hashPasswordScrypt(initialPassword),
          now,
          now
        );
    }

    const profileCount = (
      this.db.prepare("SELECT COUNT(*) as c FROM profile").get() as { c: number }
    ).c;

    if (profileCount > 0) return;

    // Seed Profile
    const p = SEED_PROFILE;
    this.db
      .prepare(
        `INSERT INTO profile (id, full_name, headline, tagline, short_bio, full_bio, career_objectives, professional_journey, avatar_url, cv_url, cv_filename, location, contact_email, phone, availability_status, availability_text, years_experience, projects_completed, papers_published, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        p.id,
        p.full_name,
        p.headline,
        p.tagline,
        p.short_bio,
        p.full_bio,
        p.career_objectives,
        p.professional_journey,
        p.avatar_url,
        p.cv_url,
        p.cv_filename,
        p.location,
        p.contact_email,
        p.phone,
        p.availability_status,
        p.availability_text,
        p.years_experience,
        p.projects_completed,
        p.papers_published,
        now
      );

    // Seed Site Settings
    const s = SEED_SETTINGS;
    this.db
      .prepare(
        `INSERT INTO site_settings (id, site_title, site_description, seo_keywords, og_image_url, canonical_url, twitter_handle, chatbot_enabled, chatbot_name, chatbot_welcome_message, chatbot_system_prompt, chatbot_suggested_questions, ai_model, ai_temperature, ai_max_tokens, ai_daily_budget_usd, ai_monthly_budget_usd, ai_rate_limit_per_min, analytics_enabled, custom_cursor_enabled, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        s.id,
        s.site_title,
        s.site_description,
        JSON.stringify(s.seo_keywords),
        s.og_image_url,
        s.canonical_url,
        s.twitter_handle,
        s.chatbot_enabled ? 1 : 0,
        s.chatbot_name,
        s.chatbot_welcome_message,
        s.chatbot_system_prompt,
        JSON.stringify(s.chatbot_suggested_questions),
        s.ai_model,
        s.ai_temperature,
        s.ai_max_tokens,
        s.ai_daily_budget_usd,
        s.ai_monthly_budget_usd,
        s.ai_rate_limit_per_min,
        s.analytics_enabled ? 1 : 0,
        s.custom_cursor_enabled ? 1 : 0,
        now
      );

    for (const c of SEED_CATEGORIES) {
      this.db
        .prepare(
          `INSERT INTO project_categories (id, name, slug, description, accent_color, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(c.id, c.name, c.slug, c.description, c.accent_color, c.sort_order, now, now);
    }

    for (const pr of SEED_PROJECTS) {
      this.db
        .prepare(
          `INSERT INTO projects (id, category_id, title, slug, summary, description, architecture_notes, tech_stack, metrics, thumbnail_url, screenshots, video_url, github_url, demo_url, paper_url, featured, status, sort_order, view_count, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          pr.id,
          pr.category_id,
          pr.title,
          pr.slug,
          pr.summary,
          pr.description,
          pr.architecture_notes,
          JSON.stringify(pr.tech_stack),
          JSON.stringify(pr.metrics),
          pr.thumbnail_url,
          JSON.stringify(pr.screenshots),
          pr.video_url,
          pr.github_url,
          pr.demo_url,
          pr.paper_url,
          pr.featured ? 1 : 0,
          pr.status,
          pr.sort_order,
          pr.view_count,
          now,
          now
        );
    }

    for (const sk of SEED_SKILLS) {
      this.db
        .prepare(
          `INSERT INTO skills (id, name, category, proficiency, years_experience, description, icon, is_featured, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          sk.id,
          sk.name,
          sk.category,
          sk.proficiency,
          sk.years_experience,
          sk.description,
          sk.icon,
          sk.is_featured ? 1 : 0,
          sk.sort_order,
          now,
          now
        );
    }

    for (const ex of SEED_EXPERIENCE) {
      this.db
        .prepare(
          `INSERT INTO experience (id, role, company, company_url, location, employment_type, start_date, end_date, is_current, summary, highlights, technologies, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          ex.id,
          ex.role,
          ex.company,
          ex.company_url,
          ex.location,
          ex.employment_type,
          ex.start_date,
          ex.end_date,
          ex.is_current ? 1 : 0,
          ex.summary,
          JSON.stringify(ex.highlights),
          JSON.stringify(ex.technologies),
          ex.sort_order,
          now,
          now
        );
    }

    for (const ed of SEED_EDUCATION) {
      this.db
        .prepare(
          `INSERT INTO education (id, institution, degree, field_of_study, location, start_date, end_date, gpa, thesis_title, coursework, honors, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          ed.id,
          ed.institution,
          ed.degree,
          ed.field_of_study,
          ed.location,
          ed.start_date,
          ed.end_date,
          ed.gpa,
          ed.thesis_title,
          JSON.stringify(ed.coursework),
          JSON.stringify(ed.honors),
          ed.sort_order,
          now,
          now
        );
    }

    for (const ac of SEED_ACHIEVEMENTS) {
      this.db
        .prepare(
          `INSERT INTO achievements (id, title, issuer, achieved_date, category, description, credential_url, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          ac.id,
          ac.title,
          ac.issuer,
          ac.achieved_date,
          ac.category,
          ac.description,
          ac.credential_url,
          ac.sort_order,
          now,
          now
        );
    }

    for (const pub of SEED_PUBLICATIONS) {
      this.db
        .prepare(
          `INSERT INTO publications (id, title, slug, authors, venue, publication_type, published_date, abstract, doi, arxiv_url, pdf_url, code_url, tags, featured, status, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          pub.id,
          pub.title,
          pub.slug,
          JSON.stringify(pub.authors),
          pub.venue,
          pub.publication_type,
          pub.published_date,
          pub.abstract,
          pub.doi,
          pub.arxiv_url,
          pub.pdf_url,
          pub.code_url,
          JSON.stringify(pub.tags),
          pub.featured ? 1 : 0,
          pub.status,
          now,
          now
        );
    }

    for (const bp of SEED_BLOG_POSTS) {
      this.db
        .prepare(
          `INSERT INTO blog_posts (id, title, slug, excerpt, content, cover_image_url, tags, reading_time_minutes, featured, status, published_at, view_count, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          bp.id,
          bp.title,
          bp.slug,
          bp.excerpt,
          bp.content,
          bp.cover_image_url,
          JSON.stringify(bp.tags),
          bp.reading_time_minutes,
          bp.featured ? 1 : 0,
          bp.status,
          bp.published_at,
          bp.view_count,
          now,
          now
        );
    }

    for (const sl of SEED_SOCIAL_LINKS) {
      this.db
        .prepare(
          `INSERT INTO social_links (id, platform, label, url, icon, is_visible, sort_order, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          sl.id,
          sl.platform,
          sl.label,
          sl.url,
          sl.icon,
          sl.is_visible ? 1 : 0,
          sl.sort_order,
          now,
          now
        );
    }

    // Seed initial RAG knowledge documents synced from seeded portfolio data
    const initialChunks: Array<{
      title: string;
      source_type: KnowledgeDocument["source_type"];
      source_ref_id: string | null;
      content: string;
    }> = [
      {
        title: `Profile & Biography — ${p.full_name}`,
        source_type: "bio",
        source_ref_id: p.id,
        content: `${p.full_name} — ${p.headline}. ${p.tagline}\n${p.full_bio}\nCareer Objectives: ${p.career_objectives}\nJourney: ${p.professional_journey}\nLocation: ${p.location}. Availability: ${p.availability_status} (${p.availability_text}).`,
      },
      ...SEED_PROJECTS.map((pr) => ({
        title: `Project: ${pr.title}`,
        source_type: "project" as const,
        source_ref_id: pr.id,
        content: `Project: ${pr.title}\nSummary: ${pr.summary}\nTech Stack: ${pr.tech_stack.join(", ")}\nMetrics: ${pr.metrics.map((m) => `${m.label}: ${m.value}`).join(", ")}\nArchitecture: ${pr.architecture_notes || ""}\nDetails:\n${pr.description}`,
      })),
      ...SEED_PUBLICATIONS.map((pub) => ({
        title: `Publication: ${pub.title}`,
        source_type: "publication" as const,
        source_ref_id: pub.id,
        content: `Publication: ${pub.title}\nAuthors: ${pub.authors.join(", ")}\nVenue: ${pub.venue} (${pub.published_date})\nTags: ${pub.tags.join(", ")}\nAbstract: ${pub.abstract}`,
      })),
    ];

    for (const chunk of initialChunks) {
      this.db
        .prepare(
          `INSERT INTO knowledge_documents (id, title, source_type, source_ref_id, content, chunk_index, embedding, metadata, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, 0, NULL, ?, 1, ?, ?)`
        )
        .run(
          crypto.randomUUID(),
          chunk.title,
          chunk.source_type,
          chunk.source_ref_id,
          chunk.content,
          JSON.stringify({ auto_synced: true }),
          now,
          now
        );
    }
  }

  private mapProject(row: SqlRow, categoriesMap?: Map<string, ProjectCategory>): Project {
    const categoryId = (row.category_id as string | null) ?? null;
    return {
      id: String(row.id),
      category_id: categoryId,
      category: categoryId && categoriesMap ? categoriesMap.get(categoryId) ?? null : null,
      title: String(row.title),
      slug: String(row.slug),
      summary: String(row.summary),
      description: String(row.description),
      architecture_notes: (row.architecture_notes as string | null) ?? null,
      tech_stack: parseJson<string[]>(row.tech_stack, []),
      metrics: parseJson<Project["metrics"]>(row.metrics, []),
      thumbnail_url: (row.thumbnail_url as string | null) ?? null,
      screenshots: parseJson<string[]>(row.screenshots, []),
      video_url: (row.video_url as string | null) ?? null,
      github_url: (row.github_url as string | null) ?? null,
      demo_url: (row.demo_url as string | null) ?? null,
      paper_url: (row.paper_url as string | null) ?? null,
      featured: Boolean(row.featured),
      status: row.status as Project["status"],
      sort_order: Number(row.sort_order ?? 0),
      view_count: Number(row.view_count ?? 0),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  }

  private mapSettings(row: SqlRow): SiteSettings {
    return {
      id: String(row.id),
      site_title: String(row.site_title),
      site_description: String(row.site_description),
      seo_keywords: parseJson<string[]>(row.seo_keywords, []),
      og_image_url: (row.og_image_url as string | null) ?? null,
      canonical_url: String(row.canonical_url),
      twitter_handle: (row.twitter_handle as string | null) ?? null,
      chatbot_enabled: Boolean(row.chatbot_enabled),
      chatbot_name: String(row.chatbot_name),
      chatbot_welcome_message: String(row.chatbot_welcome_message),
      chatbot_system_prompt: String(row.chatbot_system_prompt),
      chatbot_suggested_questions: parseJson<string[]>(row.chatbot_suggested_questions, []),
      ai_model: String(row.ai_model),
      ai_temperature: Number(row.ai_temperature),
      ai_max_tokens: Number(row.ai_max_tokens),
      ai_daily_budget_usd: Number(row.ai_daily_budget_usd),
      ai_monthly_budget_usd: Number(row.ai_monthly_budget_usd),
      ai_rate_limit_per_min: Number(row.ai_rate_limit_per_min),
      analytics_enabled: Boolean(row.analytics_enabled),
      custom_cursor_enabled: Boolean(row.custom_cursor_enabled),
      updated_at: String(row.updated_at),
    };
  }

  async getPublicPortfolioSnapshot(): Promise<PortfolioSnapshot> {
    const [
      profile,
      categories,
      projects,
      skills,
      experience,
      education,
      achievements,
      publications,
      blogPosts,
      socialLinks,
      settings,
    ] = await Promise.all([
      this.getProfile(),
      this.listCategories(),
      this.listProjects(false),
      this.listSkills(),
      this.listExperience(),
      this.listEducation(),
      this.listAchievements(),
      this.listPublications(false),
      this.listBlogPosts(false),
      this.listSocialLinks(false),
      this.getSiteSettings(),
    ]);

    return {
      profile,
      categories,
      projects,
      skills,
      experience,
      education,
      achievements,
      publications,
      blogPosts,
      socialLinks,
      settings,
    };
  }

  async getProfile(): Promise<Profile> {
    const row = this.db.prepare("SELECT * FROM profile LIMIT 1").get() as SqlRow | undefined;
    if (!row) return SEED_PROFILE;
    return {
      id: String(row.id),
      full_name: String(row.full_name),
      headline: String(row.headline),
      tagline: String(row.tagline),
      short_bio: String(row.short_bio),
      full_bio: String(row.full_bio),
      career_objectives: String(row.career_objectives ?? ""),
      professional_journey: String(row.professional_journey ?? ""),
      avatar_url: String(row.avatar_url),
      cv_url: String(row.cv_url),
      cv_filename: String(row.cv_filename),
      location: String(row.location),
      contact_email: String(row.contact_email),
      phone: (row.phone as string | null) ?? null,
      availability_status: row.availability_status as Profile["availability_status"],
      availability_text: String(row.availability_text),
      years_experience: Number(row.years_experience ?? 0),
      projects_completed: Number(row.projects_completed ?? 0),
      papers_published: Number(row.papers_published ?? 0),
      updated_at: String(row.updated_at),
    };
  }

  async updateProfile(
    data: Partial<Omit<Profile, "id" | "updated_at">>
  ): Promise<Profile> {
    const current = await this.getProfile();
    const merged = { ...current, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE profile SET full_name=?, headline=?, tagline=?, short_bio=?, full_bio=?, career_objectives=?, professional_journey=?, avatar_url=?, cv_url=?, cv_filename=?, location=?, contact_email=?, phone=?, availability_status=?, availability_text=?, years_experience=?, projects_completed=?, papers_published=?, updated_at=? WHERE id=?`
      )
      .run(
        merged.full_name,
        merged.headline,
        merged.tagline,
        merged.short_bio,
        merged.full_bio,
        merged.career_objectives,
        merged.professional_journey,
        merged.avatar_url,
        merged.cv_url,
        merged.cv_filename,
        merged.location,
        merged.contact_email,
        merged.phone,
        merged.availability_status,
        merged.availability_text,
        merged.years_experience,
        merged.projects_completed,
        merged.papers_published,
        merged.updated_at,
        current.id
      );
    return this.getProfile();
  }

  async listCategories(): Promise<ProjectCategory[]> {
    const rows = this.db
      .prepare("SELECT * FROM project_categories ORDER BY sort_order ASC, name ASC")
      .all() as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      slug: String(r.slug),
      description: (r.description as string | null) ?? null,
      accent_color: String(r.accent_color),
      sort_order: Number(r.sort_order ?? 0),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async createCategory(
    data: Omit<ProjectCategory, "id" | "created_at" | "updated_at">
  ): Promise<ProjectCategory> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO project_categories (id, name, slug, description, accent_color, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(id, data.name, data.slug, data.description, data.accent_color, data.sort_order, now, now);
    const cats = await this.listCategories();
    return cats.find((c) => c.id === id)!;
  }

  async updateCategory(
    id: string,
    data: Partial<Omit<ProjectCategory, "id" | "created_at" | "updated_at">>
  ): Promise<ProjectCategory> {
    const cats = await this.listCategories();
    const existing = cats.find((c) => c.id === id);
    if (!existing) throw new Error("Category not found");
    const merged = { ...existing, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE project_categories SET name=?, slug=?, description=?, accent_color=?, sort_order=?, updated_at=? WHERE id=?`
      )
      .run(merged.name, merged.slug, merged.description, merged.accent_color, merged.sort_order, merged.updated_at, id);
    return merged;
  }

  async deleteCategory(id: string): Promise<void> {
    this.db.prepare("DELETE FROM project_categories WHERE id=?").run(id);
  }

  async listProjects(includeAll = false): Promise<Project[]> {
    const categories = await this.listCategories();
    const catMap = new Map(categories.map((c) => [c.id, c]));
    const sql = includeAll
      ? "SELECT * FROM projects ORDER BY featured DESC, sort_order ASC, created_at DESC"
      : "SELECT * FROM projects WHERE status = 'published' ORDER BY featured DESC, sort_order ASC, created_at DESC";
    const rows = this.db.prepare(sql).all() as SqlRow[];
    return rows.map((r) => this.mapProject(r, catMap));
  }

  async getProjectBySlug(slug: string, incrementView = false): Promise<Project | null> {
    const row = this.db.prepare("SELECT * FROM projects WHERE slug = ?").get(slug) as
      | SqlRow
      | undefined;
    if (!row) return null;
    if (incrementView) {
      this.db
        .prepare("UPDATE projects SET view_count = view_count + 1 WHERE id = ?")
        .run(String(row.id));
      row.view_count = Number(row.view_count ?? 0) + 1;
    }
    const categories = await this.listCategories();
    return this.mapProject(row, new Map(categories.map((c) => [c.id, c])));
  }

  async getProjectById(id: string): Promise<Project | null> {
    const row = this.db.prepare("SELECT * FROM projects WHERE id = ?").get(id) as
      | SqlRow
      | undefined;
    if (!row) return null;
    const categories = await this.listCategories();
    return this.mapProject(row, new Map(categories.map((c) => [c.id, c])));
  }

  async createProject(
    data: Omit<Project, "id" | "category" | "view_count" | "created_at" | "updated_at">
  ): Promise<Project> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO projects (id, category_id, title, slug, summary, description, architecture_notes, tech_stack, metrics, thumbnail_url, screenshots, video_url, github_url, demo_url, paper_url, featured, status, sort_order, view_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
      )
      .run(
        id,
        data.category_id,
        data.title,
        data.slug,
        data.summary,
        data.description,
        data.architecture_notes,
        JSON.stringify(data.tech_stack),
        JSON.stringify(data.metrics),
        data.thumbnail_url,
        JSON.stringify(data.screenshots),
        data.video_url,
        data.github_url,
        data.demo_url,
        data.paper_url,
        data.featured ? 1 : 0,
        data.status,
        data.sort_order,
        now,
        now
      );
    return (await this.getProjectById(id))!;
  }

  async updateProject(
    id: string,
    data: Partial<Omit<Project, "id" | "category" | "created_at" | "updated_at">>
  ): Promise<Project> {
    const existing = await this.getProjectById(id);
    if (!existing) throw new Error("Project not found");
    const merged = { ...existing, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE projects SET category_id=?, title=?, slug=?, summary=?, description=?, architecture_notes=?, tech_stack=?, metrics=?, thumbnail_url=?, screenshots=?, video_url=?, github_url=?, demo_url=?, paper_url=?, featured=?, status=?, sort_order=?, updated_at=? WHERE id=?`
      )
      .run(
        merged.category_id,
        merged.title,
        merged.slug,
        merged.summary,
        merged.description,
        merged.architecture_notes,
        JSON.stringify(merged.tech_stack),
        JSON.stringify(merged.metrics),
        merged.thumbnail_url,
        JSON.stringify(merged.screenshots),
        merged.video_url,
        merged.github_url,
        merged.demo_url,
        merged.paper_url,
        merged.featured ? 1 : 0,
        merged.status,
        merged.sort_order,
        merged.updated_at,
        id
      );
    return (await this.getProjectById(id))!;
  }

  async deleteProject(id: string): Promise<void> {
    this.db.prepare("DELETE FROM projects WHERE id = ?").run(id);
  }

  async listSkills(): Promise<Skill[]> {
    const rows = this.db
      .prepare("SELECT * FROM skills ORDER BY sort_order ASC, proficiency DESC")
      .all() as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      category: String(r.category),
      proficiency: Number(r.proficiency),
      years_experience: Number(r.years_experience),
      description: (r.description as string | null) ?? null,
      icon: (r.icon as string | null) ?? null,
      is_featured: Boolean(r.is_featured),
      sort_order: Number(r.sort_order ?? 0),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async createSkill(data: Omit<Skill, "id" | "created_at" | "updated_at">): Promise<Skill> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO skills (id, name, category, proficiency, years_experience, description, icon, is_featured, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        data.name,
        data.category,
        data.proficiency,
        data.years_experience,
        data.description,
        data.icon,
        data.is_featured ? 1 : 0,
        data.sort_order,
        now,
        now
      );
    const list = await this.listSkills();
    return list.find((s) => s.id === id)!;
  }

  async updateSkill(
    id: string,
    data: Partial<Omit<Skill, "id" | "created_at" | "updated_at">>
  ): Promise<Skill> {
    const list = await this.listSkills();
    const existing = list.find((s) => s.id === id);
    if (!existing) throw new Error("Skill not found");
    const merged = { ...existing, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE skills SET name=?, category=?, proficiency=?, years_experience=?, description=?, icon=?, is_featured=?, sort_order=?, updated_at=? WHERE id=?`
      )
      .run(
        merged.name,
        merged.category,
        merged.proficiency,
        merged.years_experience,
        merged.description,
        merged.icon,
        merged.is_featured ? 1 : 0,
        merged.sort_order,
        merged.updated_at,
        id
      );
    return merged;
  }

  async deleteSkill(id: string): Promise<void> {
    this.db.prepare("DELETE FROM skills WHERE id = ?").run(id);
  }

  async listExperience(): Promise<Experience[]> {
    const rows = this.db
      .prepare("SELECT * FROM experience ORDER BY sort_order ASC, is_current DESC, start_date DESC")
      .all() as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      role: String(r.role),
      company: String(r.company),
      company_url: (r.company_url as string | null) ?? null,
      location: String(r.location),
      employment_type: r.employment_type as Experience["employment_type"],
      start_date: String(r.start_date),
      end_date: (r.end_date as string | null) ?? null,
      is_current: Boolean(r.is_current),
      summary: String(r.summary),
      highlights: parseJson<string[]>(r.highlights, []),
      technologies: parseJson<string[]>(r.technologies, []),
      sort_order: Number(r.sort_order ?? 0),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async createExperience(
    data: Omit<Experience, "id" | "created_at" | "updated_at">
  ): Promise<Experience> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO experience (id, role, company, company_url, location, employment_type, start_date, end_date, is_current, summary, highlights, technologies, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        data.role,
        data.company,
        data.company_url,
        data.location,
        data.employment_type,
        data.start_date,
        data.end_date,
        data.is_current ? 1 : 0,
        data.summary,
        JSON.stringify(data.highlights),
        JSON.stringify(data.technologies),
        data.sort_order,
        now,
        now
      );
    const list = await this.listExperience();
    return list.find((e) => e.id === id)!;
  }

  async updateExperience(
    id: string,
    data: Partial<Omit<Experience, "id" | "created_at" | "updated_at">>
  ): Promise<Experience> {
    const list = await this.listExperience();
    const existing = list.find((e) => e.id === id);
    if (!existing) throw new Error("Experience not found");
    const merged = { ...existing, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE experience SET role=?, company=?, company_url=?, location=?, employment_type=?, start_date=?, end_date=?, is_current=?, summary=?, highlights=?, technologies=?, sort_order=?, updated_at=? WHERE id=?`
      )
      .run(
        merged.role,
        merged.company,
        merged.company_url,
        merged.location,
        merged.employment_type,
        merged.start_date,
        merged.end_date,
        merged.is_current ? 1 : 0,
        merged.summary,
        JSON.stringify(merged.highlights),
        JSON.stringify(merged.technologies),
        merged.sort_order,
        merged.updated_at,
        id
      );
    return merged;
  }

  async deleteExperience(id: string): Promise<void> {
    this.db.prepare("DELETE FROM experience WHERE id = ?").run(id);
  }

  async listEducation(): Promise<Education[]> {
    const rows = this.db
      .prepare("SELECT * FROM education ORDER BY sort_order ASC, start_date DESC")
      .all() as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      institution: String(r.institution),
      degree: String(r.degree),
      field_of_study: String(r.field_of_study),
      location: String(r.location),
      start_date: String(r.start_date),
      end_date: (r.end_date as string | null) ?? null,
      gpa: (r.gpa as string | null) ?? null,
      thesis_title: (r.thesis_title as string | null) ?? null,
      coursework: parseJson<string[]>(r.coursework, []),
      honors: parseJson<string[]>(r.honors, []),
      sort_order: Number(r.sort_order ?? 0),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async createEducation(
    data: Omit<Education, "id" | "created_at" | "updated_at">
  ): Promise<Education> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO education (id, institution, degree, field_of_study, location, start_date, end_date, gpa, thesis_title, coursework, honors, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        data.institution,
        data.degree,
        data.field_of_study,
        data.location,
        data.start_date,
        data.end_date,
        data.gpa,
        data.thesis_title,
        JSON.stringify(data.coursework),
        JSON.stringify(data.honors),
        data.sort_order,
        now,
        now
      );
    const list = await this.listEducation();
    return list.find((e) => e.id === id)!;
  }

  async updateEducation(
    id: string,
    data: Partial<Omit<Education, "id" | "created_at" | "updated_at">>
  ): Promise<Education> {
    const list = await this.listEducation();
    const existing = list.find((e) => e.id === id);
    if (!existing) throw new Error("Education not found");
    const merged = { ...existing, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE education SET institution=?, degree=?, field_of_study=?, location=?, start_date=?, end_date=?, gpa=?, thesis_title=?, coursework=?, honors=?, sort_order=?, updated_at=? WHERE id=?`
      )
      .run(
        merged.institution,
        merged.degree,
        merged.field_of_study,
        merged.location,
        merged.start_date,
        merged.end_date,
        merged.gpa,
        merged.thesis_title,
        JSON.stringify(merged.coursework),
        JSON.stringify(merged.honors),
        merged.sort_order,
        merged.updated_at,
        id
      );
    return merged;
  }

  async deleteEducation(id: string): Promise<void> {
    this.db.prepare("DELETE FROM education WHERE id = ?").run(id);
  }

  async listAchievements(): Promise<Achievement[]> {
    const rows = this.db
      .prepare("SELECT * FROM achievements ORDER BY sort_order ASC, achieved_date DESC")
      .all() as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      issuer: String(r.issuer),
      achieved_date: String(r.achieved_date),
      category: String(r.category),
      description: String(r.description),
      credential_url: (r.credential_url as string | null) ?? null,
      sort_order: Number(r.sort_order ?? 0),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async createAchievement(
    data: Omit<Achievement, "id" | "created_at" | "updated_at">
  ): Promise<Achievement> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO achievements (id, title, issuer, achieved_date, category, description, credential_url, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        data.title,
        data.issuer,
        data.achieved_date,
        data.category,
        data.description,
        data.credential_url,
        data.sort_order,
        now,
        now
      );
    const list = await this.listAchievements();
    return list.find((a) => a.id === id)!;
  }

  async updateAchievement(
    id: string,
    data: Partial<Omit<Achievement, "id" | "created_at" | "updated_at">>
  ): Promise<Achievement> {
    const list = await this.listAchievements();
    const existing = list.find((a) => a.id === id);
    if (!existing) throw new Error("Achievement not found");
    const merged = { ...existing, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE achievements SET title=?, issuer=?, achieved_date=?, category=?, description=?, credential_url=?, sort_order=?, updated_at=? WHERE id=?`
      )
      .run(
        merged.title,
        merged.issuer,
        merged.achieved_date,
        merged.category,
        merged.description,
        merged.credential_url,
        merged.sort_order,
        merged.updated_at,
        id
      );
    return merged;
  }

  async deleteAchievement(id: string): Promise<void> {
    this.db.prepare("DELETE FROM achievements WHERE id = ?").run(id);
  }

  async listPublications(includeAll = false): Promise<Publication[]> {
    const sql = includeAll
      ? "SELECT * FROM publications ORDER BY featured DESC, published_date DESC"
      : "SELECT * FROM publications WHERE status = 'published' ORDER BY featured DESC, published_date DESC";
    const rows = this.db.prepare(sql).all() as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      slug: String(r.slug),
      authors: parseJson<string[]>(r.authors, []),
      venue: String(r.venue),
      publication_type: r.publication_type as Publication["publication_type"],
      published_date: String(r.published_date),
      abstract: String(r.abstract),
      doi: (r.doi as string | null) ?? null,
      arxiv_url: (r.arxiv_url as string | null) ?? null,
      pdf_url: (r.pdf_url as string | null) ?? null,
      code_url: (r.code_url as string | null) ?? null,
      tags: parseJson<string[]>(r.tags, []),
      featured: Boolean(r.featured),
      status: r.status as Publication["status"],
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async createPublication(
    data: Omit<Publication, "id" | "created_at" | "updated_at">
  ): Promise<Publication> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO publications (id, title, slug, authors, venue, publication_type, published_date, abstract, doi, arxiv_url, pdf_url, code_url, tags, featured, status, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        data.title,
        data.slug,
        JSON.stringify(data.authors),
        data.venue,
        data.publication_type,
        data.published_date,
        data.abstract,
        data.doi,
        data.arxiv_url,
        data.pdf_url,
        data.code_url,
        JSON.stringify(data.tags),
        data.featured ? 1 : 0,
        data.status,
        now,
        now
      );
    const list = await this.listPublications(true);
    return list.find((p) => p.id === id)!;
  }

  async updatePublication(
    id: string,
    data: Partial<Omit<Publication, "id" | "created_at" | "updated_at">>
  ): Promise<Publication> {
    const list = await this.listPublications(true);
    const existing = list.find((p) => p.id === id);
    if (!existing) throw new Error("Publication not found");
    const merged = { ...existing, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE publications SET title=?, slug=?, authors=?, venue=?, publication_type=?, published_date=?, abstract=?, doi=?, arxiv_url=?, pdf_url=?, code_url=?, tags=?, featured=?, status=?, updated_at=? WHERE id=?`
      )
      .run(
        merged.title,
        merged.slug,
        JSON.stringify(merged.authors),
        merged.venue,
        merged.publication_type,
        merged.published_date,
        merged.abstract,
        merged.doi,
        merged.arxiv_url,
        merged.pdf_url,
        merged.code_url,
        JSON.stringify(merged.tags),
        merged.featured ? 1 : 0,
        merged.status,
        merged.updated_at,
        id
      );
    return merged;
  }

  async deletePublication(id: string): Promise<void> {
    this.db.prepare("DELETE FROM publications WHERE id = ?").run(id);
  }

  async listBlogPosts(includeAll = false): Promise<BlogPost[]> {
    const sql = includeAll
      ? "SELECT * FROM blog_posts ORDER BY featured DESC, created_at DESC"
      : "SELECT * FROM blog_posts WHERE status = 'published' ORDER BY featured DESC, published_at DESC";
    const rows = this.db.prepare(sql).all() as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      slug: String(r.slug),
      excerpt: String(r.excerpt),
      content: String(r.content),
      cover_image_url: (r.cover_image_url as string | null) ?? null,
      tags: parseJson<string[]>(r.tags, []),
      reading_time_minutes: Number(r.reading_time_minutes ?? 5),
      featured: Boolean(r.featured),
      status: r.status as BlogPost["status"],
      published_at: (r.published_at as string | null) ?? null,
      view_count: Number(r.view_count ?? 0),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async getBlogPostBySlug(slug: string, incrementView = false): Promise<BlogPost | null> {
    const posts = await this.listBlogPosts(true);
    const found = posts.find((p) => p.slug === slug);
    if (!found) return null;
    if (incrementView) {
      this.db
        .prepare("UPDATE blog_posts SET view_count = view_count + 1 WHERE id = ?")
        .run(found.id);
      found.view_count += 1;
    }
    return found;
  }

  async createBlogPost(
    data: Omit<BlogPost, "id" | "view_count" | "created_at" | "updated_at">
  ): Promise<BlogPost> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const publishedAt = data.status === "published" ? data.published_at || now : null;
    this.db
      .prepare(
        `INSERT INTO blog_posts (id, title, slug, excerpt, content, cover_image_url, tags, reading_time_minutes, featured, status, published_at, view_count, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
      )
      .run(
        id,
        data.title,
        data.slug,
        data.excerpt,
        data.content,
        data.cover_image_url,
        JSON.stringify(data.tags),
        data.reading_time_minutes,
        data.featured ? 1 : 0,
        data.status,
        publishedAt,
        now,
        now
      );
    const list = await this.listBlogPosts(true);
    return list.find((p) => p.id === id)!;
  }

  async updateBlogPost(
    id: string,
    data: Partial<Omit<BlogPost, "id" | "created_at" | "updated_at">>
  ): Promise<BlogPost> {
    const list = await this.listBlogPosts(true);
    const existing = list.find((p) => p.id === id);
    if (!existing) throw new Error("Blog post not found");
    const now = new Date().toISOString();
    const merged = {
      ...existing,
      ...data,
      published_at:
        data.status === "published" && !existing.published_at
          ? now
          : existing.published_at,
      updated_at: now,
    };
    this.db
      .prepare(
        `UPDATE blog_posts SET title=?, slug=?, excerpt=?, content=?, cover_image_url=?, tags=?, reading_time_minutes=?, featured=?, status=?, published_at=?, updated_at=? WHERE id=?`
      )
      .run(
        merged.title,
        merged.slug,
        merged.excerpt,
        merged.content,
        merged.cover_image_url,
        JSON.stringify(merged.tags),
        merged.reading_time_minutes,
        merged.featured ? 1 : 0,
        merged.status,
        merged.published_at,
        merged.updated_at,
        id
      );
    return merged;
  }

  async deleteBlogPost(id: string): Promise<void> {
    this.db.prepare("DELETE FROM blog_posts WHERE id = ?").run(id);
  }

  async listSocialLinks(includeHidden = false): Promise<SocialLink[]> {
    const sql = includeHidden
      ? "SELECT * FROM social_links ORDER BY sort_order ASC"
      : "SELECT * FROM social_links WHERE is_visible = 1 ORDER BY sort_order ASC";
    const rows = this.db.prepare(sql).all() as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      platform: String(r.platform),
      label: String(r.label),
      url: String(r.url),
      icon: String(r.icon),
      is_visible: Boolean(r.is_visible),
      sort_order: Number(r.sort_order ?? 0),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async createSocialLink(
    data: Omit<SocialLink, "id" | "created_at" | "updated_at">
  ): Promise<SocialLink> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO social_links (id, platform, label, url, icon, is_visible, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(id, data.platform, data.label, data.url, data.icon, data.is_visible ? 1 : 0, data.sort_order, now, now);
    const list = await this.listSocialLinks(true);
    return list.find((l) => l.id === id)!;
  }

  async updateSocialLink(
    id: string,
    data: Partial<Omit<SocialLink, "id" | "created_at" | "updated_at">>
  ): Promise<SocialLink> {
    const list = await this.listSocialLinks(true);
    const existing = list.find((l) => l.id === id);
    if (!existing) throw new Error("Social link not found");
    const merged = { ...existing, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE social_links SET platform=?, label=?, url=?, icon=?, is_visible=?, sort_order=?, updated_at=? WHERE id=?`
      )
      .run(
        merged.platform,
        merged.label,
        merged.url,
        merged.icon,
        merged.is_visible ? 1 : 0,
        merged.sort_order,
        merged.updated_at,
        id
      );
    return merged;
  }

  async deleteSocialLink(id: string): Promise<void> {
    this.db.prepare("DELETE FROM social_links WHERE id = ?").run(id);
  }

  async listContactMessages(): Promise<ContactMessage[]> {
    const rows = this.db
      .prepare("SELECT * FROM contact_messages ORDER BY created_at DESC")
      .all() as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      sender_name: String(r.sender_name),
      sender_email: String(r.sender_email),
      subject: String(r.subject),
      company: (r.company as string | null) ?? null,
      inquiry_type: r.inquiry_type as ContactMessage["inquiry_type"],
      message: String(r.message),
      status: r.status as ContactMessage["status"],
      admin_notes: (r.admin_notes as string | null) ?? null,
      ip_hash: (r.ip_hash as string | null) ?? null,
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async createContactMessage(
    data: Omit<ContactMessage, "id" | "status" | "admin_notes" | "created_at" | "updated_at">
  ): Promise<ContactMessage> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO contact_messages (id, sender_name, sender_email, subject, company, inquiry_type, message, status, admin_notes, ip_hash, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'unread', NULL, ?, ?, ?)`
      )
      .run(
        id,
        data.sender_name,
        data.sender_email,
        data.subject,
        data.company,
        data.inquiry_type,
        data.message,
        data.ip_hash,
        now,
        now
      );
    const list = await this.listContactMessages();
    return list.find((m) => m.id === id)!;
  }

  async updateContactMessage(
    id: string,
    data: Partial<Pick<ContactMessage, "status" | "admin_notes">>
  ): Promise<ContactMessage> {
    const list = await this.listContactMessages();
    const existing = list.find((m) => m.id === id);
    if (!existing) throw new Error("Message not found");
    const merged = { ...existing, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        "UPDATE contact_messages SET status=?, admin_notes=?, updated_at=? WHERE id=?"
      )
      .run(merged.status, merged.admin_notes, merged.updated_at, id);
    return merged;
  }

  async deleteContactMessage(id: string): Promise<void> {
    this.db.prepare("DELETE FROM contact_messages WHERE id = ?").run(id);
  }

  async getSiteSettings(): Promise<SiteSettings> {
    const row = this.db.prepare("SELECT * FROM site_settings LIMIT 1").get() as
      | SqlRow
      | undefined;
    if (!row) return SEED_SETTINGS;
    return this.mapSettings(row);
  }

  async updateSiteSettings(
    data: Partial<Omit<SiteSettings, "id" | "updated_at">>
  ): Promise<SiteSettings> {
    const existing = await this.getSiteSettings();
    const merged = { ...existing, ...data, updated_at: new Date().toISOString() };
    this.db
      .prepare(
        `UPDATE site_settings SET site_title=?, site_description=?, seo_keywords=?, og_image_url=?, canonical_url=?, twitter_handle=?, chatbot_enabled=?, chatbot_name=?, chatbot_welcome_message=?, chatbot_system_prompt=?, chatbot_suggested_questions=?, ai_model=?, ai_temperature=?, ai_max_tokens=?, ai_daily_budget_usd=?, ai_monthly_budget_usd=?, ai_rate_limit_per_min=?, analytics_enabled=?, custom_cursor_enabled=?, updated_at=? WHERE id=?`
      )
      .run(
        merged.site_title,
        merged.site_description,
        JSON.stringify(merged.seo_keywords),
        merged.og_image_url,
        merged.canonical_url,
        merged.twitter_handle,
        merged.chatbot_enabled ? 1 : 0,
        merged.chatbot_name,
        merged.chatbot_welcome_message,
        merged.chatbot_system_prompt,
        JSON.stringify(merged.chatbot_suggested_questions),
        merged.ai_model,
        merged.ai_temperature,
        merged.ai_max_tokens,
        merged.ai_daily_budget_usd,
        merged.ai_monthly_budget_usd,
        merged.ai_rate_limit_per_min,
        merged.analytics_enabled ? 1 : 0,
        merged.custom_cursor_enabled ? 1 : 0,
        merged.updated_at,
        existing.id
      );
    return this.getSiteSettings();
  }

  private mapAdmin(row: SqlRow | undefined): AdminUser | null {
    if (!row) return null;
    return {
      id: String(row.id),
      auth_user_id: (row.auth_user_id as string | null) ?? null,
      email: String(row.email),
      full_name: String(row.full_name),
      role: row.role as AdminUser["role"],
      password_hash: (row.password_hash as string | null) ?? null,
      is_active: Boolean(row.is_active),
      last_login_at: (row.last_login_at as string | null) ?? null,
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  }

  async findAdminByEmail(email: string): Promise<AdminUser | null> {
    const row = this.db
      .prepare("SELECT * FROM admin_users WHERE lower(email) = lower(?) LIMIT 1")
      .get(email) as SqlRow | undefined;
    return this.mapAdmin(row);
  }

  async findAdminByAuthUserId(authUserId: string): Promise<AdminUser | null> {
    const row = this.db
      .prepare("SELECT * FROM admin_users WHERE auth_user_id = ? LIMIT 1")
      .get(authUserId) as SqlRow | undefined;
    return this.mapAdmin(row);
  }

  async findAdminById(id: string): Promise<AdminUser | null> {
    const row = this.db
      .prepare("SELECT * FROM admin_users WHERE id = ? LIMIT 1")
      .get(id) as SqlRow | undefined;
    return this.mapAdmin(row);
  }

  async updateAdminLastLogin(id: string): Promise<void> {
    const now = new Date().toISOString();
    this.db
      .prepare("UPDATE admin_users SET last_login_at = ?, updated_at = ? WHERE id = ?")
      .run(now, now, id);
  }

  async listKnowledgeDocuments(): Promise<KnowledgeDocument[]> {
    const rows = this.db
      .prepare("SELECT * FROM knowledge_documents ORDER BY updated_at DESC")
      .all() as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      source_type: r.source_type as KnowledgeDocument["source_type"],
      source_ref_id: (r.source_ref_id as string | null) ?? null,
      content: String(r.content),
      chunk_index: Number(r.chunk_index ?? 0),
      embedding: parseJson<number[] | null>(r.embedding, null),
      metadata: parseJson<Record<string, unknown>>(r.metadata, {}),
      is_active: Boolean(r.is_active),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async createKnowledgeDocument(
    data: Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">
  ): Promise<KnowledgeDocument> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO knowledge_documents (id, title, source_type, source_ref_id, content, chunk_index, embedding, metadata, is_active, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        data.title,
        data.source_type,
        data.source_ref_id,
        data.content,
        data.chunk_index,
        data.embedding ? JSON.stringify(data.embedding) : null,
        JSON.stringify(data.metadata ?? {}),
        data.is_active ? 1 : 0,
        now,
        now
      );
    const docs = await this.listKnowledgeDocuments();
    return docs.find((d) => d.id === id)!;
  }

  async deleteKnowledgeDocument(id: string): Promise<void> {
    this.db.prepare("DELETE FROM knowledge_documents WHERE id = ?").run(id);
  }

  async replaceAutoKnowledgeDocuments(
    docs: Array<Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">>
  ): Promise<number> {
    const now = new Date().toISOString();
    this.db
      .prepare("DELETE FROM knowledge_documents WHERE source_type != 'custom'")
      .run();
    for (const d of docs) {
      this.db
        .prepare(
          `INSERT INTO knowledge_documents (id, title, source_type, source_ref_id, content, chunk_index, embedding, metadata, is_active, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          crypto.randomUUID(),
          d.title,
          d.source_type,
          d.source_ref_id,
          d.content,
          d.chunk_index,
          d.embedding ? JSON.stringify(d.embedding) : null,
          JSON.stringify(d.metadata ?? {}),
          d.is_active ? 1 : 0,
          now,
          now
        );
    }
    return docs.length;
  }

  async searchKnowledgeDocuments(
    queryText: string,
    queryEmbedding: number[] | null,
    topK = 5
  ): Promise<RagRetrievalHit[]> {
    const docs = (await this.listKnowledgeDocuments()).filter((d) => d.is_active);
    const scored = docs.map((doc) => {
      const vecScore =
        queryEmbedding && doc.embedding
          ? cosineSimilarity(queryEmbedding, doc.embedding)
          : 0;
      const lexScore = lexicalOverlapScore(
        queryText,
        `${doc.title} ${doc.content}`
      );
      const combined =
        queryEmbedding && doc.embedding
          ? vecScore * 0.72 + lexScore * 0.28
          : lexScore;
      return {
        id: doc.id,
        title: doc.title,
        source_type: doc.source_type,
        content: doc.content,
        score: Number(combined.toFixed(4)),
      };
    });

    return scored
      .filter((s) => s.score > 0.05)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  async getConversationByToken(
    sessionToken: string
  ): Promise<ChatbotConversation | null> {
    const row = this.db
      .prepare("SELECT * FROM chatbot_conversations WHERE session_token = ? LIMIT 1")
      .get(sessionToken) as SqlRow | undefined;
    if (!row) return null;
    return {
      id: String(row.id),
      session_token: String(row.session_token),
      visitor_ip_hash: (row.visitor_ip_hash as string | null) ?? null,
      title: String(row.title),
      message_count: Number(row.message_count ?? 0),
      total_tokens: Number(row.total_tokens ?? 0),
      last_message_at: String(row.last_message_at),
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
    };
  }

  async getOrCreateConversation(
    sessionToken: string,
    visitorIpHash: string | null,
    initialTitle = "Portfolio Inquiry"
  ): Promise<ChatbotConversation> {
    const existing = await this.getConversationByToken(sessionToken);
    if (existing) return existing;
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO chatbot_conversations (id, session_token, visitor_ip_hash, title, message_count, total_tokens, last_message_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, 0, 0, ?, ?, ?)`
      )
      .run(id, sessionToken, visitorIpHash, initialTitle.slice(0, 90), now, now, now);
    return (await this.getConversationByToken(sessionToken))!;
  }

  async getConversationMessages(
    conversationId: string,
    limit = 30
  ): Promise<ChatbotMessage[]> {
    const rows = this.db
      .prepare(
        `SELECT * FROM chatbot_messages WHERE conversation_id = ? ORDER BY created_at ASC LIMIT ?`
      )
      .all(conversationId, limit) as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      conversation_id: String(r.conversation_id),
      role: r.role as ChatbotMessage["role"],
      content: String(r.content),
      tools_used: parseJson<string[]>(r.tools_used, []),
      sources: parseJson<ChatbotMessage["sources"]>(r.sources, []),
      prompt_tokens: Number(r.prompt_tokens ?? 0),
      completion_tokens: Number(r.completion_tokens ?? 0),
      latency_ms: Number(r.latency_ms ?? 0),
      created_at: String(r.created_at),
    }));
  }

  async addChatbotMessage(
    msg: Omit<ChatbotMessage, "id" | "created_at">
  ): Promise<ChatbotMessage> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO chatbot_messages (id, conversation_id, role, content, tools_used, sources, prompt_tokens, completion_tokens, latency_ms, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        msg.conversation_id,
        msg.role,
        msg.content,
        JSON.stringify(msg.tools_used ?? []),
        JSON.stringify(msg.sources ?? []),
        msg.prompt_tokens,
        msg.completion_tokens,
        msg.latency_ms,
        now
      );

    this.db
      .prepare(
        `UPDATE chatbot_conversations
         SET message_count = message_count + 1,
             total_tokens = total_tokens + ?,
             last_message_at = ?,
             updated_at = ?
         WHERE id = ?`
      )
      .run(msg.prompt_tokens + msg.completion_tokens, now, now, msg.conversation_id);

    return { ...msg, id, created_at: now };
  }

  async recordChatbotUsage(
    usage: Omit<ChatbotUsage, "id" | "created_at">
  ): Promise<ChatbotUsage> {
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO chatbot_usage (id, conversation_id, model, prompt_tokens, completion_tokens, total_tokens, estimated_cost_usd, tools_invoked, status, error_message, visitor_ip_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        usage.conversation_id,
        usage.model,
        usage.prompt_tokens,
        usage.completion_tokens,
        usage.total_tokens,
        usage.estimated_cost_usd,
        JSON.stringify(usage.tools_invoked ?? []),
        usage.status,
        usage.error_message,
        usage.visitor_ip_hash,
        now
      );
    return { ...usage, id, created_at: now };
  }

  async getChatbotSpendSummary(): Promise<{ todayUsd: number; monthUsd: number }> {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const monthPrefix = new Date().toISOString().slice(0, 7);
    const todayRow = this.db
      .prepare(
        "SELECT COALESCE(SUM(estimated_cost_usd), 0) AS total FROM chatbot_usage WHERE substr(created_at, 1, 10) = ?"
      )
      .get(todayPrefix) as { total: number };
    const monthRow = this.db
      .prepare(
        "SELECT COALESCE(SUM(estimated_cost_usd), 0) AS total FROM chatbot_usage WHERE substr(created_at, 1, 7) = ?"
      )
      .get(monthPrefix) as { total: number };
    return {
      todayUsd: Number(todayRow.total ?? 0),
      monthUsd: Number(monthRow.total ?? 0),
    };
  }

  async listChatbotConversations(limit = 30): Promise<ChatbotConversation[]> {
    const rows = this.db
      .prepare(
        "SELECT * FROM chatbot_conversations ORDER BY last_message_at DESC LIMIT ?"
      )
      .all(limit) as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      session_token: String(r.session_token),
      visitor_ip_hash: (r.visitor_ip_hash as string | null) ?? null,
      title: String(r.title),
      message_count: Number(r.message_count ?? 0),
      total_tokens: Number(r.total_tokens ?? 0),
      last_message_at: String(r.last_message_at),
      created_at: String(r.created_at),
      updated_at: String(r.updated_at),
    }));
  }

  async listChatbotUsage(limit = 50): Promise<ChatbotUsage[]> {
    const rows = this.db
      .prepare("SELECT * FROM chatbot_usage ORDER BY created_at DESC LIMIT ?")
      .all(limit) as SqlRow[];
    return rows.map((r) => ({
      id: String(r.id),
      conversation_id: (r.conversation_id as string | null) ?? null,
      model: String(r.model),
      prompt_tokens: Number(r.prompt_tokens ?? 0),
      completion_tokens: Number(r.completion_tokens ?? 0),
      total_tokens: Number(r.total_tokens ?? 0),
      estimated_cost_usd: Number(r.estimated_cost_usd ?? 0),
      tools_invoked: parseJson<string[]>(r.tools_invoked, []),
      status: r.status as ChatbotUsage["status"],
      error_message: (r.error_message as string | null) ?? null,
      visitor_ip_hash: (r.visitor_ip_hash as string | null) ?? null,
      created_at: String(r.created_at),
    }));
  }

  async recordAnalyticsEvent(
    event: Omit<SiteAnalyticsEvent, "id" | "created_at">
  ): Promise<void> {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO site_analytics (id, path, referrer, device_type, session_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run(
        crypto.randomUUID(),
        event.path,
        event.referrer,
        event.device_type,
        event.session_hash,
        now
      );
  }

  async getAnalyticsSummary(): Promise<AnalyticsDashboardSummary> {
    const since30d = new Date(Date.now() - 30 * 86400_000).toISOString();
    const viewsRow = this.db
      .prepare(
        "SELECT COUNT(*) as views, COUNT(DISTINCT session_hash) as sessions FROM site_analytics WHERE created_at >= ?"
      )
      .get(since30d) as { views: number; sessions: number };

    const projectsCount = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM projects WHERE status = 'published'")
        .get() as { c: number }
    ).c;
    const skillsCount = (
      this.db.prepare("SELECT COUNT(*) as c FROM skills").get() as { c: number }
    ).c;
    const pubsCount = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM publications WHERE status = 'published'")
        .get() as { c: number }
    ).c;
    const blogsCount = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM blog_posts WHERE status = 'published'")
        .get() as { c: number }
    ).c;
    const unreadMsgCount = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM contact_messages WHERE status = 'unread'")
        .get() as { c: number }
    ).c;
    const totalMsgCount = (
      this.db.prepare("SELECT COUNT(*) as c FROM contact_messages").get() as {
        c: number;
      }
    ).c;
    const convCount = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM chatbot_conversations")
        .get() as { c: number }
    ).c;
    const chatMsgCount = (
      this.db.prepare("SELECT COUNT(*) as c FROM chatbot_messages").get() as {
        c: number;
      }
    ).c;
    const tokensRow = this.db
      .prepare(
        "SELECT COALESCE(SUM(total_tokens), 0) as tokens FROM chatbot_usage WHERE created_at >= ?"
      )
      .get(since30d) as { tokens: number };
    const kbCount = (
      this.db
        .prepare("SELECT COUNT(*) as c FROM knowledge_documents WHERE is_active = 1")
        .get() as { c: number }
    ).c;

    const spend = await this.getChatbotSpendSummary();

    // Build 14-day time series strictly from real database records (0 when no traffic yet)
    const dailyMap = new Map<
      string,
      { date: string; views: number; chatRequests: number; tokens: number }
    >();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
      dailyMap.set(d, { date: d, views: 0, chatRequests: 0, tokens: 0 });
    }

    const viewDays = this.db
      .prepare(
        "SELECT substr(created_at, 1, 10) as d, COUNT(*) as c FROM site_analytics WHERE created_at >= ? GROUP BY d"
      )
      .all(since30d) as Array<{ d: string; c: number }>;
    for (const row of viewDays) {
      const bucket = dailyMap.get(row.d);
      if (bucket) bucket.views = Number(row.c);
    }

    const chatDays = this.db
      .prepare(
        "SELECT substr(created_at, 1, 10) as d, COUNT(*) as c, COALESCE(SUM(total_tokens), 0) as tok FROM chatbot_usage WHERE created_at >= ? GROUP BY d"
      )
      .all(since30d) as Array<{ d: string; c: number; tok: number }>;
    for (const row of chatDays) {
      const bucket = dailyMap.get(row.d);
      if (bucket) {
        bucket.chatRequests = Number(row.c);
        bucket.tokens = Number(row.tok);
      }
    }

    const topPages = (
      this.db
        .prepare(
          "SELECT path, COUNT(*) as views FROM site_analytics WHERE created_at >= ? GROUP BY path ORDER BY views DESC LIMIT 8"
        )
        .all(since30d) as Array<{ path: string; views: number }>
    ).map((r) => ({ path: r.path, views: Number(r.views) }));

    const deviceBreakdown = (
      this.db
        .prepare(
          "SELECT device_type as device, COUNT(*) as count FROM site_analytics WHERE created_at >= ? GROUP BY device_type ORDER BY count DESC"
        )
        .all(since30d) as Array<{ device: string; count: number }>
    ).map((r) => ({ device: r.device, count: Number(r.count) }));

    return {
      provider: "local",
      openAiConfigured: Boolean(process.env.OPENAI_API_KEY),
      totals: {
        pageViews30d: Number(viewsRow.views ?? 0),
        uniqueSessions30d: Number(viewsRow.sessions ?? 0),
        publishedProjects: projectsCount,
        totalSkills: skillsCount,
        publishedResearch: pubsCount + blogsCount,
        unreadMessages: unreadMsgCount,
        totalMessages: totalMsgCount,
        chatbotConversations: convCount,
        chatbotMessages: chatMsgCount,
        chatbotTokens30d: Number(tokensRow.tokens ?? 0),
        chatbotCostTodayUsd: spend.todayUsd,
        chatbotCostMonthUsd: spend.monthUsd,
        knowledgeChunks: kbCount,
      },
      dailyTraffic: Array.from(dailyMap.values()),
      topPages,
      deviceBreakdown,
      recentUsage: await this.listChatbotUsage(15),
      recentConversations: await this.listChatbotConversations(10),
    };
  }
}
