-- =============================================================================
-- 003_vector_search_rpc.sql
-- pgvector Semantic Similarity Search RPC for LangGraph RAG Pipeline
-- =============================================================================

CREATE OR REPLACE FUNCTION public.match_knowledge_documents(
  query_embedding VECTOR(1536),
  match_threshold FLOAT DEFAULT 0.25,
  match_count INT DEFAULT 6
)
RETURNS TABLE (
  id UUID,
  title TEXT,
  source_type TEXT,
  content TEXT,
  metadata JSONB,
  similarity FLOAT
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
  RETURN QUERY
  SELECT
    kd.id,
    kd.title,
    kd.source_type,
    kd.content,
    kd.metadata,
    (1 - (kd.embedding <=> query_embedding))::FLOAT AS similarity
  FROM public.knowledge_documents kd
  WHERE kd.is_active = TRUE
    AND kd.embedding IS NOT NULL
    AND (1 - (kd.embedding <=> query_embedding)) > match_threshold
  ORDER BY kd.embedding <=> query_embedding ASC
  LIMIT match_count;
END;
$$;
