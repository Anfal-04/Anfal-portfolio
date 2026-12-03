import { getRepository } from "@/lib/db";
import type { KnowledgeDocument } from "@/types/database";
import { chunkText, generateEmbedding } from "./embeddings";

export async function syncPortfolioKnowledgeBase(): Promise<{
  indexedCount: number;
  embeddedWithOpenAI: boolean;
}> {
  const repo = getRepository();
  const snapshot = await repo.getPublicPortfolioSnapshot();
  const rawDocs: Array<{
    title: string;
    source_type: KnowledgeDocument["source_type"];
    source_ref_id: string | null;
    content: string;
    metadata: Record<string, unknown>;
  }> = [];

  // 1. Profile & Biography
  const p = snapshot.profile;
  rawDocs.push({
    title: `Profile & Biography — ${p.full_name}`,
    source_type: "bio",
    source_ref_id: p.id,
    content: [
      `Name: ${p.full_name}`,
      `Headline: ${p.headline}`,
      `Tagline: ${p.tagline}`,
      `Short Bio: ${p.short_bio}`,
      `Full Biography: ${p.full_bio}`,
      `Professional Journey: ${p.professional_journey}`,
      `Career Objectives: ${p.career_objectives}`,
      `Location: ${p.location}`,
      `Availability: ${p.availability_status} — ${p.availability_text}`,
      `Experience: ${p.years_experience} years, ${p.projects_completed} projects completed, ${p.papers_published} publications`,
      `Contact Email: ${p.contact_email}`,
      `CV Download: ${p.cv_url}`,
    ].join("\n"),
    metadata: { section: "profile" },
  });

  // 2. Projects
  for (const proj of snapshot.projects) {
    rawDocs.push({
      title: `Project: ${proj.title}`,
      source_type: "project",
      source_ref_id: proj.id,
      content: [
        `Project Title: ${proj.title}`,
        `Category: ${proj.category?.name || "AI/ML"}`,
        `Featured: ${proj.featured ? "Yes" : "No"}`,
        `Summary: ${proj.summary}`,
        `Tech Stack: ${proj.tech_stack.join(", ")}`,
        `Metrics: ${proj.metrics.map((m) => `${m.label}: ${m.value}`).join(" | ")}`,
        `Architecture: ${proj.architecture_notes || "N/A"}`,
        `Links: GitHub=${proj.github_url || "N/A"}, Demo=${proj.demo_url || "N/A"}, Page=/projects/${proj.slug}`,
        `Details:\n${proj.description}`,
      ].join("\n"),
      metadata: { slug: proj.slug, featured: proj.featured },
    });
  }

  // 3. Publications
  for (const pub of snapshot.publications) {
    rawDocs.push({
      title: `Publication: ${pub.title}`,
      source_type: "publication",
      source_ref_id: pub.id,
      content: [
        `Publication: ${pub.title}`,
        `Authors: ${pub.authors.join(", ")}`,
        `Venue: ${pub.venue} (${pub.published_date})`,
        `Type: ${pub.publication_type}`,
        `Tags: ${pub.tags.join(", ")}`,
        `Abstract: ${pub.abstract}`,
        `PDF: ${pub.pdf_url || "N/A"}, arXiv: ${pub.arxiv_url || "N/A"}`,
      ].join("\n"),
      metadata: { slug: pub.slug },
    });
  }

  // 4. Technical Blogs
  for (const post of snapshot.blogPosts) {
    rawDocs.push({
      title: `Article: ${post.title}`,
      source_type: "blog",
      source_ref_id: post.id,
      content: [
        `Article: ${post.title}`,
        `Tags: ${post.tags.join(", ")}`,
        `Excerpt: ${post.excerpt}`,
        `URL: /research/${post.slug}`,
        `Body:\n${post.content}`,
      ].join("\n"),
      metadata: { slug: post.slug },
    });
  }

  // Chunk & embed
  const finalChunks: Array<
    Omit<KnowledgeDocument, "id" | "created_at" | "updated_at">
  > = [];
  let embeddedAny = false;

  for (const doc of rawDocs) {
    const pieces = chunkText(doc.content);
    for (let i = 0; i < pieces.length; i++) {
      const embedding = await generateEmbedding(`${doc.title}\n${pieces[i]}`);
      if (embedding) embeddedAny = true;
      finalChunks.push({
        title: pieces.length > 1 ? `${doc.title} (Part ${i + 1})` : doc.title,
        source_type: doc.source_type,
        source_ref_id: doc.source_ref_id,
        content: pieces[i],
        chunk_index: i,
        embedding,
        metadata: { ...doc.metadata, auto_synced: true },
        is_active: true,
      });
    }
  }

  const indexedCount = await repo.replaceAutoKnowledgeDocuments(finalChunks);
  return { indexedCount, embeddedWithOpenAI: embeddedAny };
}
