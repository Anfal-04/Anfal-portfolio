import crypto from "node:crypto";
import type { PortfolioRepository } from "./repository";
import { hashPasswordScrypt } from "@/lib/auth/password";
import { stableAdminId } from "./local-sqlite";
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

/**
 * Pure TypeScript serverless-safe repository used automatically when Supabase
 * is not configured and the runtime lacks node:sqlite or writable disk (e.g. Vercel Node 20/22).
 */
export class MemoryRepository implements PortfolioRepository {
  public readonly provider = "local" as const;

  private profile: Profile = structuredClone(SEED_PROFILE);
  private settings: SiteSettings = structuredClone(SEED_SETTINGS);
  private categories: ProjectCategory[] = structuredClone(SEED_CATEGORIES);
  private projects: Project[] = structuredClone(SEED_PROJECTS);
  private skills: Skill[] = structuredClone(SEED_SKILLS);
  private experience: Experience[] = structuredClone(SEED_EXPERIENCE);
  private education: Education[] = structuredClone(SEED_EDUCATION);
  private achievements: Achievement[] = structuredClone(SEED_ACHIEVEMENTS);
  private publications: Publication[] = structuredClone(SEED_PUBLICATIONS);
  private blogPosts: BlogPost[] = structuredClone(SEED_BLOG_POSTS);
  private socialLinks: SocialLink[] = structuredClone(SEED_SOCIAL_LINKS);
  private messages: ContactMessage[] = [];
  private conversations: ChatbotConversation[] = [];
  private chatMessages: ChatbotMessage[] = [];
  private usage: ChatbotUsage[] = [];
  private analytics: SiteAnalyticsEvent[] = [];
  private knowledgeDocs: KnowledgeDocument[] = [];
  private admins: AdminUser[] = [];

  constructor() {
    const now = new Date().toISOString();
    const email = (
      process.env.INITIAL_ADMIN_EMAIL || "alianfal955@gmail.com"
    ).toLowerCase();
    const password = process.env.INITIAL_ADMIN_PASSWORD;

    if (password) {
      this.admins.push({
        id: stableAdminId(email),
        auth_user_id: null,
        email,
        full_name: this.profile.full_name,
        role: "super_admin",
        password_hash: hashPasswordScrypt(password),
        is_active: true,
        last_login_at: null,
        created_at: now,
        updated_at: now,
      });
    }

    // Seed initial RAG knowledge documents from profile, projects & certificates
    this.knowledgeDocs = [
      {
        id: crypto.randomUUID(),
        title: `Profile & CV — ${this.profile.full_name}`,
        source_type: "cv",
        source_ref_id: this.profile.id,
        content: `${this.profile.full_name} — ${this.profile.headline}. ${this.profile.full_bio} Location: ${this.profile.location}. Email: ${this.profile.contact_email}. Phone: ${this.profile.phone ?? ""}. Availability: ${this.profile.availability_text}.`,
        chunk_index: 0,
        embedding: null,
        metadata: { auto_synced: true },
        is_active: true,
        created_at: now,
        updated_at: now,
      },
      ...this.projects.map((pr) => ({
        id: crypto.randomUUID(),
        title: `Project: ${pr.title}`,
        source_type: "project" as const,
        source_ref_id: pr.id,
        content: `${pr.title}\n${pr.summary}\nStack: ${pr.tech_stack.join(", ")}\n${pr.description}`,
        chunk_index: 0,
        embedding: null,
        metadata: { auto_synced: true },
        is_active: true,
        created_at: now,
        updated_at: now,
      })),
      {
        id: crypto.randomUUID(),
        title: `${this.profile.full_name} — Verified Certificates`,
        source_type: "cv",
        source_ref_id: null,
        content: this.achievements
          .map((a) => `- ${a.title} (${a.issuer}): ${a.description}`)
          .join("\n"),
        chunk_index: 0,
        embedding: null,
        metadata: { auto_synced: true },
        is_active: true,
        created_at: now,
        updated_at: now,
      },
    ];
  }

