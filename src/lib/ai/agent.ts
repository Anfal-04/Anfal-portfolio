import {
  AIMessage,
  HumanMessage,
  SystemMessage,
  type BaseMessage,
} from "@langchain/core/messages";
import { MessagesAnnotation, StateGraph, START, END } from "@langchain/langgraph";
import { ToolNode, toolsCondition } from "@langchain/langgraph/prebuilt";
import { ChatOpenAI } from "@langchain/openai";
import { getRepository } from "@/lib/db";
import type { ChatbotSourceRef, SiteSettings } from "@/types/database";
import { estimateUsdCost } from "./embeddings";
import {
  createPortfolioTools,
  execGetContactInformation,
  execGetEducation,
  execGetExperience,
  execGetSkills,
  execSearchKnowledgeBase,
  execSearchProjects,
} from "./tools";
import { logServer } from "@/lib/security/logger";

export interface AgentRunCallbacks {
  onTool?: (toolName: string) => void;
  onToken?: (chunk: string) => void;
}

export interface AgentRunResult {
  answer: string;
  toolsUsed: string[];
  sources: ChatbotSourceRef[];
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCostUsd: number;
  model: string;
  mode: "openai_langgraph" | "grounded_local_rag";
}

function buildGroundedSystemPrompt(settings: SiteSettings, ownerName: string): string {
  return `${settings.chatbot_system_prompt}

STRICT GROUNDING RULES (NON-NEGOTIABLE):
1. You represent ${ownerName}. Always call the relevant portfolio tools (search_projects, get_skills, get_experience, get_education, get_contact_information, search_knowledge_base) BEFORE making factual claims about projects, skills, NLP/CV experience, degrees, publications, or hiring availability.
2. NEVER fabricate, extrapolate, or guess employers, degrees, certifications, metrics, publications, or technologies not returned by your tools.
3. If the portfolio database does not contain the requested information, clearly state: "That specific information isn't listed in the portfolio database." and suggest reaching out via the Contact section.
4. Format answers cleanly in Markdown with concise bullet points, links to project pages (e.g. /projects/<slug>), and code formatting where helpful.`;
}

/**
 * Executes a real LangGraph StateGraph (agent <-> ToolNode) when OPENAI_API_KEY is present.
 */
