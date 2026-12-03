import { NextRequest, NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth/session";
import { getRepository } from "@/lib/db";
import { knowledgeDocumentSchema } from "@/lib/validation/schemas";
import { sanitizeText } from "@/lib/security/sanitize";
import { chunkText, generateEmbedding } from "@/lib/ai/embeddings";

export const dynamic = "force-dynamic";

export async function GET() {
  const { errorResponse } = await requireAdminApi();
  if (errorResponse) return errorResponse;
  const documents = await getRepository().listKnowledgeDocuments();
  return NextResponse.json({ documents });
}

export async function POST(request: NextRequest) {
  const { errorResponse } = await requireAdminApi(["super_admin", "admin"]);
  if (errorResponse) return errorResponse;

  const body = await request.json();
  const parsed = knowledgeDocumentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const repo = getRepository();
  const pieces = chunkText(sanitizeText(d.content, 30000));
  const createdDocs = [];

  for (let i = 0; i < pieces.length; i++) {
    const title =
      pieces.length > 1
        ? `${sanitizeText(d.title, 180)} (Part ${i + 1})`
        : sanitizeText(d.title, 200);
    const embedding = await generateEmbedding(`${title}\n${pieces[i]}`);
    const created = await repo.createKnowledgeDocument({
      title,
      source_type: d.source_type,
      source_ref_id: d.source_ref_id ?? null,
      content: pieces[i],
      chunk_index: i,
      embedding,
      metadata: { manual: true },
      is_active: d.is_active,
    });
    createdDocs.push(created);
  }

  return NextResponse.json({ documents: createdDocs }, { status: 201 });
}