  private hydrateProject(p: Project): Project {
    const cat = this.categories.find((c) => c.id === p.category_id) ?? null;
    return { ...p, category: cat };
  }

  async getPublicPortfolioSnapshot(): Promise<PortfolioSnapshot> {
    return {
      profile: await this.getProfile(),
      categories: await this.listCategories(),
      projects: await this.listProjects(false),
      skills: await this.listSkills(),
      experience: await this.listExperience(),
      education: await this.listEducation(),
      achievements: await this.listAchievements(),
      publications: await this.listPublications(false),
      blogPosts: await this.listBlogPosts(false),
      socialLinks: await this.listSocialLinks(false),
      settings: await this.getSiteSettings(),
    };
  }

  async getProfile(): Promise<Profile> {
    return { ...this.profile };
  }

  async updateProfile(data: Partial<Omit<Profile, "id" | "updated_at">>): Promise<Profile> {
    this.profile = { ...this.profile, ...data, updated_at: new Date().toISOString() };
    return { ...this.profile };
  }

  async listCategories(): Promise<ProjectCategory[]> {
    return [...this.categories].sort((a, b) => a.sort_order - b.sort_order);
  }

  async createCategory(data: Omit<ProjectCategory, "id" | "created_at" | "updated_at">): Promise<ProjectCategory> {
    const now = new Date().toISOString();
    const item: ProjectCategory = { ...data, id: crypto.randomUUID(), created_at: now, updated_at: now };
    this.categories.push(item);
    return item;
  }

  async updateCategory(id: string, data: Partial<Omit<ProjectCategory, "id" | "created_at" | "updated_at">>): Promise<ProjectCategory> {
    const idx = this.categories.findIndex((c) => c.id === id);
    if (idx === -1) throw new Error("Category not found");
    this.categories[idx] = { ...this.categories[idx], ...data, updated_at: new Date().toISOString() };
    return this.categories[idx];
  }

  async deleteCategory(id: string): Promise<void> {
    this.categories = this.categories.filter((c) => c.id !== id);
  }

  async listProjects(includeAll = false): Promise<Project[]> {
    return this.projects
      .filter((p) => includeAll || p.status === "published")
      .sort((a, b) => Number(b.featured) - Number(a.featured) || a.sort_order - b.sort_order)
      .map((p) => this.hydrateProject(p));
  }

  async getProjectBySlug(slug: string, incrementView = false): Promise<Project | null> {
    const found = this.projects.find((p) => p.slug === slug);
    if (!found) return null;
    if (incrementView) found.view_count += 1;
    return this.hydrateProject(found);
  }

  async getProjectById(id: string): Promise<Project | null> {
    const found = this.projects.find((p) => p.id === id);
    return found ? this.hydrateProject(found) : null;
  }

  async createProject(data: Omit<Project, "id" | "category" | "view_count" | "created_at" | "updated_at">): Promise<Project> {
    const now = new Date().toISOString();
    const item: Project = { ...data, id: crypto.randomUUID(), view_count: 0, created_at: now, updated_at: now };
    this.projects.push(item);
    return this.hydrateProject(item);
  }

  async updateProject(id: string, data: Partial<Omit<Project, "id" | "category" | "created_at" | "updated_at">>): Promise<Project> {
    const idx = this.projects.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error("Project not found");
    this.projects[idx] = { ...this.projects[idx], ...data, updated_at: new Date().toISOString() };
    return this.hydrateProject(this.projects[idx]);
  }

  async deleteProject(id: string): Promise<void> {
    this.projects = this.projects.filter((p) => p.id !== id);
  }

  async listSkills(): Promise<Skill[]> {
    return [...this.skills].sort((a, b) => a.sort_order - b.sort_order);
  }

