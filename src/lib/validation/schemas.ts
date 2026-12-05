import { z } from "zod";
import { sanitizeUrl } from "@/lib/security/sanitize";

const safeUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => {
    if (!val) return null;
    return sanitizeUrl(val);
  });

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email required"),
  password: z.string().min(6, "Password must be at least 6 characters").max(128),
});

export const contactMessageSchema = z.object({
  sender_name: z.string().trim().min(2, "Please provide your name (at least 2 characters)").max(120),
  sender_email: z.string().trim().email("Please provide a valid email address").max(180),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters").max(200).optional(),
  company: z.string().trim().max(120).optional().nullable(),
  inquiry_type: z
    .enum(["hiring", "consulting", "research", "speaking", "general"])
    .default("general"),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(5000),
  website: z.string().max(200).optional().default(""),
});

export const contactMessageUpdateSchema = z.object({
  status: z.enum(["unread", "read", "replied", "archived"]).optional(),
  admin_notes: z.string().max(3000).optional().nullable(),
});

export const profileUpdateSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  headline: z.string().trim().min(3).max(200),
  tagline: z.string().trim().min(5).max(360),
  short_bio: z.string().trim().min(10).max(1200),
  full_bio: z.string().trim().min(10).max(8000),
  career_objectives: z.string().trim().max(3000).default(""),
  professional_journey: z.string().trim().max(5000).default(""),
  avatar_url: z.string().trim().min(1).max(1000),
  cv_url: z.string().trim().min(1).max(1000),
  cv_filename: z.string().trim().min(1).max(200),
  location: z.string().trim().max(160),
  contact_email: z.string().trim().email().max(180),
  phone: z.string().trim().max(60).optional().nullable(),
  availability_status: z.enum([
    "available",
    "open_to_offers",
    "consulting",
    "unavailable",
  ]),
  availability_text: z.string().trim().max(260),
  years_experience: z.coerce.number().int().min(0).max(60),
  projects_completed: z.coerce.number().int().min(0).max(1000),
  papers_published: z.coerce.number().int().min(0).max(500),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(96).optional(),
  description: z.string().trim().max(300).optional().nullable(),
  accent_color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Valid hex color required")
    .default("#8b5cf6"),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const projectSchema = z.object({
  category_id: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().min(2).max(120).optional(),
  summary: z.string().trim().min(10).max(600),
  description: z.string().trim().min(10).max(20000),
  architecture_notes: z.string().trim().max(5000).optional().nullable(),
  tech_stack: z.array(z.string().trim().min(1).max(60)).default([]),
  metrics: z
    .array(
      z.object({
        label: z.string().trim().min(1).max(60),
        value: z.string().trim().min(1).max(60),
      })
    )
    .default([]),
  thumbnail_url: safeUrlSchema,
  screenshots: z.array(z.string().trim().min(1)).default([]),
  video_url: safeUrlSchema,
  github_url: safeUrlSchema,
  demo_url: safeUrlSchema,
  paper_url: safeUrlSchema,
  featured: z.boolean().default(false),
  status: z.enum(["published", "draft", "archived"]).default("published"),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const skillSchema = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.string().trim().min(2).max(80),
  proficiency: z.coerce.number().int().min(0).max(100),
  years_experience: z.coerce.number().min(0).max(50).default(1),
  description: z.string().trim().max(300).optional().nullable(),
  icon: z.string().trim().max(40).optional().nullable(),
  is_featured: z.boolean().default(false),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const experienceSchema = z.object({
  role: z.string().trim().min(2).max(140),
  company: z.string().trim().min(2).max(140),
  company_url: safeUrlSchema,
  location: z.string().trim().max(140).default(""),
  employment_type: z
    .enum(["full_time", "internship", "research", "contract", "freelance"])
    .default("full_time"),
  start_date: z.string().trim().min(4).max(30),
  end_date: z.string().trim().max(30).optional().nullable(),
  is_current: z.boolean().default(false),
  summary: z.string().trim().min(5).max(1500),
  highlights: z.array(z.string().trim().min(1).max(500)).default([]),
  technologies: z.array(z.string().trim().min(1).max(60)).default([]),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const educationSchema = z.object({
  institution: z.string().trim().min(2).max(160),
  degree: z.string().trim().min(2).max(140),
  field_of_study: z.string().trim().min(2).max(140),
  location: z.string().trim().max(140).default(""),
  start_date: z.string().trim().min(4).max(30),
  end_date: z.string().trim().max(30).optional().nullable(),
  gpa: z.string().trim().max(40).optional().nullable(),
  thesis_title: z.string().trim().max(300).optional().nullable(),
  coursework: z.array(z.string().trim().min(1).max(100)).default([]),
  honors: z.array(z.string().trim().min(1).max(140)).default([]),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const achievementSchema = z.object({
  title: z.string().trim().min(2).max(180),
  issuer: z.string().trim().min(2).max(140),
  achieved_date: z.string().trim().min(4).max(30),
  category: z.string().trim().min(2).max(60).default("Award"),
  description: z.string().trim().min(5).max(1000),
  credential_url: safeUrlSchema,
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const publicationSchema = z.object({
  title: z.string().trim().min(4).max(260),
  slug: z.string().trim().min(2).max(120).optional(),
  authors: z.array(z.string().trim().min(1).max(100)).min(1),
  venue: z.string().trim().min(2).max(200),
  publication_type: z
    .enum(["paper", "preprint", "whitepaper", "workshop", "patent"])
    .default("paper"),
  published_date: z.string().trim().min(4).max(30),
  abstract: z.string().trim().min(15).max(5000),
  doi: z.string().trim().max(120).optional().nullable(),
  arxiv_url: safeUrlSchema,
  pdf_url: safeUrlSchema,
  code_url: safeUrlSchema,
  tags: z.array(z.string().trim().min(1).max(60)).default([]),
  featured: z.boolean().default(false),
  status: z.enum(["published", "draft"]).default("published"),
});

export const blogPostSchema = z.object({
  title: z.string().trim().min(4).max(220),
  slug: z.string().trim().min(2).max(120).optional(),
  excerpt: z.string().trim().min(10).max(600),
  content: z.string().trim().min(20).max(40000),
  cover_image_url: safeUrlSchema,
  tags: z.array(z.string().trim().min(1).max(60)).default([]),
  reading_time_minutes: z.coerce.number().int().min(1).max(120).default(5),
  featured: z.boolean().default(false),
  status: z.enum(["published", "draft"]).default("published"),
});

export const socialLinkSchema = z.object({
  platform: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(80),
  url: z
    .string()
    .trim()
    .refine((v) => sanitizeUrl(v) !== null, "Valid http/https/mailto URL required"),
  icon: z.string().trim().min(1).max(40).default("globe"),
  is_visible: z.boolean().default(true),
  sort_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const knowledgeDocumentSchema = z.object({
  title: z.string().trim().min(2).max(200),
  source_type: z
    .enum(["cv", "project", "publication", "blog", "bio", "custom"])
    .default("custom"),
  source_ref_id: z.string().uuid().optional().nullable(),
  content: z.string().trim().min(10).max(30000),
  is_active: z.boolean().default(true),
});

export const siteSettingsSchema = z.object({
  site_title: z.string().trim().min(3).max(180),
  site_description: z.string().trim().min(10).max(400),
  seo_keywords: z.array(z.string().trim().min(1).max(60)).default([]),
  og_image_url: safeUrlSchema,
  canonical_url: z.string().trim().min(1).max(300),
  twitter_handle: z.string().trim().max(60).optional().nullable(),
  chatbot_enabled: z.boolean(),
  chatbot_name: z.string().trim().min(2).max(100),
  chatbot_welcome_message: z.string().trim().min(5).max(1000),
  chatbot_system_prompt: z.string().trim().min(10).max(6000),
  chatbot_suggested_questions: z.array(z.string().trim().min(3).max(160)).max(8),
  ai_model: z.string().trim().min(2).max(80),
  ai_temperature: z.coerce.number().min(0).max(1.5),
  ai_max_tokens: z.coerce.number().int().min(128).max(4096),
  ai_daily_budget_usd: z.coerce.number().min(0).max(1000),
  ai_monthly_budget_usd: z.coerce.number().min(0).max(10000),
  ai_rate_limit_per_min: z.coerce.number().int().min(1).max(120),
  analytics_enabled: z.boolean(),
  custom_cursor_enabled: z.boolean(),
});

export const chatRequestSchema = z.object({
  sessionToken: z.string().trim().min(8).max(128),
  message: z.string().trim().min(1, "Message cannot be empty").max(2000),
});

export const analyticsTrackSchema = z.object({
  path: z.string().trim().min(1).max(300),
  referrer: z.string().trim().max(500).optional().nullable(),
  device_type: z.enum(["desktop", "tablet", "mobile"]).default("desktop"),
  session_hash: z.string().trim().min(4).max(80),
});
