# Production Deployment Guide (Supabase + Vercel)

This guide deploys NeuralFolio to production using **Supabase** (PostgreSQL + `pgvector` + Auth + Storage) and **Vercel** (Next.js App Router).

---

## 1. Provision Supabase Project

1. Create a new project at [supabase.com](https://supabase.com).
2. Open **SQL Editor** and run the migration scripts sequentially:
   - `supabase/migrations/001_initial_schema.sql` — enables `pgcrypto` + `vector`, creates all 18 normalized tables, constraints, triggers, and HNSW vector index.
   - `supabase/migrations/002_rls_policies.sql` — enables Row-Level Security across all tables and provisions public/admin storage buckets (`portfolio-media`, `portfolio-documents`).
   - `supabase/migrations/003_vector_search_rpc.sql` — installs the `match_knowledge_documents` pgvector RPC.
   - `supabase/migrations/004_seed_placeholder_data.sql` — seeds initial starter content (replace via `/admin`).
3. Collect your credentials from **Project Settings -> API**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (keep strictly server-side!)

---

## 2. Bootstrap Your Super-Admin Account

With the Supabase environment variables set locally in `.env.local`:

```bash
npm run db:seed
```

This creates (or locates) your email/password in **Supabase Auth** and links `auth_user_id` into `public.admin_users` with `role = 'super_admin'`.

---

## 3. Configure OpenAI & Budget Guardrails

1. Generate an API key in your OpenAI dashboard and set `OPENAI_API_KEY` (server-side only — **never** prefix with `NEXT_PUBLIC_`).
2. Configure spend ceilings in environment variables and tune anytime in `/admin -> AI Agent, RAG & SEO`:
   - `AI_MAX_TOKENS_PER_RESPONSE` (default `900`)
   - `AI_DAILY_BUDGET_USD` (default `5.00`)
   - `AI_MONTHLY_BUDGET_USD` (default `50.00`)
   - `AI_RATE_LIMIT_PER_MINUTE` (default `15`)
3. After signing into `/admin`, open **AI Agent, RAG & SEO** and click **Sync & Re-Embed Portfolio DB** to generate 1536-dimensional `text-embedding-3-small` vectors inside `public.knowledge_documents`.

---

## 4. Deploy to Vercel

1. Push this repository to GitHub/GitLab/Bitbucket and import it into Vercel.
2. Set the following **Environment Variables** in Vercel Project Settings:

| Variable | Required | Scope |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Production (`https://yourdomain.com`) |
| `DATABASE_PROVIDER` | Yes | `supabase` |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Public + Server |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Public + Server |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | Server-only (Encrypted) |
| `OPENAI_API_KEY` | Recommended | Server-only (Encrypted) |
| `OPENAI_CHAT_MODEL` | Optional | `gpt-4o-mini` |
| `OPENAI_EMBEDDING_MODEL` | Optional | `text-embedding-3-small` |
| `ADMIN_SESSION_SECRET` | Yes | 64-char random hex secret |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `CONTACT_NOTIFICATION_EMAIL` | Optional | Contact form email delivery |

3. `vercel.json` automatically grants 60s execution windows to `/api/chat` and `/api/admin/knowledge/sync` for LangGraph tool streaming and batch embedding.

---

## 5. Post-Deployment Verification Checklist

- [ ] Visit `https://yourdomain.com/api/health` and confirm `"databaseProvider": "supabase"` and `"openAiConfigured": true`.
- [ ] Verify `/sitemap.xml` and `/robots.txt` return valid production URLs.
- [ ] Sign in at `/admin/login`, replace placeholder profile/projects/CV, and click **Sync & Re-Embed Portfolio DB**.
- [ ] Open the floating AI widget on `/` and verify streaming LangGraph tool invocations and grounded responses.
- [ ] Submit a test inquiry in `#contact` and confirm it arrives inside `/admin -> Messages & Social`.

## Firebase backend (recommended for Vercel)

On Vercel the filesystem is read-only/ephemeral and every request can hit a different
serverless instance. Without a real database the app falls back to per-instance
SQLite/in-memory data, so admin edits are lost. Configure Firebase to persist them.

See `FIREBASE_SETUP.md` in the repository root for the exact console steps and the
Vercel environment variables.