  async createSkill(data: Omit<Skill, "id" | "created_at" | "updated_at">): Promise<Skill> {
    const now = new Date().toISOString();
    const item: Skill = { ...data, id: crypto.randomUUID(), created_at: now, updated_at: now };
    this.skills.push(item);
    return item;
  }

  async updateSkill(id: string, data: Partial<Omit<Skill, "id" | "created_at" | "updated_at">>): Promise<Skill> {
    const idx = this.skills.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error("Skill not found");
    this.skills[idx] = { ...this.skills[idx], ...data, updated_at: new Date().toISOString() };
    return this.skills[idx];
  }

  async deleteSkill(id: string): Promise<void> {
    this.skills = this.skills.filter((s) => s.id !== id);
  }

  async listExperience(): Promise<Experience[]> {
    return [...this.experience].sort((a, b) => a.sort_order - b.sort_order);
  }

  async createExperience(data: Omit<Experience, "id" | "created_at" | "updated_at">): Promise<Experience> {
    const now = new Date().toISOString();
    const item: Experience = { ...data, id: crypto.randomUUID(), created_at: now, updated_at: now };
    this.experience.push(item);
    return item;
  }

  async updateExperience(id: string, data: Partial<Omit<Experience, "id" | "created_at" | "updated_at">>): Promise<Experience> {
    const idx = this.experience.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error("Experience not found");
    this.experience[idx] = { ...this.experience[idx], ...data, updated_at: new Date().toISOString() };
    return this.experience[idx];
  }

  async deleteExperience(id: string): Promise<void> {
    this.experience = this.experience.filter((e) => e.id !== id);
  }

  async listEducation(): Promise<Education[]> {
    return [...this.education].sort((a, b) => a.sort_order - b.sort_order);
  }

  async createEducation(data: Omit<Education, "id" | "created_at" | "updated_at">): Promise<Education> {
    const now = new Date().toISOString();
    const item: Education = { ...data, id: crypto.randomUUID(), created_at: now, updated_at: now };
    this.education.push(item);
    return item;
  }

  async updateEducation(id: string, data: Partial<Omit<Education, "id" | "created_at" | "updated_at">>): Promise<Education> {
    const idx = this.education.findIndex((e) => e.id === id);
    if (idx === -1) throw new Error("Education not found");
    this.education[idx] = { ...this.education[idx], ...data, updated_at: new Date().toISOString() };
    return this.education[idx];
  }

  async deleteEducation(id: string): Promise<void> {
    this.education = this.education.filter((e) => e.id !== id);
  }

  async listAchievements(): Promise<Achievement[]> {
    return [...this.achievements].sort((a, b) => a.sort_order - b.sort_order);
  }

  async createAchievement(data: Omit<Achievement, "id" | "created_at" | "updated_at">): Promise<Achievement> {
    const now = new Date().toISOString();
    const item: Achievement = { ...data, id: crypto.randomUUID(), created_at: now, updated_at: now };
    this.achievements.push(item);
    return item;
  }

  async updateAchievement(id: string, data: Partial<Omit<Achievement, "id" | "created_at" | "updated_at">>): Promise<Achievement> {
    const idx = this.achievements.findIndex((a) => a.id === id);
    if (idx === -1) throw new Error("Achievement not found");
    this.achievements[idx] = { ...this.achievements[idx], ...data, updated_at: new Date().toISOString() };
    return this.achievements[idx];
  }

  async deleteAchievement(id: string): Promise<void> {
    this.achievements = this.achievements.filter((a) => a.id !== id);
  }

  async listPublications(includeAll = false): Promise<Publication[]> {
    return this.publications.filter((p) => includeAll || p.status === "published");
  }

  async createPublication(data: Omit<Publication, "id" | "created_at" | "updated_at">): Promise<Publication> {
    const now = new Date().toISOString();
    const item: Publication = { ...data, id: crypto.randomUUID(), created_at: now, updated_at: now };
    this.publications.push(item);
    return item;
  }

