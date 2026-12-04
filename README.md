<p align="center">
  <img src="https://raw.githubusercontent.com/Anfal-04/Anfal-portfolio/main/assets/github-banner.svg" alt="Muhammad Anfal — AI & Machine Learning Developer" width="100%" />
</p>

<p align="center">
  <strong>AI & Machine Learning Developer</strong><br/>
  Building practical AI systems, data-driven applications, and modern web experiences.
</p>

<p align="center">
  <a href="https://github.com/Anfal-04">GitHub</a> ·
  <a href="https://github.com/Anfal-04?tab=repositories">Projects</a> ·
  <a href="https://github.com/Anfal-04/Anfal-portfolio">Portfolio Repository</a>
</p>

---

# NeuralFolio — AI/ML Developer Portfolio & Content Management System

A production-ready, fully dynamic AI/ML Engineer portfolio built with **Next.js 15 (App Router)**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, **Three.js / React Three Fiber**, **Supabase (PostgreSQL + `pgvector` + Auth + Storage)**, **LangGraph.js**, **OpenAI API**, and **Recharts**.

Every public-facing section — biography, avatar, CV, skills, projects, media, work history, education, achievements, publications, blogs, social links, SEO metadata, and AI chatbot configuration — is retrieved live from the database and managed from the secure `/admin` dashboard without editing source code.

---

## Architecture Highlights

- **Unified Full-Stack Next.js App Router**: Public portfolio SSR pages, protected `/admin` CMS, and REST/SSE APIs live in one coherent TypeScript codebase with shared Zod validation schemas.
- **Dual-Mode Real Persistence**:
  - **Production (`supabase`)**: Connects automatically to Supabase PostgreSQL (18 normalized tables with RLS & `pgvector` HNSW index), Supabase Auth, and Supabase Storage buckets when `NEXT_PUBLIC_SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` are set.
  - **Zero-Config Local Mode (`local`)**: Uses Node's built-in `node:sqlite` (`./data/portfolio.db`) with the exact same 18 normalized relational tables, `scrypt` hashed admin credentials, signed HTTP-only cookies, local `/uploads/` storage, real analytics logging, and hybrid vector/lexical RAG search.
- **Interactive 3D Neural Network**: Client-loaded Three.js / React Three Fiber 5-layer synaptic graph with traveling signal impulses, pointer parallax, and graceful WebGL fallback.
- **LangGraph AI Digital Representative**:
  - Real `StateGraph` (`@langchain/langgraph`) with `ToolNode` executing 6 specialized tools: `search_projects()`, `get_skills()`, `get_experience()`, `get_education()`, `get_contact_information()`, and `search_knowledge_base()`.
  - Streams responses over Server-Sent Events (SSE), persists conversation history, tracks exact token & USD spend against configurable daily/monthly budget circuit breakers, and never fabricates unavailable credentials.

---

## Folder Structure

