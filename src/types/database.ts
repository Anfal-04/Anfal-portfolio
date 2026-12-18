export type AvailabilityStatus =
  | "available"
  | "open_to_offers"
  | "consulting"
  | "unavailable";

export type AdminRole = "super_admin" | "admin" | "editor";
export type PublishStatus = "published" | "draft" | "archived";
export type EmploymentType =
  | "full_time"
  | "internship"
  | "research"
  | "contract"
  | "freelance";
export type PublicationType =
  | "paper"
  | "preprint"
  | "whitepaper"
  | "workshop"
  | "patent";
export type InquiryType =
  | "hiring"
  | "consulting"
  | "research"
  | "speaking"
  | "general";
export type MessageStatus = "unread" | "read" | "replied" | "archived";
export type KnowledgeSourceType =
  | "cv"
  | "project"
  | "publication"
  | "blog"
  | "bio"
  | "custom";
export type ChatbotUsageStatus =
  | "success"
  | "rate_limited"
  | "budget_exceeded"
  | "fallback"
  | "error";

export interface AdminUser {
  id: string;
  auth_user_id: string | null;
  email: string;
  full_name: string;
  role: AdminRole;
  password_hash?: string | null;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  headline: string;
  tagline: string;
  short_bio: string;
  full_bio: string;
  career_objectives: string;
  professional_journey: string;
  avatar_url: string;
  cv_url: string;
  cv_filename: string;
  location: string;
  contact_email: string;
  phone: string | null;
  availability_status: AvailabilityStatus;
  availability_text: string;
  years_experience: number;
  projects_completed: number;
  papers_published: number;
  updated_at: string;
}

export interface ProjectCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  accent_color: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface Project {
  id: string;
  category_id: string | null;
  category?: ProjectCategory | null;
  title: string;
  slug: string;
  summary: string;
  description: string;
  architecture_notes: string | null;
  tech_stack: string[];
  metrics: ProjectMetric[];
  thumbnail_url: string | null;
  screenshots: string[];
  video_url: string | null;
  github_url: string | null;
  demo_url: string | null;
  paper_url: string | null;
  featured: boolean;
  status: PublishStatus;
  sort_order: number;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  proficiency: number;
  years_experience: number;
  description: string | null;
  icon: string | null;
  is_featured: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Experience {
  id: string;
  role: string;
  company: string;
  company_url: string | null;
  location: string;
  employment_type: EmploymentType;
  start_date: string;
  end_date: string | null;
  is_current: boolean;
  summary: string;
  highlights: string[];
  technologies: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  field_of_study: string;
  location: string;
  start_date: string;
  end_date: string | null;
  gpa: string | null;
  thesis_title: string | null;
  coursework: string[];
  honors: string[];
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Achievement {
  id: string;
  title: string;
  issuer: string;
  achieved_date: string;
  category: string;
  description: string;
  credential_url: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Publication {
  id: string;
  title: string;
  slug: string;
  authors: string[];
  venue: string;
  publication_type: PublicationType;
  published_date: string;
  abstract: string;
  doi: string | null;
  arxiv_url: string | null;
  pdf_url: string | null;
  code_url: string | null;
  tags: string[];
  featured: boolean;
  status: "published" | "draft";
  created_at: string;
  updated_at: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image_url: string | null;
  tags: string[];
  reading_time_minutes: number;
  featured: boolean;
  status: "published" | "draft";
  published_at: string | null;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface SocialLink {
  id: string;
  platform: string;
  label: string;
  url: string;
  icon: string;
  is_visible: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface ContactMessage {
  id: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  company: string | null;
  inquiry_type: InquiryType;
  message: string;
  status: MessageStatus;
  admin_notes: string | null;
  ip_hash: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChatbotConversation {
  id: string;
  session_token: string;
  visitor_ip_hash: string | null;
  title: string;
  message_count: number;
  total_tokens: number;
  last_message_at: string;
  created_at: string;
  updated_at: string;
}

export interface ChatbotSourceRef {
  title: string;
  source_type: string;
  score?: number;
}

export interface ChatbotMessage {
  id: string;
  conversation_id: string;
  role: "user" | "assistant" | "system" | "tool";
  content: string;
  tools_used: string[];
  sources: ChatbotSourceRef[];
  prompt_tokens: number;
  completion_tokens: number;
  latency_ms: number;
  created_at: string;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  source_type: KnowledgeSourceType;
  source_ref_id: string | null;
  content: string;
  chunk_index: number;
  embedding: number[] | null;
  metadata: Record<string, unknown>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ChatbotUsage {
  id: string;
  conversation_id: string | null;
  model: string;
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  estimated_cost_usd: number;
  tools_invoked: string[];
  status: ChatbotUsageStatus;
  error_message: string | null;
  visitor_ip_hash: string | null;
  created_at: string;
}

export interface SiteSettings {
  id: string;
  site_title: string;
  site_description: string;
  seo_keywords: string[];
  og_image_url: string | null;
  canonical_url: string;
  twitter_handle: string | null;
  chatbot_enabled: boolean;
  chatbot_name: string;
  chatbot_welcome_message: string;
  chatbot_system_prompt: string;
  chatbot_suggested_questions: string[];
  ai_model: string;
  ai_temperature: number;
  ai_max_tokens: number;
  ai_daily_budget_usd: number;
  ai_monthly_budget_usd: number;
  ai_rate_limit_per_min: number;
  analytics_enabled: boolean;
  custom_cursor_enabled: boolean;
  updated_at: string;
}

export interface SiteAnalyticsEvent {
  id: string;
  path: string;
  referrer: string | null;
  device_type: "desktop" | "tablet" | "mobile";
  session_hash: string;
  created_at: string;
}

export interface PortfolioSnapshot {
  profile: Profile;
  categories: ProjectCategory[];
  projects: Project[];
  skills: Skill[];
  experience: Experience[];
  education: Education[];
  achievements: Achievement[];
  publications: Publication[];
  blogPosts: BlogPost[];
  socialLinks: SocialLink[];
  settings: SiteSettings;
}

export interface AnalyticsDashboardSummary {
  provider: "supabase" | "local" | "firebase";
  openAiConfigured: boolean;
  totals: {
    pageViews30d: number;
    uniqueSessions30d: number;
    publishedProjects: number;
    totalSkills: number;
    publishedResearch: number;
    unreadMessages: number;
    totalMessages: number;
    chatbotConversations: number;
    chatbotMessages: number;
    chatbotTokens30d: number;
    chatbotCostTodayUsd: number;
    chatbotCostMonthUsd: number;
    knowledgeChunks: number;
  };
  dailyTraffic: Array<{
    date: string;
    views: number;
    chatRequests: number;
    tokens: number;
  }>;
  topPages: Array<{
    path: string;
    views: number;
  }>;
  deviceBreakdown: Array<{
    device: string;
    count: number;
  }>;
  recentUsage: ChatbotUsage[];
  recentConversations: ChatbotConversation[];
}