  async updatePublication(id: string, data: Partial<Omit<Publication, "id" | "created_at" | "updated_at">>): Promise<Publication> {
    const idx = this.publications.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error("Publication not found");
    this.publications[idx] = { ...this.publications[idx], ...data, updated_at: new Date().toISOString() };
    return this.publications[idx];
  }

  async deletePublication(id: string): Promise<void> {
    this.publications = this.publications.filter((p) => p.id !== id);
  }

  async listBlogPosts(includeAll = false): Promise<BlogPost[]> {
    return this.blogPosts.filter((b) => includeAll || b.status === "published");
  }

  async getBlogPostBySlug(slug: string, incrementView = false): Promise<BlogPost | null> {
    const found = this.blogPosts.find((b) => b.slug === slug);
    if (!found) return null;
    if (incrementView) found.view_count += 1;
    return { ...found };
  }

  async createBlogPost(data: Omit<BlogPost, "id" | "view_count" | "created_at" | "updated_at">): Promise<BlogPost> {
    const now = new Date().toISOString();
    const item: BlogPost = { ...data, id: crypto.randomUUID(), view_count: 0, created_at: now, updated_at: now };
    this.blogPosts.push(item);
    return item;
  }

  async updateBlogPost(id: string, data: Partial<Omit<BlogPost, "id" | "created_at" | "updated_at">>): Promise<BlogPost> {
    const idx = this.blogPosts.findIndex((b) => b.id === id);
    if (idx === -1) throw new Error("Blog post not found");
    this.blogPosts[idx] = { ...this.blogPosts[idx], ...data, updated_at: new Date().toISOString() };
    return this.blogPosts[idx];
  }

  async deleteBlogPost(id: string): Promise<void> {
    this.blogPosts = this.blogPosts.filter((b) => b.id !== id);
  }

  async listSocialLinks(includeHidden = false): Promise<SocialLink[]> {
    return this.socialLinks
      .filter((s) => includeHidden || s.is_visible)
      .sort((a, b) => a.sort_order - b.sort_order);
  }

  async createSocialLink(data: Omit<SocialLink, "id" | "created_at" | "updated_at">): Promise<SocialLink> {
    const now = new Date().toISOString();
    const item: SocialLink = { ...data, id: crypto.randomUUID(), created_at: now, updated_at: now };
    this.socialLinks.push(item);
    return item;
  }

  async updateSocialLink(id: string, data: Partial<Omit<SocialLink, "id" | "created_at" | "updated_at">>): Promise<SocialLink> {
    const idx = this.socialLinks.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error("Social link not found");
    this.socialLinks[idx] = { ...this.socialLinks[idx], ...data, updated_at: new Date().toISOString() };
    return this.socialLinks[idx];
  }

  async deleteSocialLink(id: string): Promise<void> {
    this.socialLinks = this.socialLinks.filter((s) => s.id !== id);
  }

  async listContactMessages(): Promise<ContactMessage[]> {
    return [...this.messages];
  }

  async createContactMessage(
    data: Omit<ContactMessage, "id" | "status" | "admin_notes" | "created_at" | "updated_at">
  ): Promise<ContactMessage> {
    const now = new Date().toISOString();
    const item: ContactMessage = {
      ...data,
      id: crypto.randomUUID(),
      status: "unread",
      admin_notes: null,
      created_at: now,
      updated_at: now,
    };
    this.messages.unshift(item);
    return item;
  }

  async updateContactMessage(
    id: string,
    data: Partial<Pick<ContactMessage, "status" | "admin_notes">>
  ): Promise<ContactMessage> {
    const idx = this.messages.findIndex((m) => m.id === id);
    if (idx === -1) throw new Error("Message not found");
    this.messages[idx] = { ...this.messages[idx], ...data, updated_at: new Date().toISOString() };
    return this.messages[idx];
  }

  async deleteContactMessage(id: string): Promise<void> {
    this.messages = this.messages.filter((m) => m.id !== id);
  }