async function runOpenAiLangGraph(
  userMessage: string,
  history: Array<{ role: string; content: string }>,
  settings: SiteSettings,
  ownerName: string,
  callbacks: AgentRunCallbacks
): Promise<AgentRunResult> {
  const tools = createPortfolioTools();
  const toolNode = new ToolNode(tools);
  const modelName = settings.ai_model || "gpt-4o-mini";

  const llm = new ChatOpenAI({
    apiKey: process.env.OPENAI_API_KEY,
    model: modelName,
    temperature: settings.ai_temperature,
    maxTokens: settings.ai_max_tokens,
  }).bindTools(tools);

  let promptTokens = 0;
  let completionTokens = 0;
  const toolsUsed = new Set<string>();
  const sources: ChatbotSourceRef[] = [];

  const callModel = async (state: typeof MessagesAnnotation.State) => {
    const response = await llm.invoke(state.messages);
    const meta = (response as AIMessage).usage_metadata;
    if (meta) {
      promptTokens += meta.input_tokens ?? 0;
      completionTokens += meta.output_tokens ?? 0;
    }
    const calls = (response as AIMessage).tool_calls ?? [];
    for (const c of calls) {
      if (c.name) {
        toolsUsed.add(c.name);
        callbacks.onTool?.(c.name);
      }
    }
    return { messages: [response] };
  };

  const graph = new StateGraph(MessagesAnnotation)
    .addNode("agent", callModel)
    .addNode("tools", toolNode)
    .addEdge(START, "agent")
    .addConditionalEdges("agent", toolsCondition, {
      tools: "tools",
      [END]: END,
    })
    .addEdge("tools", "agent")
    .compile();

  const lcMessages: BaseMessage[] = [
    new SystemMessage(buildGroundedSystemPrompt(settings, ownerName)),
    ...history.slice(-10).map((m) =>
      m.role === "user"
        ? new HumanMessage(m.content)
        : new AIMessage(m.content)
    ),
    new HumanMessage(userMessage),
  ];

  const finalState = await graph.invoke(
    { messages: lcMessages },
    { recursionLimit: 8 }
  );

  // Extract knowledge base citations from tool messages if invoked
  for (const msg of finalState.messages) {
    if (msg._getType() === "tool" && typeof msg.content === "string") {
      try {
        const parsed = JSON.parse(msg.content);
        if (Array.isArray(parsed)) {
          for (const item of parsed.slice(0, 4)) {
            if (item && typeof item === "object" && "title" in item) {
              sources.push({
                title: String(item.title),
                source_type: String(
                  (item as Record<string, unknown>).source_type ||
                    (item as Record<string, unknown>).category ||
                    "portfolio_db"
                ),
                score:
                  typeof (item as Record<string, unknown>).score === "number"
                    ? Number((item as Record<string, unknown>).score)
                    : undefined,
              });
            }
          }
        }
      } catch {
        // Ignore non-array tool outputs
      }
    }
  }

  const lastMessage = finalState.messages.at(-1);
  const answer =
    typeof lastMessage?.content === "string"
      ? lastMessage.content
      : "I could not generate a response right now. Please try again.";

  // Stream synthesized tokens smoothly to the client UI
  const words = answer.split(/(\s+)/);
  for (let i = 0; i < words.length; i += 3) {
    callbacks.onToken?.(words.slice(i, i + 3).join(""));
  }

  const totalTokens = promptTokens + completionTokens;
  return {
    answer,
    toolsUsed: Array.from(toolsUsed),
    sources: sources.slice(0, 5),
    promptTokens,
    completionTokens,
    totalTokens,
    estimatedCostUsd: estimateUsdCost(modelName, promptTokens, completionTokens),
    model: modelName,
    mode: "openai_langgraph",
  };
}

/**
 * Strictly grounded deterministic tool-execution & RAG synthesis when OPENAI_API_KEY
 * is not yet configured. Zero fabrication — executes the exact same portfolio tools!
 */
