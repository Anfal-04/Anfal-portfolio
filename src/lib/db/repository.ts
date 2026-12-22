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

export interface PortfolioRepository {
  readonly provider: "supabase" | "local" | "firebase";

  getPublicPortfolioSnapshot(): Promise<PortfolioSnapshot>;

  // Profile
  getProfile(allowMissingTable?: boolean): Promise<Profile>;
  updateProfile(data: Partial<Omit<Profile, "id" | "updated_at">>): Promise<Profile>;

  // Categories
  listCategories(): Promise<ProjectCategory[]>;
  createCategory(
    data: Omit<ProjectCategory, "id" | "created_at" | "updated_at">
  ): Promise<ProjectCategory>;
  updateCategory(
    id: string,
    data: Partial<Omit<ProjectCategory, "id" | "created_at" | "updated_at">>
  ): Promise<ProjectCategory>;
  deleteCategory(id: string): Promise<void>;

  // Projects
  listProjects(includeAll?: boolean): Promise<Project[]>;
  getProjectBySlug(slug: string, incrementView?: boolean): Promise<Project | null>;
  getProjectById(id: string): Promise<Project | null>;
  createProject(
    data: Omit<Project, "id" | "category" | "view_count" | "created_at" | "updated_at">
  ): Promise<Project>;
  updateProject(
    id: string,
    data: Partial<Omit<Project, "id" | "category" | "created_at" | "updated_at">>
  ): Promise<Project>;
  deleteProject(id: string): Promise<void>;

  // Skills
  listSkills(): Promise<Skill[]>;
  createSkill(
    data: Omit<Skill, "id" | "created_at" | "updated_at">
  ): Promise<Skill>;
  updateSkill(
    id: string,
    data: Partial<Omit<Skill, "id" | "created_at" | "updated_at">>
  ): Promise<Skill>;
  deleteSkill(id: string): Promise<void>;

  // Experience
  listExperience(): Promise<Experience[]>;
  createExperience(
    data: Omit<Experience, "id" | "created_at" | "updated_at">
  ): Promise<Experience>;
  updateExperience(
    id: string,
    data: Partial<Omit<Experience, "id" | "created_at" | "updated_at">>
  ): Promise<Experience>;
  deleteExperience(id: string): Promise<void>;

  // Education
  listEducation(): Promise<Education[]>;
  createEducation(
    data: Omit<Education, "id" | "created_at" | "updated_at">
  ): Promise<Education>;
  updateEducation(
    id: string,
    data: Partial<Omit<Education, "id" | "created_at" | "updated_at">>
  ): Promise<Education>;
  deleteEducation(id: string): Promise<void>;

  // Achievements
  listAchievements(): Promise<Achievement[]>;
  createAchievement(
    data: Omit<Achievement, "id" | "created_at" | "updated_at">
  ): Promise<Achievement>;
  updateAchievement(
    id: string,
    data: Partial<Omit<Achievement, "id" | "created_at" | "updated_at">>
  ): Promise<Achievement>;
  deleteAchievement(id: string): Promise<void>;

  // Publications
  listPublications(includeAll?: boolean): Promise<Publication[]>;
  createPublication(
    data: Omit<Publication, "id" | "created_at" | "updated_at">
  ): Promise<Publication>;
  updatePublication(
    id: string,
    data: Partial<Omit<Publication, "id" | "created_at" | "updated_at">>
  ): Promise<Publication>;
  deletePublication(id: string): Promise<void>;

  // Blog posts
  listBlogPosts(includeAll?: boolean): Promise<BlogPost[]>;
  getBlogPostBySlug(slug: string, incrementView?: boolean): Promise<BlogPost | null>;
  createBlogPost(
    data: Omit<BlogPost, "id" | "view_count" | "created_at" | "updated_at">
  ): Promise<BlogPost>;
  updateBlogPost(
    id: string,
    data: Partial<Omit<BlogPost, "id" | "created_at" | "updated_at">>
  ): Promise<BlogPost>;
  deleteBlogPost(id: string): Promise<void>;

  // Social links
  listSocialLinks(includeHidden?: boolean): Promise<SocialLink[]>;
  createSocialLink(
    data: Omit<SocialLink, "id" | "created_at" | "updated_at">
  ): Promise<SocialLink>;
  updateSocialLink(
    id: string,
    data: Partial<Omit<SocialLink, "id" | "created_at" | "updated_at">>
  ): Promise<SocialLink>;
  deleteSocialLink(id: string): Promise<void>;

  // Contact messages
  listContactMessages(): Promise<ContactMessage[]>;
  createContactMessage(
    data: Omit<ContactMessage, "id" | "status" | "admin_notes" | "created_at" | "updated_at">
  ): Promise<ContactMessage>;
  updateContactMessage(
    id: string,
    data: Partial<Pick<ContactMessage, "status" | "admin_notes">>
  ): Promise<ContactMessage>;
  deleteContactMessage(id: string): Promise<void>;

  // Site settings
  getSiteSettings(): Promise<SiteSettings>;
  updateSiteSettings(
    data: Partial<Omit<SiteSettings, "id" | "updated_at">>
  ): Promise<SiteSettings>;

  // Admin Users
  findAdminByEmail(email: string): Promise<AdminUser | null>;
  findAdminByAuthUserId(authUserId: string): Promise<AdminUser | null>;
  findAdminById(id: string): Promise<AdminUser | null>;
  updateAdminLastLogin(id: string): Promise<void>;

  // Knowledge base & semantic retrieval
  listKnowledgeDocuments(): Promise<KnowledgeDocument[]>;
  createKnowledgeDocument(
    data: Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">
  ): Promise<KnowledgeDocument>;
  deleteKnowledgeDocument(id: string): Promise<void>;
  replaceAutoKnowledgeDocuments(
    docs: Array<Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">>
  ): Promise<number>;
  searchKnowledgeDocuments(
    queryText: string,
    queryEmbedding: number[] | null,
    topK?: number
  ): Promise<RagRetrievalHit[]>;

  // Chatbot conversations, messages & usage
  getOrCreateConversation(
    sessionToken: string,
    visitorIpHash: string | null,
    initialTitle?: string
  ): Promise<ChatbotConversation>;
  getConversationByToken(sessionToken: string): Promise<ChatbotConversation | null>;
  getConversationMessages(
    conversationId: string,
    limit?: number
  ): Promise<ChatbotMessage[]>;
  addChatbotMessage(
    msg: Omit<ChatbotMessage, "id" | "created_at">
  ): Promise<ChatbotMessage>;
  recordChatbotUsage(
    usage: Omit<ChatbotUsage, "id" | "created_at">
  ): Promise<ChatbotUsage>;
  getChatbotSpendSummary(): Promise<{ todayUsd: number; monthUsd: number }>;
  listChatbotConversations(limit?: number): Promise<ChatbotConversation[]>;
  listChatbotUsage(limit?: number): Promise<ChatbotUsage[]>;

  // Analytics
  recordAnalyticsEvent(
    event: Omit<SiteAnalyticsEvent, "id" | "created_at">
  ): Promise<void>;
  getAnalyticsSummary(): Promise<AnalyticsDashboardSummary>;
}