  async getSiteSettings(): Promise<SiteSettings> {
    return { ...this.settings };
  }

  async updateSiteSettings(data: Partial<Omit<SiteSettings, "id" | "updated_at">>): Promise<SiteSettings> {
    this.settings = { ...this.settings, ...data, updated_at: new Date().toISOString() };
    return { ...this.settings };
  }

  async findAdminByEmail(email: string): Promise<AdminUser | null> {
    return this.admins.find((a) => a.email.toLowerCase() === email.toLowerCase()) ?? null;
  }

  async findAdminByAuthUserId(authUserId: string): Promise<AdminUser | null> {
    return this.admins.find((a) => a.auth_user_id === authUserId) ?? null;
  }

  async findAdminById(id: string): Promise<AdminUser | null> {
    return this.admins.find((a) => a.id === id) ?? null;
  }

  async updateAdminLastLogin(id: string): Promise<void> {
    const found = this.admins.find((a) => a.id === id);
    if (found) found.last_login_at = new Date().toISOString();
  }

  async listKnowledgeDocuments(): Promise<KnowledgeDocument[]> {
    return [...this.knowledgeDocs];
  }

  async createKnowledgeDocument(
    data: Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">
  ): Promise<KnowledgeDocument> {
    const now = new Date().toISOString();
    const doc: KnowledgeDocument = { ...data, id: crypto.randomUUID(), created_at: now, updated_at: now };
    this.knowledgeDocs.unshift(doc);
    return doc;
  }

  async deleteKnowledgeDocument(id: string): Promise<void> {
    this.knowledgeDocs = this.knowledgeDocs.filter((d) => d.id !== id);
  }

  async replaceAutoKnowledgeDocuments(
    docs: Array<Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">>
  ): Promise<number> {
    const now = new Date().toISOString();
    this.knowledgeDocs = this.knowledgeDocs.filter((d) => d.source_type === "custom");
    for (const d of docs) {
      this.knowledgeDocs.push({ ...d, id: crypto.randomUUID(), created_at: now, updated_at: now });
    }
    return docs.length;
  }