async function runGroundedLocalRag(
  userMessage: string,
  callbacks: AgentRunCallbacks
): Promise<AgentRunResult> {
  const q = userMessage.toLowerCase();
  const repo = getRepository();
  const profile = await repo.getProfile();
  const toolsUsed: string[] = [];
  const sources: ChatbotSourceRef[] = [];
  const sections: string[] = [];

  const wantsContact =
    /\b(hire|hiring|contact|email|available|availability|freelance|consult|reach|linkedin|github|cv|resume)\b/.test(
      q
    );
  const wantsProjects =
    /\b(project|projects|built|build|impressive|strongest|portfolio|rag|vision|nlp|cortex|spectra|medlexicon|demo)\b/.test(
      q
    );
  const wantsSkills =
    /\b(skill|skills|tech|technology|technologies|stack|python|pytorch|tensorflow|nlp|computer vision|deep learning|machine learning|langgraph|backend)\b/.test(
      q
    );
  const wantsExperience =
    /\b(experience|work|job|company|companies|career|intern|internship|achievement|award|history)\b/.test(
      q
    );
  const wantsEducation =
    /\b(education|degree|university|college|study|thesis|gpa|school|academic)\b/.test(
      q
    );
  const wantsResearch =
    /\b(research|paper|papers|publication|publications|article|blog|preprint|pdf)\b/.test(
      q
    );
  const wantsAbout =
    /\b(who|about|tell me|engineer|introduce|summary|background|bio)\b/.test(q);

  // Execute relevant real DB tools
  if (wantsAbout || (!wantsContact && !wantsProjects && !wantsSkills && !wantsExperience && !wantsEducation && !wantsResearch)) {
    callbacks.onTool?.("search_knowledge_base");
    toolsUsed.push("search_knowledge_base");
    const hits = await execSearchKnowledgeBase({ query: userMessage });
    hits.forEach((h) =>
      sources.push({ title: h.title, source_type: h.source_type, score: h.score })
    );

    sections.push(
      `### About **${profile.full_name}**\n**${profile.headline}**\n\n${profile.short_bio}\n\n- **Experience:** ${profile.years_experience}+ years · ${profile.projects_completed}+ AI/ML systems · ${profile.papers_published} publications\n- **Location:** ${profile.location}\n- **Availability:** ${profile.availability_text}`
    );
  }

  if (wantsProjects) {
    callbacks.onTool?.("search_projects");
    toolsUsed.push("search_projects");
    const wantsMostImpressive = /\b(most impressive|strongest|best|top|flagship)\b/.test(q);
    const topicMatch = q.match(/\b(nlp|vision|rag|langgraph|pytorch|mlops|clinical|defect)\b/);
    const projects = await execSearchProjects({
      query: wantsMostImpressive ? undefined : topicMatch?.[0],
      featured_only: wantsMostImpressive,
    });
    const finalProjects =
      projects.length > 0 ? projects : await execSearchProjects({ featured_only: true });

    if (finalProjects.length > 0) {
      finalProjects.slice(0, 4).forEach((p) =>
        sources.push({ title: p.title, source_type: "project" })
      );
      const list = finalProjects
        .slice(0, 4)
        .map((p) => {
          const metricStr = p.metrics.map((m) => `${m.label}: **${m.value}**`).join(" · ");
          return `- **[${p.title}](${p.url})** (${p.category}): ${p.summary}${
            metricStr ? `\n  - Metrics: ${metricStr}` : ""
          }\n  - Stack: \`${p.tech_stack.join("`, `")}\``;
        })
        .join("\n");
      sections.push(`### Verified AI/ML Projects\n${list}`);
    } else {
      sections.push(
        "No matching published projects were found in the portfolio database for that specific filter."
      );
    }
  }

  if (wantsSkills) {
    callbacks.onTool?.("get_skills");
    toolsUsed.push("get_skills");
    const domainFilter = q.match(
      /\b(nlp|computer vision|vision|deep learning|machine learning|python|pytorch|tensorflow|automation|backend)\b/
    )?.[0];
    const skills = await execGetSkills({ category: domainFilter });
    const allSkills = skills.length > 0 ? skills : await execGetSkills({});

    sources.push({ title: "Technical Skills Matrix", source_type: "skills_db" });

    if (domainFilter && skills.length === 0) {
      sections.push(
        `No skill specifically matching \`${domainFilter}\` was found in the database. Here are the verified capabilities currently listed:`
      );
    }

    const grouped = new Map<string, typeof allSkills>();
    for (const s of allSkills) {
      const arr = grouped.get(s.category) ?? [];
      arr.push(s);
      grouped.set(s.category, arr);
    }
    const skillLines = Array.from(grouped.entries())
      .map(
        ([cat, items]) =>
          `- **${cat}:** ${items
            .map((i) => `${i.name} (${i.proficiency_percent}%, ${i.years_experience}y)`)
            .join("; ")}`
      )
      .join("\n");
    sections.push(`### Technical Skills & Stack\n${skillLines}`);
  }

  if (wantsExperience) {
    callbacks.onTool?.("get_experience");
    toolsUsed.push("get_experience");
    const expData = await execGetExperience({});
    sources.push({ title: "Work History & Achievements", source_type: "experience_db" });
    const expLines = expData.experience
      .map(
        (e) =>
          `- **${e.role}** at **${e.company}** (${e.period})\n  ${e.summary}`
      )
      .join("\n");
    sections.push(`### Experience & Work History\n${expLines}`);
  }

  if (wantsEducation) {
    callbacks.onTool?.("get_education");
    toolsUsed.push("get_education");
    const edu = await execGetEducation();
    sources.push({ title: "Education Records", source_type: "education_db" });
    if (edu.length > 0) {
      sections.push(
        `### Education\n${edu
          .map(
            (e) =>
              `- **${e.degree} in ${e.field_of_study}** — ${e.institution} (${e.period})${
                e.thesis_title ? `\n  - Thesis: *${e.thesis_title}*` : ""
              }`
          )
          .join("\n")}`
      );
    } else {
      sections.push("No education entries are currently stored in the database.");
    }
  }

  if (wantsResearch) {
    callbacks.onTool?.("search_knowledge_base");
    if (!toolsUsed.includes("search_knowledge_base")) {
      toolsUsed.push("search_knowledge_base");
    }
    const [pubs, blogs] = await Promise.all([
      repo.listPublications(false),
      repo.listBlogPosts(false),
    ]);
    pubs.forEach((p) => sources.push({ title: p.title, source_type: "publication" }));
    const pubText = pubs
      .map((p) => `- **${p.title}** — *${p.venue}* (${p.published_date})`)
      .join("\n");
    const blogText = blogs
      .map((b) => `- **[${b.title}](/research/${b.slug})** (${b.reading_time_minutes} min read)`)
      .join("\n");
    sections.push(
      `### Research & Publications\n${pubText || "No publications listed."}\n\n### Technical Articles\n${blogText || "No blog articles listed."}`
    );
  }

  if (wantsContact) {
    callbacks.onTool?.("get_contact_information");
    toolsUsed.push("get_contact_information");
    const contact = await execGetContactInformation();
    sources.push({ title: "Contact & Availability", source_type: "profile_db" });
    const links = contact.social_links
      .map((l) => `[${l.platform}](${l.url})`)
      .join(" · ");
    sections.push(
      `### Hiring & Contact Information\n- **Status:** ${contact.availability_text}\n- **Email:** \`${contact.contact_email}\`\n- **Location:** ${contact.location}\n- **CV:** [Download CV](${contact.cv_download_url})\n- **Profiles:** ${links}\n- Or use the [Contact Form](/#contact) directly on this page.`
    );
  }

  if (sections.length === 0) {
    sections.push(
      `I checked the live portfolio database for "${userMessage}", and that specific detail isn't currently recorded. You can ask about **${profile.full_name}'s** projects, NLP/CV skills, experience, education, research publications, or hiring availability.`
    );
  }

  const answer = `${sections.join("\n\n")}\n\n---\n*Grounded directly in live database tools (\`${toolsUsed.join("`, `")}\`). Configure \`OPENAI_API_KEY\` on the server to enable full LangGraph LLM synthesis.*`;

  const chunks = answer.split(/(\s+)/);
  for (let i = 0; i < chunks.length; i += 4) {
    callbacks.onToken?.(chunks.slice(i, i + 4).join(""));
  }

  return {
    answer,
    toolsUsed,
    sources: sources.slice(0, 5),
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    estimatedCostUsd: 0,
    model: "grounded-local-rag",
    mode: "grounded_local_rag",
  };
}

/**
 * Main entry point for the portfolio AI Personal Assistant.
 */
export async function runPortfolioAssistant(
  userMessage: string,
  history: Array<{ role: string; content: string }>,
  callbacks: AgentRunCallbacks = {}
): Promise<AgentRunResult> {
  const repo = getRepository();
  const [settings, profile] = await Promise.all([
    repo.getSiteSettings(),
    repo.getProfile(),
  ]);

  if (process.env.OPENAI_API_KEY) {
    try {
      return await runOpenAiLangGraph(
        userMessage,
        history,
        settings,
        profile.full_name,
        callbacks
      );
    } catch (error) {
      logServer("error", {
        event: "openai_langgraph_failed_using_grounded_fallback",
        error,
      });
    }
  }

  return runGroundedLocalRag(userMessage, callbacks);
}
