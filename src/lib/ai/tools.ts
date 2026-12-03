import { tool } from "@langchain/core/tools";
import { z } from "zod";
import { getRepository } from "@/lib/db";
import { generateEmbedding } from "./embeddings";

/**
 * Pure executable functions powering both LangGraph ToolNode and grounded fallback.
 */
export async function execSearchProjects(args: {
  query?: string;
  category?: string;
  featured_only?: boolean;
}) {
  const repo = getRepository();
  const all = await repo.listProjects(false);
  const q = args.query?.toLowerCase().trim();
  const cat = args.category?.toLowerCase().trim();

  const matches = all.filter((p) => {
    if (args.featured_only && !p.featured) return false;
    if (
      cat &&
      !(
        p.category?.name.toLowerCase().includes(cat) ||
        p.category?.slug.toLowerCase().includes(cat)
      )
    ) {
      return false;
    }
    if (q) {
      const hay = `${p.title} ${p.summary} ${p.description} ${p.tech_stack.join(
        " "
      )} ${p.category?.name ?? ""}`.toLowerCase();
      const tokens = q.split(/\s+/).filter((t) => t.length > 1);
      if (!tokens.some((tok) => hay.includes(tok))) return false;
    }
    return true;
  });

  return matches.map((p) => ({
    title: p.title,
    slug: p.slug,
    url: `/projects/${p.slug}`,
    category: p.category?.name ?? "AI/ML",
    featured: p.featured,
    summary: p.summary,
    tech_stack: p.tech_stack,
    metrics: p.metrics,
    architecture: p.architecture_notes,
    github_url: p.github_url,
    demo_url: p.demo_url,
  }));
}

export async function execGetSkills(args: { category?: string }) {
  const repo = getRepository();
  const all = await repo.listSkills();
  const cat = args.category?.toLowerCase().trim();
  const filtered = cat
    ? all.filter(
        (s) =>
          s.category.toLowerCase().includes(cat) ||
          s.name.toLowerCase().includes(cat) ||
          (s.description ?? "").toLowerCase().includes(cat)
      )
    : all;

  return filtered.map((s) => ({
    name: s.name,
    category: s.category,
    proficiency_percent: s.proficiency,
    years_experience: s.years_experience,
    details: s.description,
    featured: s.is_featured,
  }));
}

export async function execGetExperience(args: { employment_type?: string }) {
  const repo = getRepository();
  const [experience, achievements] = await Promise.all([
    repo.listExperience(),
    repo.listAchievements(),
  ]);

  const type = args.employment_type?.toLowerCase().trim();
  const filtered = type
    ? experience.filter((e) => e.employment_type.toLowerCase() === type)
    : experience;

  return {
    experience: filtered.map((e) => ({
      role: e.role,
      company: e.company,
      location: e.location,
      type: e.employment_type,
      period: `${e.start_date} to ${e.is_current ? "Present" : e.end_date || "N/A"}`,
      summary: e.summary,
      highlights: e.highlights,
      technologies: e.technologies,
    })),
    achievements: achievements.map((a) => ({
      title: a.title,
      issuer: a.issuer,
      date: a.achieved_date,
      category: a.category,
      description: a.description,
    })),
  };
}

export async function execGetEducation() {
  const repo = getRepository();
  const education = await repo.listEducation();
  return education.map((ed) => ({
    institution: ed.institution,
    degree: ed.degree,
    field_of_study: ed.field_of_study,
    location: ed.location,
    period: `${ed.start_date} to ${ed.end_date || "Present"}`,
    gpa: ed.gpa,
    thesis_title: ed.thesis_title,
    coursework: ed.coursework,
    honors: ed.honors,
  }));
}

export async function execGetContactInformation() {
  const repo = getRepository();
  const [profile, socialLinks] = await Promise.all([
    repo.getProfile(),
    repo.listSocialLinks(false),
  ]);
  return {
    full_name: profile.full_name,
    headline: profile.headline,
    location: profile.location,
    contact_email: profile.contact_email,
    availability_status: profile.availability_status,
    availability_text: profile.availability_text,
    cv_download_url: profile.cv_url,
    contact_form_anchor: "/#contact",
    social_links: socialLinks.map((s) => ({
      platform: s.platform,
      url: s.url,
    })),
  };
}

export async function execSearchKnowledgeBase(args: { query: string }) {
  const repo = getRepository();
  const queryEmbedding = await generateEmbedding(args.query);
  const hits = await repo.searchKnowledgeDocuments(args.query, queryEmbedding, 5);
  return hits;
}

/**
 * Builds the official LangGraph / LangChain toolset bound to the AI Agent.
 */
export function createPortfolioTools() {
  const search_projects = tool(
    async (input) => JSON.stringify(await execSearchProjects(input)),
    {
      name: "search_projects",
      description:
        "Search the portfolio owner's published AI/ML projects by keyword, technology stack, domain category, or featured flag.",
      schema: z.object({
        query: z
          .string()
          .optional()
          .describe("Keyword or technology such as NLP, RAG, PyTorch, vision, LangGraph"),
        category: z
          .string()
          .optional()
          .describe("Optional project category filter"),
        featured_only: z
          .boolean()
          .optional()
          .describe("Return only featured flagship projects when true"),
      }),
    }
  );

  const get_skills = tool(
    async (input) => JSON.stringify(await execGetSkills(input)),
    {
      name: "get_skills",
      description:
        "Retrieve the engineer's technical skills, proficiency levels, and years of experience, optionally filtered by domain (e.g. NLP, Computer Vision, Machine Learning, Deep Learning, Python, PyTorch, AI Automation, Backend).",
      schema: z.object({
        category: z
          .string()
          .optional()
          .describe("Optional skill category or keyword filter"),
      }),
    }
  );

  const get_experience = tool(
    async (input) => JSON.stringify(await execGetExperience(input)),
    {
      name: "get_experience",
      description:
        "Retrieve professional work history, internships, research positions, impact highlights, and notable achievements.",
      schema: z.object({
        employment_type: z
          .string()
          .optional()
          .describe("Optional filter: full_time, internship, research, contract, freelance"),
      }),
    }
  );

  const get_education = tool(
    async () => JSON.stringify(await execGetEducation()),
    {
      name: "get_education",
      description:
        "Retrieve academic degrees, institutions, GPA, thesis titles, honors, and coursework.",
      schema: z.object({}),
    }
  );

  const get_contact_information = tool(
    async () => JSON.stringify(await execGetContactInformation()),
    {
      name: "get_contact_information",
      description:
        "Retrieve hiring availability status, contact email, location, CV link, and verified social media profiles.",
      schema: z.object({}),
    }
  );

  const search_knowledge_base = tool(
    async (input) => JSON.stringify(await execSearchKnowledgeBase(input)),
    {
      name: "search_knowledge_base",
      description:
        "Semantic RAG search over biography, CV chunks, research publications, technical blog articles, and custom uploaded documents.",
      schema: z.object({
        query: z.string().describe("Semantic question or topic to retrieve"),
      }),
    }
  );

  return [
    search_projects,
    get_skills,
    get_experience,
    get_education,
    get_contact_information,
    search_knowledge_base,
  ];
}