  async searchKnowledgeDocuments(
    queryText: string,
    queryEmbedding: number[] | null,
    topK = 5
  ): Promise<RagRetrievalHit[]> {
    return this.knowledgeDocs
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

  async getConversationByToken(sessionToken: string): Promise<ChatbotConversation | null> {
    return this.conversations.find((c) => c.session_token === sessionToken) ?? null;
  }

  async getOrCreateConversation(
    sessionToken: string,
    visitorIpHash: string | null,
    initialTitle = "Portfolio Inquiry"
  ): Promise<ChatbotConversation> {
    const existing = await this.getConversationByToken(sessionToken);
    if (existing) return existing;
    const now = new Date().toISOString();
    const conv: ChatbotConversation = {
      id: crypto.randomUUID(),
      session_token: sessionToken,
      visitor_ip_hash: visitorIpHash,
      title: initialTitle.slice(0, 90),
      message_count: 0,
      total_tokens: 0,
      last_message_at: now,
      created_at: now,
      updated_at: now,
    };
    this.conversations.unshift(conv);
    return conv;
  }

  async getConversationMessages(conversationId: string, limit = 30): Promise<ChatbotMessage[]> {
    return this.chatMessages
      .filter((m) => m.conversation_id === conversationId)
      .slice(-limit);
  }

  async addChatbotMessage(msg: Omit<ChatbotMessage, "id" | "created_at">): Promise<ChatbotMessage> {
    const now = new Date().toISOString();
    const created: ChatbotMessage = { ...msg, id: crypto.randomUUID(), created_at: now };
    this.chatMessages.push(created);
    const conv = this.conversations.find((c) => c.id === msg.conversation_id);
    if (conv) {
      conv.message_count += 1;
      conv.total_tokens += msg.prompt_tokens + msg.completion_tokens;
      conv.last_message_at = now;
      conv.updated_at = now;
    }
    return created;
  }

  async recordChatbotUsage(usage: Omit<ChatbotUsage, "id" | "created_at">): Promise<ChatbotUsage> {
    const created: ChatbotUsage = { ...usage, id: crypto.randomUUID(), created_at: new Date().toISOString() };
    this.usage.unshift(created);
    return created;
  }

  async getChatbotSpendSummary(): Promise<{ todayUsd: number; monthUsd: number }> {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const monthPrefix = new Date().toISOString().slice(0, 7);
    let todayUsd = 0;
    let monthUsd = 0;
    for (const u of this.usage) {
      if (u.created_at.startsWith(monthPrefix)) monthUsd += u.estimated_cost_usd;
      if (u.created_at.startsWith(todayPrefix)) todayUsd += u.estimated_cost_usd;
    }
    return { todayUsd, monthUsd };
  }

  async listChatbotConversations(limit = 30): Promise<ChatbotConversation[]> {
    return this.conversations.slice(0, limit);
  }

  async listChatbotUsage(limit = 50): Promise<ChatbotUsage[]> {
    return this.usage.slice(0, limit);
  }

  async recordAnalyticsEvent(event: Omit<SiteAnalyticsEvent, "id" | "created_at">): Promise<void> {
    this.analytics.push({ ...event, id: crypto.randomUUID(), created_at: new Date().toISOString() });
    if (this.analytics.length > 2000) this.analytics.shift();
  }

  async getAnalyticsSummary(): Promise<AnalyticsDashboardSummary> {
    const spend = await this.getChatbotSpendSummary();
    const dailyMap = new Map<string, { date: string; views: number; chatRequests: number; tokens: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
      dailyMap.set(d, { date: d, views: 0, chatRequests: 0, tokens: 0 });
    }
    const pageCounts = new Map<string, number>();
    const deviceCounts = new Map<string, number>();
    for (const a of this.analytics) {
      const bucket = dailyMap.get(a.created_at.slice(0, 10));
      if (bucket) bucket.views += 1;
      pageCounts.set(a.path, (pageCounts.get(a.path) ?? 0) + 1);
      deviceCounts.set(a.device_type, (deviceCounts.get(a.device_type) ?? 0) + 1);
    }
    for (const u of this.usage) {
      const bucket = dailyMap.get(u.created_at.slice(0, 10));
      if (bucket) {
        bucket.chatRequests += 1;
        bucket.tokens += u.total_tokens;
      }
    }

    return {
      provider: "local",
      openAiConfigured: Boolean(process.env.OPENAI_API_KEY),
      totals: {
        pageViews30d: this.analytics.length,
        uniqueSessions30d: new Set(this.analytics.map((a) => a.session_hash)).size,
        publishedProjects: this.projects.filter((p) => p.status === "published").length,
        totalSkills: this.skills.length,
        publishedResearch: this.publications.length + this.blogPosts.length,
        unreadMessages: this.messages.filter((m) => m.status === "unread").length,
        totalMessages: this.messages.length,
        chatbotConversations: this.conversations.length,
        chatbotMessages: this.chatMessages.length,
        chatbotTokens30d: this.usage.reduce((acc, u) => acc + u.total_tokens, 0),
        chatbotCostTodayUsd: spend.todayUsd,
        chatbotCostMonthUsd: spend.monthUsd,
        knowledgeChunks: this.knowledgeDocs.filter((k) => k.is_active).length,
      },
      dailyTraffic: Array.from(dailyMap.values()),
      topPages: Array.from(pageCounts.entries())
        .map(([path, views]) => ({ path, views }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 8),
      deviceBreakdown: Array.from(deviceCounts.entries()).map(([device, count]) => ({
        device,
        count,
      })),
      recentUsage: this.usage.slice(0, 15),
      recentConversations: this.conversations.slice(0, 10),
    };
  }
}
