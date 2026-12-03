-- =============================================================================
-- 004_seed_placeholder_data.sql
-- Realistic, clearly separated placeholder content for fresh Supabase setups.
-- Replace all personal details via /admin after first login.
-- =============================================================================

INSERT INTO public.profile (
  id, full_name, headline, tagline, short_bio, full_bio,
  career_objectives, professional_journey, avatar_url, cv_url, cv_filename,
  location, contact_email, phone, availability_status, availability_text,
  years_experience, projects_completed, papers_published
) VALUES (
  '11111111-1111-4111-8111-111111111111',
  'Alexander Vance',
  'Senior AI/ML Engineer & Applied Research Architect',
  'Architecting production LLM agents, multimodal deep learning systems, and low-latency neural inference infrastructure.',
  'AI/ML Engineer specializing in Retrieval-Augmented Generation, LangGraph multi-agent orchestration, PyTorch model optimization, and end-to-end MLOps. (Placeholder profile — customize in /admin.)',
  'Placeholder biography: Dedicated AI/ML Engineer focused on bridging frontier machine learning research and resilient production software. Experience spans large language model fine-tuning (LoRA/QLoRA), semantic vector search with pgvector, real-time computer vision inference with TensorRT, and automated evaluation harnesses. Update this section directly in the Admin Dashboard to reflect your verified biography.',
  'Lead applied AI engineering initiatives that deliver measurable reliability, interpretable reasoning, and sub-100ms inference at scale.',
  'Started in software systems and statistical modeling before transitioning into deep learning, NLP transformers, and autonomous agent workflows. Replace these milestones with your verified career timeline in /admin.',
  '/images/profile.jpg',
  '/uploads/sample-cv.pdf',
  'Alexander_Vance_AI_ML_CV_Placeholder.pdf',
  'San Francisco, CA / Remote',
  'contact@neuralfolio.dev',
  '+1 (555) 019-2834',
  'available',
  'Open to Senior AI/ML Engineering roles & selective advisory engagements',
  5,
  18,
  4
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.site_settings (
  id, site_title, site_description, seo_keywords, og_image_url, canonical_url,
  twitter_handle, chatbot_enabled, chatbot_name, chatbot_welcome_message,
  chatbot_system_prompt, chatbot_suggested_questions, ai_model, ai_temperature,
  ai_max_tokens, ai_daily_budget_usd, ai_monthly_budget_usd, ai_rate_limit_per_min,
  analytics_enabled, custom_cursor_enabled
) VALUES (
  '22222222-2222-4222-8222-222222222222',
  'Alexander Vance — AI/ML Engineer & Applied Research Portfolio',
  'Production AI/ML engineering portfolio showcasing deep learning architectures, LangGraph RAG systems, computer vision pipelines, research publications, and an interactive AI assistant.',
  '["AI Engineer","Machine Learning","Deep Learning","NLP","Computer Vision","PyTorch","LangGraph","RAG","Portfolio"]'::jsonb,
  '/images/profile.jpg',
  'http://localhost:3000',
  '@neuralfolio',
  TRUE,
  'ARIA — AI Digital Representative',
  'Hello! I am ARIA, the AI personal assistant grounded directly in this portfolio database. Ask me about projects, technical skills, NLP/CV experience, publications, or hiring availability.',
  'You are ARIA, the official AI representative for the portfolio owner. Always answer strictly using retrieved tool outputs and knowledge base documents. Never invent qualifications, degrees, companies, projects, metrics, or publications. If information is not present in the database, state clearly that it is unavailable and offer relevant verified information or contact options.',
  '["Tell me about this engineer.","What are his strongest AI/ML projects?","Does he have experience with NLP?","Which technologies does he use?","Can I hire him?","Show me his most impressive project."]'::jsonb,
  'gpt-4o-mini',
  0.20,
  900,
  5.00,
  50.00,
  15,
  TRUE,
  TRUE
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.project_categories (id, name, slug, description, accent_color, sort_order) VALUES
  ('31111111-1111-4111-8111-111111111111', 'LLMs & Agentic RAG', 'llms-agentic-rag', 'LangGraph multi-agent orchestration, pgvector retrieval, and grounded generation', '#8b5cf6', 1),
  ('32222222-2222-4222-8222-222222222222', 'Computer Vision', 'computer-vision', 'Real-time vision transformers, 3D perception, and edge TensorRT optimization', '#06b6d4', 2),
  ('33333333-3333-4333-8333-333333333333', 'NLP & Speech', 'nlp-speech', 'Domain fine-tuned transformers, entity extraction, and multilingual embeddings', '#3b82f6', 3),
  ('34444444-4444-4444-8444-444444444444', 'MLOps & Automation', 'mlops-automation', 'Distributed training pipelines, evaluation harnesses, and scalable inference APIs', '#a855f7', 4)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.social_links (platform, label, url, icon, is_visible, sort_order) VALUES
  ('GitHub', 'github.com/neuralfolio-placeholder', 'https://github.com', 'github', TRUE, 1),
  ('LinkedIn', 'linkedin.com/in/neuralfolio-placeholder', 'https://linkedin.com', 'linkedin', TRUE, 2),
  ('Google Scholar', 'Research Profile', 'https://scholar.google.com', 'graduation-cap', TRUE, 3),
  ('X / Twitter', '@neuralfolio', 'https://x.com', 'twitter', TRUE, 4)
ON CONFLICT DO NOTHING;