```text
├── public/
│   ├── images/profile.jpg              # Initial portfolio portrait (replaceable in /admin)
│   └── uploads/sample-cv.pdf           # Starter CV PDF (replaceable in /admin)
├── supabase/
│   └── migrations/
│       ├── 001_initial_schema.sql      # All 18 normalized tables, indexes, triggers & pgvector
│       ├── 002_rls_policies.sql        # Row-Level Security & Storage bucket policies
│       ├── 003_vector_search_rpc.sql   # pgvector cosine similarity search RPC
│       └── 004_seed_placeholder_data.sql
├── scripts/
│   └── seed-admin.ts                   # Super-admin bootstrap script (Supabase & SQLite)
├── src/
│   ├── app/
│   │   ├── layout.tsx                  # Dynamic SEO metadata, JSON-LD, Theme, Cursor & Chatbot
│   │   ├── page.tsx                    # Dynamic public portfolio (7 sections)
│   │   ├── projects/                   # Projects archive & /projects/[slug] case studies
│   │   ├── research/                   # Research archive & /research/[slug] blog articles
│   │   ├── admin/                      # Protected CMS dashboard & /admin/login
│   │   ├── api/                        # Public, Auth, Admin CRUD, Upload & Streaming /api/chat
│   │   ├── sitemap.ts & robots.ts      # Dynamic XML sitemap & robots directives
│   ├── components/
│   │   ├── three/NeuralNetworkCanvas.tsx
│   │   ├── portfolio/                  # Navbar, Hero, About, Skills, Projects, Experience, Research, Contact
│   │   ├── chat/ChatbotWidget.tsx      # Floating futuristic SSE streaming AI assistant
│   │   └── admin/                      # AdminShell, FileUploadField & 8 modular CMS panels
│   ├── lib/
│   │   ├── db/                         # Repository interface, Supabase repo, Local SQLite repo, seed data
│   │   ├── ai/                         # LangGraph agent, 6 tools, OpenAI embeddings, KB auto-sync
│   │   ├── auth/                       # RBAC session management (Supabase Auth + signed cookies)
│   │   ├── storage/                    # Magic-byte validated image/video/PDF uploader
│   │   ├── security/                   # Sanitization, sliding-window rate limiter, structured logger
│   │   ├── validation/                 # Zod schemas for every payload
│   │   └── email/                      # Optional Nodemailer SMTP notifications
│   ├── middleware.ts                   # Admin no-cache & no-index enforcement
│   └── types/                          # Shared TypeScript database & AI types
├── tests/                              # Vitest automated security, DB CRUD & RAG agent tests
└── docs/
    ├── DEPLOYMENT.md                   # Supabase + Vercel production deployment guide
    └── API.md                          # Complete REST & SSE API reference
```

---

## Quick Start (Local Development)

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Create environment config**:
   ```bash
   cp .env.example .env.local
   ```
   - To start immediately with **zero external credentials**, leave `NEXT_PUBLIC_SUPABASE_URL` empty (local SQLite DB initializes automatically at `./data/portfolio.db`).
   - Add `OPENAI_API_KEY` in `.env.local` to enable live OpenAI + LangGraph LLM synthesis and 1536-dim embeddings (without it, the assistant still runs all 6 database tools in strictly grounded local RAG mode).

3. **Run development server**:
   ```bash
   npm run dev
   ```
   - Public Portfolio: `http://localhost:3000`
   - Admin Dashboard: `http://localhost:3000/admin`

---

## Admin Account Setup Instructions

### Local SQLite Mode
On first startup (or by running `npm run db:seed`), a `super_admin` user is created automatically using:
- `INITIAL_ADMIN_EMAIL` (default: `admin@neuralfolio.dev`)
- `INITIAL_ADMIN_PASSWORD` (default: `ChangeMeNow!2026`)

> **Important:** Change both values and set a strong `ADMIN_SESSION_SECRET` (64+ hex chars) before exposing any instance.

### Production Supabase Mode
1. Run all 4 SQL migrations in `supabase/migrations/` in order via the Supabase SQL Editor.
2. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `INITIAL_ADMIN_EMAIL`, and `INITIAL_ADMIN_PASSWORD` in `.env.local`.
3. Run:
   ```bash
   npm run db:seed
   ```
   This creates the Supabase Auth user and links it to `public.admin_users` with role `super_admin`.

---

## Customizing Placeholder Data

The initial database seed (`src/lib/db/seed-data.ts` & `supabase/migrations/004_seed_placeholder_data.sql`) contains clearly marked placeholder records so every section works out of the box without inventing real personal credentials.

After logging in at `/admin`:
1. Update **Profile, Bio & CV** (upload your real portrait & PDF resume).
2. Replace or edit **Projects**, **Skills**, **Experience & Education**, **Research & Blog**, and **Social Links**.
3. Open **AI Agent, RAG & SEO** and click **Sync & Re-Embed Portfolio DB** so the AI assistant immediately reflects your updated credentials.

---

## Quality & Verification Commands

```bash
npm run typecheck   # Strict TypeScript checking
npm test            # Vitest security, relational CRUD, and RAG tool suite
npm run build       # Production Next.js build
```

See [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) and [docs/API.md](./docs/API.md) for full deployment and API specifications.
