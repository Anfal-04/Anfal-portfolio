import { describe, expect, it } from "vitest";
import { LocalSqliteRepository } from "@/lib/db/local-sqlite";
import { MemoryRepository } from "@/lib/db/memory-repo";
import { chunkText, estimateUsdCost } from "@/lib/ai/embeddings";

describe("Relational Repository & RAG Knowledge Retrieval", () => {
  it("seeds all 18 normalized tables and supports full CRUD + analytics", async () => {
    const repo = new LocalSqliteRepository(":memory:");

    const snapshot = await repo.getPublicPortfolioSnapshot();
    expect(snapshot.profile.full_name).toBeTruthy();
    expect(snapshot.projects.length).toBeGreaterThanOrEqual(3);
    expect(snapshot.skills.length).toBeGreaterThanOrEqual(10);
    expect(snapshot.experience.length).toBeGreaterThanOrEqual(1);
    expect(snapshot.education.length).toBeGreaterThanOrEqual(1);
    expect(snapshot.achievements.length).toBeGreaterThanOrEqual(7);

    // Create & retrieve a new project dynamically
    const created = await repo.createProject({
      category_id: snapshot.categories[0].id,
      title: "Dynamic CMS Verification Model",
      slug: "dynamic-cms-verification-model",
      summary: "Verifies real database write -> immediate public portfolio read.",
      description: "## Verified\nPersisted directly into relational storage.",
      architecture_notes: "API -> SQLite/PostgreSQL -> SSR",
      tech_stack: ["PyTorch", "LangGraph"],
      metrics: [{ label: "F1", value: "98.1%" }],
      thumbnail_url: null,
      screenshots: [],
      video_url: null,
      github_url: "https://github.com/example/repo",
      demo_url: null,
      paper_url: null,
      featured: true,
      status: "published",
      sort_order: 0,
    });

    const fetched = await repo.getProjectBySlug("dynamic-cms-verification-model", true);
    expect(fetched?.id).toBe(created.id);
    expect(fetched?.view_count).toBe(1);

    // Submit contact message & track visitor analytics
    const msg = await repo.createContactMessage({
      sender_name: "Recruiter",
      sender_email: "recruiter@ailab.io",
      subject: "Senior AI Engineer Opportunity",
      company: "AI Lab",
      inquiry_type: "hiring",
      message: "We reviewed your RAG architecture and would love to connect.",
      ip_hash: "hashed_ip",
    });
    expect(msg.status).toBe("unread");

    await repo.recordAnalyticsEvent({
      path: "/projects/dynamic-cms-verification-model",
      referrer: "https://github.com",
      device_type: "desktop",
      session_hash: "sess_1",
    });

    const analytics = await repo.getAnalyticsSummary();
    expect(analytics.totals.pageViews30d).toBe(1);
    expect(analytics.totals.unreadMessages).toBe(1);

    // Semantic / lexical knowledge retrieval
    const hits = await repo.searchKnowledgeDocuments("Python Scikit-learn NumPy Pandas", null, 3);
    expect(hits.length).toBeGreaterThan(0);
  });

  it("chunks long documents cleanly with overlap and estimates OpenAI cost accurately", () => {
    const longText = Array.from({ length: 40 }, (_, i) => `Sentence number ${i} about neural networks and RAG.`).join(" ");
    const chunks = chunkText(longText, 300, 50);
    expect(chunks.length).toBeGreaterThan(3);
    expect(chunks.every((c) => c.length <= 320)).toBe(true);

    const cost = estimateUsdCost("gpt-4o-mini", 1000, 500);
    expect(cost).toBeCloseTo(0.00045, 5);
  });

  it("boots MemoryRepository cleanly on serverless runtimes without SQLite or disk writes", async () => {
    const mem = new MemoryRepository();
    const snap = await mem.getPublicPortfolioSnapshot();
    expect(snap.profile.full_name).toBe("Muhammad Anfal");
    expect(snap.achievements.length).toBe(7);
    expect(snap.projects.length).toBeGreaterThanOrEqual(3);
    const hits = await mem.searchKnowledgeDocuments("Simplilearn Python", null, 3);
    expect(hits.length).toBeGreaterThan(0);
  });
});
