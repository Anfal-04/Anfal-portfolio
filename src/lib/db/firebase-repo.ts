import crypto from "node:crypto";
import type { PortfolioRepository } from "./repository";
import type { DocSnapLike, FirestoreLike } from "./firestore-types";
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

type Rec = Record<string, unknown>;

const C = {
  profile: "profile",
  settings: "site_settings",
  categories: "project_categories",
  projects: "projects",
  skills: "skills",
  experience: "experience",
  education: "education",
  achievements: "achievements",
  publications: "publications",
  blog: "blog_posts",
  social: "social_links",
  messages: "contact_messages",
  conversations: "chatbot_conversations",
  chatMessages: "chatbot_messages",
  usage: "chatbot_usage",
  analytics: "site_analytics",
  knowledge: "knowledge_documents",
  meta: "meta",
} as const;

const SEED_MARKER_ID = "seed-v1";

function clean<T extends Rec>(data: T): Rec {
  const out: Rec = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

function fromSnap<T>(snap: DocSnapLike): T {
  return { ...(snap.data() ?? {}), id: snap.id } as T;
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (!a.length || a.length !== b.length) return 0;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  const d = Math.sqrt(na) * Math.sqrt(nb);
  return d > 0 ? dot / d : 0;
}

function lexicalScore(query: string, docText: string): number {
  const tokens = Array.from(
    new Set(
      query
        .toLowerCase()
        .replace(/[^a-z0-9\s+#.-]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length > 1)
    )
  );
  if (!tokens.length) return 0;
  const hay = docText.toLowerCase();
  return tokens.filter((t) => hay.includes(t)).length / tokens.length;
}

const byOrder = <T extends { sort_order: number }>(a: T, b: T) =>
  a.sort_order - b.sort_order;

/**
 * Cloud Firestore backed repository (server-side, via the Admin SDK).
 *
 * Seeding is idempotent and never overwrites: documents are written with
 * `create()` (fails silently if the id exists) and a marker document makes sure
 * the seed runs at most once, so later deletions made in the admin dashboard are
 * never "restored" and existing data is never replaced.
 */
export class FirebaseRepository implements PortfolioRepository {
  public readonly provider = "firebase" as const;
  private seeding: Promise<void> | null = null;

  constructor(private readonly db: FirestoreLike) {}

  // ───────────────────────── infrastructure ─────────────────────────

  private ready(): Promise<void> {
    if (!this.seeding) {
      this.seeding = this.seedIfNeeded().catch((err) => {
        this.seeding = null; // retry on next request instead of caching failure
        throw err;
      });
    }
    return this.seeding;
  }

  private async createIfAbsent(col: string, id: string, data: Rec): Promise<void> {
    try {
      await this.db.collection(col).doc(id).create(clean(data));
    } catch (err) {
      const code = (err as { code?: number | string }).code;
      // gRPC ALREADY_EXISTS = 6
      if (code === 6 || code === "already-exists" || code === "ALREADY_EXISTS") return;
      throw err;
    }
  }

  private async seedIfNeeded(): Promise<void> {
    const marker = await this.db.collection(C.meta).doc(SEED_MARKER_ID).get();
    if (marker.exists) return;

    const jobs: Array<Promise<void>> = [];
    const put = (col: string, items: Array<{ id: string }>) => {
      for (const item of items) jobs.push(this.createIfAbsent(col, item.id, item as unknown as Rec));
    };
    put(C.profile, [SEED_PROFILE]);
    put(C.settings, [SEED_SETTINGS]);
    put(C.categories, SEED_CATEGORIES);
    put(
      C.projects,
      SEED_PROJECTS.map((p) => {
        const { category: _category, ...rest } = p as Project & { category?: unknown };
        void _category;
        return rest as { id: string };
      })
    );
    put(C.skills, SEED_SKILLS);
    put(C.experience, SEED_EXPERIENCE);
    put(C.education, SEED_EDUCATION);
    put(C.achievements, SEED_ACHIEVEMENTS);
    put(C.publications, SEED_PUBLICATIONS);
    put(C.blog, SEED_BLOG_POSTS);
    put(C.social, SEED_SOCIAL_LINKS);

    const now = new Date().toISOString();
    const knowledge = (id: string, title: string, type: KnowledgeDocument["source_type"], ref: string | null, content: string) =>
      this.createIfAbsent(C.knowledge, id, {
        title,
        source_type: type,
        source_ref_id: ref,
        content,
        chunk_index: 0,
        embedding: null,
        metadata: { auto_synced: true },
        is_active: true,
        created_at: now,
        updated_at: now,
      });
    const p = SEED_PROFILE;
    jobs.push(
      knowledge(
        "auto-profile",
        `Profile & CV — ${p.full_name}`,
        "cv",
        p.id,
        `${p.full_name} — ${p.headline}. ${p.full_bio} Location: ${p.location}. Email: ${p.contact_email}. Availability: ${p.availability_text}.`
      )
    );
    for (const pr of SEED_PROJECTS) {
      jobs.push(
        knowledge(
          `auto-project-${pr.id}`,
          `Project: ${pr.title}`,
          "project",
          pr.id,
          `${pr.title}\n${pr.summary}\nStack: ${pr.tech_stack.join(", ")}\n${pr.description}`
        )
      );
    }

    await Promise.all(jobs);
    await this.createIfAbsent(C.meta, SEED_MARKER_ID, { seeded_at: now });
  }

  private async list<T>(col: string): Promise<T[]> {
    await this.ready();
    const snap = await this.db.collection(col).get();
    return snap.docs.map((d) => fromSnap<T>(d));
  }

  private async get<T>(col: string, id: string): Promise<T | null> {
    await this.ready();
    const snap = await this.db.collection(col).doc(id).get();
    return snap.exists ? fromSnap<T>(snap) : null;
  }

  private async add<T extends { id: string }>(
    col: string,
    data: Rec,
    withTimestamps = true,
    id: string = crypto.randomUUID()
  ): Promise<T> {
    await this.ready();
    const now = new Date().toISOString();
    const doc = clean(withTimestamps ? { ...data, created_at: now, updated_at: now } : data);
    await this.db.collection(col).doc(id).create(doc);
    return { ...doc, id } as unknown as T;
  }

  private async patch<T>(col: string, id: string, data: Rec, label: string): Promise<T> {
    await this.ready();
    const ref = this.db.collection(col).doc(id);
    const existing = await ref.get();
    if (!existing.exists) throw new Error(`${label} not found`);
    const update = clean({ ...data, updated_at: new Date().toISOString() });
    delete update.id;
    delete update.created_at;
    await ref.update(update);
    return { ...(existing.data() ?? {}), ...update, id } as T;
  }

  private async remove(col: string, id: string): Promise<void> {
    await this.ready();
    await this.db.collection(col).doc(id).delete();
  }

  // ───────────────────────── snapshot & profile ─────────────────────────

  async getPublicPortfolioSnapshot(): Promise<PortfolioSnapshot> {
    const [profile, categories, projects, skills, experience, education, achievements, publications, blogPosts, socialLinks, settings] =
      await Promise.all([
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
    return { profile, categories, projects, skills, experience, education, achievements, publications, blogPosts, socialLinks, settings };
  }

  async getProfile(): Promise<Profile> {
    return (await this.get<Profile>(C.profile, SEED_PROFILE.id)) ?? { ...SEED_PROFILE };
  }

  async updateProfile(data: Partial<Omit<Profile, "id" | "updated_at">>): Promise<Profile> {
    return this.patch<Profile>(C.profile, SEED_PROFILE.id, data, "Profile");
  }

  // ───────────────────────── categories & projects ─────────────────────────

  async listCategories(): Promise<ProjectCategory[]> {
    return (await this.list<ProjectCategory>(C.categories)).sort(byOrder);
  }
  async createCategory(data: Omit<ProjectCategory, "id" | "created_at" | "updated_at">) {
    return this.add<ProjectCategory>(C.categories, data);
  }
  async updateCategory(id: string, data: Partial<Omit<ProjectCategory, "id" | "created_at" | "updated_at">>) {
    return this.patch<ProjectCategory>(C.categories, id, data, "Category");
  }
  async deleteCategory(id: string) {
    await this.remove(C.categories, id);
  }

  private hydrate(p: Project, cats: ProjectCategory[]): Project {
    return { ...p, category: cats.find((c) => c.id === p.category_id) ?? null };
  }

  async listProjects(includeAll = false): Promise<Project[]> {
    const [projects, cats] = await Promise.all([this.list<Project>(C.projects), this.listCategories()]);
    return projects
      .filter((p) => includeAll || p.status === "published")
      .sort((a, b) => Number(b.featured) - Number(a.featured) || a.sort_order - b.sort_order)
      .map((p) => this.hydrate(p, cats));
  }

  async getProjectBySlug(slug: string, incrementView = false): Promise<Project | null> {
    await this.ready();
    const snap = await this.db.collection(C.projects).where("slug", "==", slug).limit(1).get();
    const doc = snap.docs[0];
    if (!doc) return null;
    let project = fromSnap<Project>(doc);
    if (incrementView) {
      const view_count = (project.view_count ?? 0) + 1;
      await this.db.collection(C.projects).doc(doc.id).update({ view_count });
      project = { ...project, view_count };
    }
    return this.hydrate(project, await this.listCategories());
  }

  async getProjectById(id: string): Promise<Project | null> {
    const p = await this.get<Project>(C.projects, id);
    return p ? this.hydrate(p, await this.listCategories()) : null;
  }

  async createProject(data: Omit<Project, "id" | "category" | "view_count" | "created_at" | "updated_at">) {
    const created = await this.add<Project>(C.projects, { ...data, view_count: 0 });
    return this.hydrate(created, await this.listCategories());
  }

  async updateProject(id: string, data: Partial<Omit<Project, "id" | "category" | "created_at" | "updated_at">>) {
    const updated = await this.patch<Project>(C.projects, id, data, "Project");
    return this.hydrate(updated, await this.listCategories());
  }

  async deleteProject(id: string) {
    await this.remove(C.projects, id);
  }

  // ───────────────────────── skills / experience / education / achievements ─────────────────────────

  async listSkills(): Promise<Skill[]> {
    return (await this.list<Skill>(C.skills)).sort(byOrder);
  }
  async createSkill(data: Omit<Skill, "id" | "created_at" | "updated_at">) {
    return this.add<Skill>(C.skills, data);
  }
  async updateSkill(id: string, data: Partial<Omit<Skill, "id" | "created_at" | "updated_at">>) {
    return this.patch<Skill>(C.skills, id, data, "Skill");
  }
  async deleteSkill(id: string) {
    await this.remove(C.skills, id);
  }

  async listExperience(): Promise<Experience[]> {
    return (await this.list<Experience>(C.experience)).sort(byOrder);
  }
  async createExperience(data: Omit<Experience, "id" | "created_at" | "updated_at">) {
    return this.add<Experience>(C.experience, data);
  }
  async updateExperience(id: string, data: Partial<Omit<Experience, "id" | "created_at" | "updated_at">>) {
    return this.patch<Experience>(C.experience, id, data, "Experience");
  }
  async deleteExperience(id: string) {
    await this.remove(C.experience, id);
  }

  async listEducation(): Promise<Education[]> {
    return (await this.list<Education>(C.education)).sort(byOrder);
  }
  async createEducation(data: Omit<Education, "id" | "created_at" | "updated_at">) {
    return this.add<Education>(C.education, data);
  }
  async updateEducation(id: string, data: Partial<Omit<Education, "id" | "created_at" | "updated_at">>) {
    return this.patch<Education>(C.education, id, data, "Education");
  }
  async deleteEducation(id: string) {
    await this.remove(C.education, id);
  }

  async listAchievements(): Promise<Achievement[]> {
    return (await this.list<Achievement>(C.achievements)).sort(byOrder);
  }
  async createAchievement(data: Omit<Achievement, "id" | "created_at" | "updated_at">) {
    return this.add<Achievement>(C.achievements, data);
  }
  async updateAchievement(id: string, data: Partial<Omit<Achievement, "id" | "created_at" | "updated_at">>) {
    return this.patch<Achievement>(C.achievements, id, data, "Achievement");
  }
  async deleteAchievement(id: string) {
    await this.remove(C.achievements, id);
  }

  // ───────────────────────── publications & blog ─────────────────────────

  async listPublications(includeAll = false): Promise<Publication[]> {
    return (await this.list<Publication>(C.publications))
      .filter((p) => includeAll || p.status === "published")
      .sort((a, b) => (b.published_date ?? "").localeCompare(a.published_date ?? ""));
  }
  async createPublication(data: Omit<Publication, "id" | "created_at" | "updated_at">) {
    return this.add<Publication>(C.publications, data);
  }
  async updatePublication(id: string, data: Partial<Omit<Publication, "id" | "created_at" | "updated_at">>) {
    return this.patch<Publication>(C.publications, id, data, "Publication");
  }
  async deletePublication(id: string) {
    await this.remove(C.publications, id);
  }

  async listBlogPosts(includeAll = false): Promise<BlogPost[]> {
    return (await this.list<BlogPost>(C.blog))
      .filter((b) => includeAll || b.status === "published")
      .sort((a, b) => (b.published_at ?? b.created_at ?? "").localeCompare(a.published_at ?? a.created_at ?? ""));
  }
  async getBlogPostBySlug(slug: string, incrementView = false): Promise<BlogPost | null> {
    await this.ready();
    const snap = await this.db.collection(C.blog).where("slug", "==", slug).limit(1).get();
    const doc = snap.docs[0];
    if (!doc) return null;
    const post = fromSnap<BlogPost>(doc);
    if (!incrementView) return post;
    const view_count = (post.view_count ?? 0) + 1;
    await this.db.collection(C.blog).doc(doc.id).update({ view_count });
    return { ...post, view_count };
  }
  async createBlogPost(data: Omit<BlogPost, "id" | "view_count" | "created_at" | "updated_at">) {
    return this.add<BlogPost>(C.blog, { ...data, view_count: 0 });
  }
  async updateBlogPost(id: string, data: Partial<Omit<BlogPost, "id" | "created_at" | "updated_at">>) {
    return this.patch<BlogPost>(C.blog, id, data, "Blog post");
  }
  async deleteBlogPost(id: string) {
    await this.remove(C.blog, id);
  }

  // ───────────────────────── social links ─────────────────────────

  async listSocialLinks(includeHidden = false): Promise<SocialLink[]> {
    return (await this.list<SocialLink>(C.social))
      .filter((s) => includeHidden || s.is_visible)
      .sort(byOrder);
  }
  async createSocialLink(data: Omit<SocialLink, "id" | "created_at" | "updated_at">) {
    return this.add<SocialLink>(C.social, data);
  }
  async updateSocialLink(id: string, data: Partial<Omit<SocialLink, "id" | "created_at" | "updated_at">>) {
    return this.patch<SocialLink>(C.social, id, data, "Social link");
  }
  async deleteSocialLink(id: string) {
    await this.remove(C.social, id);
  }

  // ───────────────────────── contact messages ─────────────────────────

  async listContactMessages(): Promise<ContactMessage[]> {
    return (await this.list<ContactMessage>(C.messages)).sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    );
  }
  async createContactMessage(
    data: Omit<ContactMessage, "id" | "status" | "admin_notes" | "created_at" | "updated_at">
  ) {
    return this.add<ContactMessage>(C.messages, { ...data, status: "unread", admin_notes: null });
  }
  async updateContactMessage(id: string, data: Partial<Pick<ContactMessage, "status" | "admin_notes">>) {
    return this.patch<ContactMessage>(C.messages, id, data, "Message");
  }
  async deleteContactMessage(id: string) {
    await this.remove(C.messages, id);
  }

  // ───────────────────────── site settings ─────────────────────────

  async getSiteSettings(): Promise<SiteSettings> {
    return (await this.get<SiteSettings>(C.settings, SEED_SETTINGS.id)) ?? { ...SEED_SETTINGS };
  }
  async updateSiteSettings(data: Partial<Omit<SiteSettings, "id" | "updated_at">>): Promise<SiteSettings> {
    return this.patch<SiteSettings>(C.settings, SEED_SETTINGS.id, data, "Site settings");
  }

  // ───────────────────────── admin users (Firebase Auth owns identities) ─────────────────────────

  async findAdminByEmail(): Promise<AdminUser | null> {
    return null;
  }
  async findAdminByAuthUserId(): Promise<AdminUser | null> {
    return null;
  }
  async findAdminById(): Promise<AdminUser | null> {
    return null;
  }
  async updateAdminLastLogin(): Promise<void> {}

  // ───────────────────────── knowledge base ─────────────────────────

  async listKnowledgeDocuments(): Promise<KnowledgeDocument[]> {
    return (await this.list<KnowledgeDocument>(C.knowledge)).sort((a, b) =>
      (b.created_at ?? "").localeCompare(a.created_at ?? "")
    );
  }
  async createKnowledgeDocument(data: Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">) {
    return this.add<KnowledgeDocument>(C.knowledge, data);
  }
  async deleteKnowledgeDocument(id: string) {
    await this.remove(C.knowledge, id);
  }
  async replaceAutoKnowledgeDocuments(
    docs: Array<Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">>
  ): Promise<number> {
    const existing = await this.list<KnowledgeDocument>(C.knowledge);
    await Promise.all(
      existing.filter((d) => d.source_type !== "custom").map((d) => this.remove(C.knowledge, d.id))
    );
    await Promise.all(docs.map((d) => this.add<KnowledgeDocument>(C.knowledge, d as unknown as Rec)));
    return docs.length;
  }
  async searchKnowledgeDocuments(
    queryText: string,
    queryEmbedding: number[] | null,
    topK = 5
  ): Promise<RagRetrievalHit[]> {
    const docs = await this.list<KnowledgeDocument>(C.knowledge);
    return docs
      .filter((d) => d.is_active)
      .map((doc) => {
        const vec = queryEmbedding && doc.embedding ? cosineSimilarity(queryEmbedding, doc.embedding) : 0;
        const lex = lexicalScore(queryText, `${doc.title} ${doc.content}`);
        const score = queryEmbedding && doc.embedding ? vec * 0.72 + lex * 0.28 : lex;
        return {
          id: doc.id,
          title: doc.title,
          source_type: doc.source_type,
          content: doc.content,
          score: Number(score.toFixed(4)),
        };
      })
      .filter((r) => r.score > 0.05)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  // ───────────────────────── chatbot ─────────────────────────

  async getConversationByToken(sessionToken: string): Promise<ChatbotConversation | null> {
    await this.ready();
    const snap = await this.db.collection(C.conversations).where("session_token", "==", sessionToken).limit(1).get();
    return snap.docs[0] ? fromSnap<ChatbotConversation>(snap.docs[0]) : null;
  }

  async getOrCreateConversation(sessionToken: string, visitorIpHash: string | null, initialTitle = "Portfolio Inquiry") {
    const existing = await this.getConversationByToken(sessionToken);
    if (existing) return existing;
    const now = new Date().toISOString();
    return this.add<ChatbotConversation>(C.conversations, {
      session_token: sessionToken,
      visitor_ip_hash: visitorIpHash,
      title: initialTitle.slice(0, 90),
      message_count: 0,
      total_tokens: 0,
      last_message_at: now,
    });
  }

  async getConversationMessages(conversationId: string, limit = 30): Promise<ChatbotMessage[]> {
    await this.ready();
    const snap = await this.db.collection(C.chatMessages).where("conversation_id", "==", conversationId).get();
    return snap.docs
      .map((d) => fromSnap<ChatbotMessage>(d))
      .sort((a, b) => a.created_at.localeCompare(b.created_at))
      .slice(-limit);
  }

  async addChatbotMessage(msg: Omit<ChatbotMessage, "id" | "created_at">): Promise<ChatbotMessage> {
    const now = new Date().toISOString();
    const created = await this.add<ChatbotMessage>(
      C.chatMessages,
      { ...(msg as unknown as Rec), created_at: now },
      false
    );
    const convRef = this.db.collection(C.conversations).doc(msg.conversation_id);
    const conv = await convRef.get();
    if (conv.exists) {
      const c = conv.data() as unknown as ChatbotConversation;
      await convRef.update({
        message_count: (c.message_count ?? 0) + 1,
        total_tokens: (c.total_tokens ?? 0) + msg.prompt_tokens + msg.completion_tokens,
        last_message_at: now,
        updated_at: now,
      });
    }
    return created;
  }

  async recordChatbotUsage(usage: Omit<ChatbotUsage, "id" | "created_at">): Promise<ChatbotUsage> {
    const created = await this.add<ChatbotUsage>(C.usage, { ...usage, created_at: new Date().toISOString() }, false);
    return created;
  }

  async getChatbotSpendSummary(): Promise<{ todayUsd: number; monthUsd: number }> {
    await this.ready();
    const monthPrefix = new Date().toISOString().slice(0, 7);
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const snap = await this.db.collection(C.usage).where("created_at", ">=", `${monthPrefix}-01`).get();
    let todayUsd = 0;
    let monthUsd = 0;
    for (const d of snap.docs) {
      const u = d.data() as unknown as ChatbotUsage;
      monthUsd += u.estimated_cost_usd ?? 0;
      if ((u.created_at ?? "").startsWith(todayPrefix)) todayUsd += u.estimated_cost_usd ?? 0;
    }
    return { todayUsd, monthUsd };
  }

  async listChatbotConversations(limit = 30): Promise<ChatbotConversation[]> {
    await this.ready();
    const snap = await this.db.collection(C.conversations).orderBy("last_message_at", "desc").limit(limit).get();
    return snap.docs.map((d) => fromSnap<ChatbotConversation>(d));
  }

  async listChatbotUsage(limit = 50): Promise<ChatbotUsage[]> {
    await this.ready();
    const snap = await this.db.collection(C.usage).orderBy("created_at", "desc").limit(limit).get();
    return snap.docs.map((d) => fromSnap<ChatbotUsage>(d));
  }

  // ───────────────────────── analytics ─────────────────────────

  async recordAnalyticsEvent(event: Omit<SiteAnalyticsEvent, "id" | "created_at">): Promise<void> {
    await this.add<SiteAnalyticsEvent>(C.analytics, { ...event, created_at: new Date().toISOString() }, false);
  }

  async getAnalyticsSummary(): Promise<AnalyticsDashboardSummary> {
    await this.ready();
    const since = new Date(Date.now() - 30 * 86400_000).toISOString();
    const [spend, analyticsSnap, usage, conversations, chatMsgs, projects, skills, pubs, posts, messages, knowledge] =
      await Promise.all([
        this.getChatbotSpendSummary(),
        this.db.collection(C.analytics).where("created_at", ">=", since).get(),
        this.db.collection(C.usage).where("created_at", ">=", since).get(),
        this.list<ChatbotConversation>(C.conversations),
        this.list<ChatbotMessage>(C.chatMessages),
        this.listProjects(true),
        this.listSkills(),
        this.listPublications(false),
        this.listBlogPosts(false),
        this.listContactMessages(),
        this.list<KnowledgeDocument>(C.knowledge),
      ]);

    const events = analyticsSnap.docs.map((d) => d.data() as unknown as SiteAnalyticsEvent);
    const usageRows = usage.docs.map((d) => fromSnap<ChatbotUsage>(d));

    const dailyMap = new Map<string, { date: string; views: number; chatRequests: number; tokens: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
      dailyMap.set(d, { date: d, views: 0, chatRequests: 0, tokens: 0 });
    }
    const pageCounts = new Map<string, number>();
    const deviceCounts = new Map<string, number>();
    for (const a of events) {
      const bucket = dailyMap.get(a.created_at.slice(0, 10));
      if (bucket) bucket.views += 1;
      pageCounts.set(a.path, (pageCounts.get(a.path) ?? 0) + 1);
      deviceCounts.set(a.device_type, (deviceCounts.get(a.device_type) ?? 0) + 1);
    }
    for (const u of usageRows) {
      const bucket = dailyMap.get(u.created_at.slice(0, 10));
      if (bucket) {
        bucket.chatRequests += 1;
        bucket.tokens += u.total_tokens;
      }
    }

    return {
      provider: "firebase",
      openAiConfigured: Boolean(process.env.OPENAI_API_KEY),
      totals: {
        pageViews30d: events.length,
        uniqueSessions30d: new Set(events.map((a) => a.session_hash)).size,
        publishedProjects: projects.filter((p) => p.status === "published").length,
        totalSkills: skills.length,
        publishedResearch: pubs.length + posts.length,
        unreadMessages: messages.filter((m) => m.status === "unread").length,
        totalMessages: messages.length,
        chatbotConversations: conversations.length,
        chatbotMessages: chatMsgs.length,
        chatbotTokens30d: usageRows.reduce((acc, u) => acc + u.total_tokens, 0),
        chatbotCostTodayUsd: spend.todayUsd,
        chatbotCostMonthUsd: spend.monthUsd,
        knowledgeChunks: knowledge.filter((k) => k.is_active).length,
      },
      dailyTraffic: Array.from(dailyMap.values()),
      topPages: Array.from(pageCounts.entries())
        .map(([path, views]) => ({ path, views }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 8),
      deviceBreakdown: Array.from(deviceCounts.entries()).map(([device, count]) => ({ device, count })),
      recentUsage: usageRows.sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, 15),
      recentConversations: conversations.sort((a, b) => b.last_message_at.localeCompare(a.last_message_at)).slice(0, 10),
    };
  }
}
