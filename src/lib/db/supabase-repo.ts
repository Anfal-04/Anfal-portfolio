import type { PortfolioRepository } from "./repository";
import { getSupabaseServiceClient } from "./supabase-client";
import { SEED_PROFILE, SEED_SETTINGS } from "./seed-data";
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

export class SupabaseRepository implements PortfolioRepository {
  public readonly provider = "supabase" as const;

  private get db() {
    return getSupabaseServiceClient();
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
      this.getProfile(true),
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

  async getProfile(allowMissingTable = false): Promise<Profile> {
    const { data, error } = await this.db.from("profile").select("*").limit(1).maybeSingle();

    // Public static generation can run before PostgREST has refreshed its schema cache.
    // Use seed content only for that public snapshot; admin reads stay strict.
    if (
      allowMissingTable &&
      (error?.code === "PGRST205" ||
        error?.message?.includes("Could not find the table 'public.profile' in the schema cache"))
    ) {
      return SEED_PROFILE;
    }
    if (error) throw new Error(error.message);
    return (data as Profile) ?? SEED_PROFILE;
  }

  async updateProfile(data: Partial<Omit<Profile, "id" | "updated_at">>): Promise<Profile> {
    const current = await this.getProfile();
    const { data: updated, error } = await this.db
      .from("profile")
      .upsert({ ...current, ...data, id: current.id })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as Profile;
  }

  async listCategories(): Promise<ProjectCategory[]> {
    const { data, error } = await this.db
      .from("project_categories")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as ProjectCategory[];
  }

  async createCategory(
    data: Omit<ProjectCategory, "id" | "created_at" | "updated_at">
  ): Promise<ProjectCategory> {
    const { data: created, error } = await this.db
      .from("project_categories")
      .insert(data)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as ProjectCategory;
  }

  async updateCategory(
    id: string,
    data: Partial<Omit<ProjectCategory, "id" | "created_at" | "updated_at">>
  ): Promise<ProjectCategory> {
    const { data: updated, error } = await this.db
      .from("project_categories")
      .update(data)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as ProjectCategory;
  }

  async deleteCategory(id: string): Promise<void> {
    const { error } = await this.db.from("project_categories").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async listProjects(includeAll = false): Promise<Project[]> {
    let query = this.db
      .from("projects")
      .select("*, category:project_categories(*)")
      .order("featured", { ascending: false })
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (!includeAll) {
      query = query.eq("status", "published");
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as Project[];
  }

  async getProjectBySlug(slug: string, incrementView = false): Promise<Project | null> {
    const { data, error } = await this.db
      .from("projects")
      .select("*, category:project_categories(*)")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    if (incrementView) {
      await this.db
        .from("projects")
        .update({ view_count: Number(data.view_count ?? 0) + 1 })
        .eq("id", data.id);
      data.view_count = Number(data.view_count ?? 0) + 1;
    }
    return data as Project;
  }

  async getProjectById(id: string): Promise<Project | null> {
    const { data, error } = await this.db
      .from("projects")
      .select("*, category:project_categories(*)")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Project) ?? null;
  }

  async createProject(
    data: Omit<Project, "id" | "category" | "view_count" | "created_at" | "updated_at">
  ): Promise<Project> {
    const { data: created, error } = await this.db
      .from("projects")
      .insert(data)
      .select("*, category:project_categories(*)")
      .single();
    if (error) throw new Error(error.message);
    return created as Project;
  }

  async updateProject(
    id: string,
    data: Partial<Omit<Project, "id" | "category" | "created_at" | "updated_at">>
  ): Promise<Project> {
    const { data: updated, error } = await this.db
      .from("projects")
      .update(data)
      .eq("id", id)
      .select("*, category:project_categories(*)")
      .single();
    if (error) throw new Error(error.message);
    return updated as Project;
  }

  async deleteProject(id: string): Promise<void> {
    const { error } = await this.db.from("projects").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async listSkills(): Promise<Skill[]> {
    const { data, error } = await this.db
      .from("skills")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("proficiency", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Skill[];
  }

  async createSkill(data: Omit<Skill, "id" | "created_at" | "updated_at">): Promise<Skill> {
    const { data: created, error } = await this.db
      .from("skills")
      .insert(data)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as Skill;
  }

  async updateSkill(
    id: string,
    data: Partial<Omit<Skill, "id" | "created_at" | "updated_at">>
  ): Promise<Skill> {
    const { data: updated, error } = await this.db
      .from("skills")
      .update(data)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as Skill;
  }

  async deleteSkill(id: string): Promise<void> {
    const { error } = await this.db.from("skills").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async listExperience(): Promise<Experience[]> {
    const { data, error } = await this.db
      .from("experience")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("is_current", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as Experience[];
  }

  async createExperience(
    data: Omit<Experience, "id" | "created_at" | "updated_at">
  ): Promise<Experience> {
    const { data: created, error } = await this.db
      .from("experience")
      .insert(data)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as Experience;
  }

  async updateExperience(
    id: string,
    data: Partial<Omit<Experience, "id" | "created_at" | "updated_at">>
  ): Promise<Experience> {
    const { data: updated, error } = await this.db
      .from("experience")
      .update(data)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as Experience;
  }

  async deleteExperience(id: string): Promise<void> {
    const { error } = await this.db.from("experience").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async listEducation(): Promise<Education[]> {
    const { data, error } = await this.db
      .from("education")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Education[];
  }

  async createEducation(
    data: Omit<Education, "id" | "created_at" | "updated_at">
  ): Promise<Education> {
    const { data: created, error } = await this.db
      .from("education")
      .insert(data)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as Education;
  }

  async updateEducation(
    id: string,
    data: Partial<Omit<Education, "id" | "created_at" | "updated_at">>
  ): Promise<Education> {
    const { data: updated, error } = await this.db
      .from("education")
      .update(data)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as Education;
  }

  async deleteEducation(id: string): Promise<void> {
    const { error } = await this.db.from("education").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async listAchievements(): Promise<Achievement[]> {
    const { data, error } = await this.db
      .from("achievements")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Achievement[];
  }

  async createAchievement(
    data: Omit<Achievement, "id" | "created_at" | "updated_at">
  ): Promise<Achievement> {
    const { data: created, error } = await this.db
      .from("achievements")
      .insert(data)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as Achievement;
  }

  async updateAchievement(
    id: string,
    data: Partial<Omit<Achievement, "id" | "created_at" | "updated_at">>
  ): Promise<Achievement> {
    const { data: updated, error } = await this.db
      .from("achievements")
      .update(data)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as Achievement;
  }

  async deleteAchievement(id: string): Promise<void> {
    const { error } = await this.db.from("achievements").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async listPublications(includeAll = false): Promise<Publication[]> {
    let query = this.db
      .from("publications")
      .select("*")
      .order("featured", { ascending: false })
      .order("published_date", { ascending: false });
    if (!includeAll) query = query.eq("status", "published");
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as Publication[];
  }

  async createPublication(
    data: Omit<Publication, "id" | "created_at" | "updated_at">
  ): Promise<Publication> {
    const { data: created, error } = await this.db
      .from("publications")
      .insert(data)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as Publication;
  }

  async updatePublication(
    id: string,
    data: Partial<Omit<Publication, "id" | "created_at" | "updated_at">>
  ): Promise<Publication> {
    const { data: updated, error } = await this.db
      .from("publications")
      .update(data)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as Publication;
  }

  async deletePublication(id: string): Promise<void> {
    const { error } = await this.db.from("publications").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async listBlogPosts(includeAll = false): Promise<BlogPost[]> {
    let query = this.db
      .from("blog_posts")
      .select("*")
      .order("featured", { ascending: false })
      .order("published_at", { ascending: false });
    if (!includeAll) query = query.eq("status", "published");
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data ?? []) as BlogPost[];
  }

  async getBlogPostBySlug(slug: string, incrementView = false): Promise<BlogPost | null> {
    const { data, error } = await this.db
      .from("blog_posts")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return null;
    if (incrementView) {
      await this.db
        .from("blog_posts")
        .update({ view_count: Number(data.view_count ?? 0) + 1 })
        .eq("id", data.id);
      data.view_count = Number(data.view_count ?? 0) + 1;
    }
    return data as BlogPost;
  }

  async createBlogPost(
    data: Omit<BlogPost, "id" | "view_count" | "created_at" | "updated_at">
  ): Promise<BlogPost> {
    const payload = {
      ...data,
      published_at: data.status === "published" ? data.published_at || new Date().toISOString() : null,
    };
    const { data: created, error } = await this.db
      .from("blog_posts")
      .insert(payload)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as BlogPost;
  }

  async updateBlogPost(
    id: string,
    data: Partial<Omit<BlogPost, "id" | "created_at" | "updated_at">>
  ): Promise<BlogPost> {
    const { data: updated, error } = await this.db
      .from("blog_posts")
      .update(data)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as BlogPost;
  }

  async deleteBlogPost(id: string): Promise<void> {
    const { error } = await this.db.from("blog_posts").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async listSocialLinks(includeHidden = false): Promise<SocialLink[]> {
    let query = this.db
      .from("social_links")
      .select("*")
      .order("sort_order", { ascending: true });
    if (!includeHidden) query = query.eq("is_visible", true);
    const { data, error } = await query;

    // Public prerender must remain available if PostgREST has not refreshed
    // its schema cache yet. Keep admin reads strict so configuration issues
    // remain visible instead of silently hiding editable records.
    if (
      !includeHidden &&
      (error?.code === "PGRST205" ||
        error?.message?.includes("Could not find the table 'public.social_links' in the schema cache"))
    ) {
      return [];
    }
    if (error) throw new Error(error.message);
    return (data ?? []) as SocialLink[];
  }

  async createSocialLink(
    data: Omit<SocialLink, "id" | "created_at" | "updated_at">
  ): Promise<SocialLink> {
    const { data: created, error } = await this.db
      .from("social_links")
      .insert(data)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as SocialLink;
  }

  async updateSocialLink(
    id: string,
    data: Partial<Omit<SocialLink, "id" | "created_at" | "updated_at">>
  ): Promise<SocialLink> {
    const { data: updated, error } = await this.db
      .from("social_links")
      .update(data)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as SocialLink;
  }

  async deleteSocialLink(id: string): Promise<void> {
    const { error } = await this.db.from("social_links").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async listContactMessages(): Promise<ContactMessage[]> {
    const { data, error } = await this.db
      .from("contact_messages")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as ContactMessage[];
  }

  async createContactMessage(
    data: Omit<ContactMessage, "id" | "status" | "admin_notes" | "created_at" | "updated_at">
  ): Promise<ContactMessage> {
    const { data: created, error } = await this.db
      .from("contact_messages")
      .insert({ ...data, status: "unread" })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as ContactMessage;
  }

  async updateContactMessage(
    id: string,
    data: Partial<Pick<ContactMessage, "status" | "admin_notes">>
  ): Promise<ContactMessage> {
    const { data: updated, error } = await this.db
      .from("contact_messages")
      .update(data)
      .eq("id", id)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as ContactMessage;
  }

  async deleteContactMessage(id: string): Promise<void> {
    const { error } = await this.db.from("contact_messages").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async getSiteSettings(): Promise<SiteSettings> {
    const { data, error } = await this.db
      .from("site_settings")
      .select("*")
      .limit(1)
      .maybeSingle();

    // During a fresh Supabase project setup, PostgREST can temporarily lack
    // this table in its schema cache even when the table exists in Postgres.
    // Keep public pages renderable with safe defaults; do not hide other errors.
    if (
      error?.code === "PGRST205" ||
      error?.message?.includes("Could not find the table 'public.site_settings' in the schema cache")
    ) {
      return SEED_SETTINGS;
    }
    if (error) throw new Error(error.message);
    return (data as SiteSettings) ?? SEED_SETTINGS;
  }

  async updateSiteSettings(
    data: Partial<Omit<SiteSettings, "id" | "updated_at">>
  ): Promise<SiteSettings> {
    const existing = await this.getSiteSettings();
    const { data: updated, error } = await this.db
      .from("site_settings")
      .upsert({ ...existing, ...data, id: existing.id })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return updated as SiteSettings;
  }

  async findAdminByEmail(email: string): Promise<AdminUser | null> {
    const { data, error } = await this.db
      .from("admin_users")
      .select("*")
      .ilike("email", email)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as AdminUser) ?? null;
  }

  async findAdminByAuthUserId(authUserId: string): Promise<AdminUser | null> {
    const { data, error } = await this.db
      .from("admin_users")
      .select("*")
      .eq("auth_user_id", authUserId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as AdminUser) ?? null;
  }

  async findAdminById(id: string): Promise<AdminUser | null> {
    const { data, error } = await this.db
      .from("admin_users")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as AdminUser) ?? null;
  }

  async updateAdminLastLogin(id: string): Promise<void> {
    await this.db
      .from("admin_users")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", id);
  }

  async listKnowledgeDocuments(): Promise<KnowledgeDocument[]> {
    const { data, error } = await this.db
      .from("knowledge_documents")
      .select("*")
      .order("updated_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as KnowledgeDocument[];
  }

  async createKnowledgeDocument(
    data: Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">
  ): Promise<KnowledgeDocument> {
    const { data: created, error } = await this.db
      .from("knowledge_documents")
      .insert(data)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as KnowledgeDocument;
  }

  async deleteKnowledgeDocument(id: string): Promise<void> {
    const { error } = await this.db.from("knowledge_documents").delete().eq("id", id);
    if (error) throw new Error(error.message);
  }

  async replaceAutoKnowledgeDocuments(
    docs: Array<Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">>
  ): Promise<number> {
    await this.db.from("knowledge_documents").delete().neq("source_type", "custom");
    if (docs.length === 0) return 0;
    const { error } = await this.db.from("knowledge_documents").insert(docs);
    if (error) throw new Error(error.message);
    return docs.length;
  }

  async searchKnowledgeDocuments(
    queryText: string,
    queryEmbedding: number[] | null,
    topK = 5
  ): Promise<RagRetrievalHit[]> {
    if (queryEmbedding) {
      const { data, error } = await this.db.rpc("match_knowledge_documents", {
        query_embedding: queryEmbedding,
        match_threshold: 0.2,
        match_count: topK,
      });
      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((row: Record<string, unknown>) => ({
          id: String(row.id),
          title: String(row.title),
          source_type: String(row.source_type),
          content: String(row.content),
          score: Number(row.similarity ?? 0.5),
        }));
      }
    }

    // Lexical fallback across active knowledge documents
    const docs = await this.listKnowledgeDocuments();
    const tokens = Array.from(
      new Set(
        queryText
          .toLowerCase()
          .split(/\W+/)
          .filter((t) => t.length > 2)
      )
    );
    return docs
      .filter((d) => d.is_active)
      .map((d) => {
        const hay = `${d.title} ${d.content}`.toLowerCase();
        const matches = tokens.filter((t) => hay.includes(t)).length;
        return {
          id: d.id,
          title: d.title,
          source_type: d.source_type,
          content: d.content,
          score: tokens.length ? matches / tokens.length : 0,
        };
      })
      .filter((d) => d.score > 0.05)
      .sort((a, b) => b.score - a.score)
      .slice(0, topK);
  }

  async getConversationByToken(sessionToken: string): Promise<ChatbotConversation | null> {
    const { data, error } = await this.db
      .from("chatbot_conversations")
      .select("*")
      .eq("session_token", sessionToken)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return (data as ChatbotConversation) ?? null;
  }

  async getOrCreateConversation(
    sessionToken: string,
    visitorIpHash: string | null,
    initialTitle = "Portfolio Inquiry"
  ): Promise<ChatbotConversation> {
    const existing = await this.getConversationByToken(sessionToken);
    if (existing) return existing;
    const { data, error } = await this.db
      .from("chatbot_conversations")
      .insert({
        session_token: sessionToken,
        visitor_ip_hash: visitorIpHash,
        title: initialTitle.slice(0, 90),
      })
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return data as ChatbotConversation;
  }

  async getConversationMessages(conversationId: string, limit = 30): Promise<ChatbotMessage[]> {
    const { data, error } = await this.db
      .from("chatbot_messages")
      .select("*")
      .eq("conversation_id", conversationId)
      .order("created_at", { ascending: true })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []) as ChatbotMessage[];
  }

  async addChatbotMessage(
    msg: Omit<ChatbotMessage, "id" | "created_at">
  ): Promise<ChatbotMessage> {
    const { data: created, error } = await this.db
      .from("chatbot_messages")
      .insert(msg)
      .select("*")
      .single();
    if (error) throw new Error(error.message);

    const { data: conv } = await this.db
      .from("chatbot_conversations")
      .select("message_count, total_tokens")
      .eq("id", msg.conversation_id)
      .maybeSingle();

    if (conv) {
      await this.db
        .from("chatbot_conversations")
        .update({
          message_count: Number(conv.message_count ?? 0) + 1,
          total_tokens:
            Number(conv.total_tokens ?? 0) + msg.prompt_tokens + msg.completion_tokens,
          last_message_at: new Date().toISOString(),
        })
        .eq("id", msg.conversation_id);
    }

    return created as ChatbotMessage;
  }

  async recordChatbotUsage(
    usage: Omit<ChatbotUsage, "id" | "created_at">
  ): Promise<ChatbotUsage> {
    const { data: created, error } = await this.db
      .from("chatbot_usage")
      .insert(usage)
      .select("*")
      .single();
    if (error) throw new Error(error.message);
    return created as ChatbotUsage;
  }

  async getChatbotSpendSummary(): Promise<{ todayUsd: number; monthUsd: number }> {
    const todayStart = `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`;
    const monthStart = `${new Date().toISOString().slice(0, 7)}-01T00:00:00.000Z`;

    const { data: monthRows } = await this.db
      .from("chatbot_usage")
      .select("estimated_cost_usd, created_at")
      .gte("created_at", monthStart);

    let todayUsd = 0;
    let monthUsd = 0;
    for (const r of monthRows ?? []) {
      const cost = Number(r.estimated_cost_usd ?? 0);
      monthUsd += cost;
      if (String(r.created_at) >= todayStart) {
        todayUsd += cost;
      }
    }
    return { todayUsd, monthUsd };
  }

  async listChatbotConversations(limit = 30): Promise<ChatbotConversation[]> {
    const { data, error } = await this.db
      .from("chatbot_conversations")
      .select("*")
      .order("last_message_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []) as ChatbotConversation[];
  }

  async listChatbotUsage(limit = 50): Promise<ChatbotUsage[]> {
    const { data, error } = await this.db
      .from("chatbot_usage")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data ?? []) as ChatbotUsage[];
  }

  async recordAnalyticsEvent(event: Omit<SiteAnalyticsEvent, "id" | "created_at">): Promise<void> {
    await this.db.from("site_analytics").insert(event);
  }

  async getAnalyticsSummary(): Promise<AnalyticsDashboardSummary> {
    const since30d = new Date(Date.now() - 30 * 86400_000).toISOString();

    const [
      { data: analyticsRows },
      { count: projectsCount },
      { count: skillsCount },
      { count: pubsCount },
      { count: blogsCount },
      { count: unreadMsgCount },
      { count: totalMsgCount },
      { count: convCount },
      { count: chatMsgCount },
      { count: kbCount },
      { data: usageRows30d },
      spend,
      recentUsage,
      recentConversations,
    ] = await Promise.all([
      this.db.from("site_analytics").select("path, device_type, session_hash, created_at").gte("created_at", since30d),
      this.db.from("projects").select("id", { count: "exact", head: true }).eq("status", "published"),
      this.db.from("skills").select("id", { count: "exact", head: true }),
      this.db.from("publications").select("id", { count: "exact", head: true }).eq("status", "published"),
      this.db.from("blog_posts").select("id", { count: "exact", head: true }).eq("status", "published"),
      this.db.from("contact_messages").select("id", { count: "exact", head: true }).eq("status", "unread"),
      this.db.from("contact_messages").select("id", { count: "exact", head: true }),
      this.db.from("chatbot_conversations").select("id", { count: "exact", head: true }),
      this.db.from("chatbot_messages").select("id", { count: "exact", head: true }),
      this.db.from("knowledge_documents").select("id", { count: "exact", head: true }).eq("is_active", true),
      this.db.from("chatbot_usage").select("total_tokens, created_at").gte("created_at", since30d),
      this.getChatbotSpendSummary(),
      this.listChatbotUsage(15),
      this.listChatbotConversations(10),
    ]);

    const views = analyticsRows ?? [];
    const uniqueSessions = new Set(views.map((v) => v.session_hash)).size;

    const dailyMap = new Map<
      string,
      { date: string; views: number; chatRequests: number; tokens: number }
    >();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
      dailyMap.set(d, { date: d, views: 0, chatRequests: 0, tokens: 0 });
    }

    const pageCounts = new Map<string, number>();
    const deviceCounts = new Map<string, number>();

    for (const v of views) {
      const d = String(v.created_at).slice(0, 10);
      const bucket = dailyMap.get(d);
      if (bucket) bucket.views += 1;
      pageCounts.set(v.path, (pageCounts.get(v.path) ?? 0) + 1);
      deviceCounts.set(v.device_type, (deviceCounts.get(v.device_type) ?? 0) + 1);
    }

    let tokens30d = 0;
    for (const u of usageRows30d ?? []) {
      const tok = Number(u.total_tokens ?? 0);
      tokens30d += tok;
      const d = String(u.created_at).slice(0, 10);
      const bucket = dailyMap.get(d);
      if (bucket) {
        bucket.chatRequests += 1;
        bucket.tokens += tok;
      }
    }

    return {
      provider: "supabase",
      openAiConfigured: Boolean(process.env.OPENAI_API_KEY),
      totals: {
        pageViews30d: views.length,
        uniqueSessions30d: uniqueSessions,
        publishedProjects: projectsCount ?? 0,
        totalSkills: skillsCount ?? 0,
        publishedResearch: (pubsCount ?? 0) + (blogsCount ?? 0),
        unreadMessages: unreadMsgCount ?? 0,
        totalMessages: totalMsgCount ?? 0,
        chatbotConversations: convCount ?? 0,
        chatbotMessages: chatMsgCount ?? 0,
        chatbotTokens30d: tokens30d,
        chatbotCostTodayUsd: spend.todayUsd,
        chatbotCostMonthUsd: spend.monthUsd,
        knowledgeChunks: kbCount ?? 0,
      },
      dailyTraffic: Array.from(dailyMap.values()),
      topPages: Array.from(pageCounts.entries())
        .map(([path, count]) => ({ path, views: count }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 8),
      deviceBreakdown: Array.from(deviceCounts.entries()).map(([device, count]) => ({
        device,
        count,
      })),
      recentUsage,
      recentConversations,
    };
  }
}
