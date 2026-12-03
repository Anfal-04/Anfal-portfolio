# API Documentation

All API routes are served by Next.js App Router under `/api/*`. Every mutation validates payloads with **Zod**, sanitizes strings/URLs, and logs structured errors server-side.

---

## Public Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Returns runtime health, active DB provider (`supabase` or `local`), and OpenAI/SMTP configuration flags. |
| `GET` | `/api/portfolio` | Returns full published `PortfolioSnapshot` (profile, categories, projects, skills, experience, education, achievements, publications, blogPosts, socialLinks, settings). |
| `GET` | `/api/projects` | Lists published projects. Supports `?category=<slug>&q=<search>&featured=true`. |
| `GET` | `/api/projects/[slug]` | Fetches a single published project by slug and increments `view_count`. |
| `POST` | `/api/contact` | Rate-limited (5 req / 10 min per IP hash). Validates & persists a contact inquiry and triggers optional SMTP notification. |
| `POST` | `/api/analytics/track` | Records a privacy-friendly page view event (`path`, `referrer`, `device_type`, `session_hash`). |

---

## AI Personal Assistant (LangGraph RAG) Endpoints

### `GET /api/chat?sessionToken=<token>`
Returns chatbot metadata (`enabled`, `name`, `welcomeMessage`, `suggestedQuestions`) and prior persisted messages for the given `sessionToken`.

### `POST /api/chat`
Body:
```json
{
  "sessionToken": "chat_abc12345",
  "message": "What are his strongest AI/ML projects?"
}
```

Response: `text/event-stream` emitting newline-delimited SSE JSON events:
- `{"type":"meta","conversationId":"...","sessionToken":"..."}`
- `{"type":"tool","toolName":"search_projects"}`
- `{"type":"token","content":"..."}`
- `{"type":"sources","sources":[{"title":"...","source_type":"project"}]}`
- `{"type":"done","usage":{"promptTokens":...,"completionTokens":...,"totalTokens":...,"estimatedCostUsd":...,"model":"gpt-4o-mini","mode":"openai_langgraph"}}`
- `{"type":"error","error":"..."}`

Guardrails:
- Sliding-window rate limiting (`settings.ai_rate_limit_per_min`).
- Daily and monthly USD budget circuit breakers (`settings.ai_daily_budget_usd`, `settings.ai_monthly_budget_usd`).

---

## Admin Authentication Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `POST` | `/api/admin/auth/login` | Rate-limited (10 attempts / 15 min). Authenticates via Supabase Auth or scrypt local credentials and establishes HTTP-only session. |
| `POST` | `/api/admin/auth/logout` | Clears admin session cookie / Supabase Auth session. |
| `GET` | `/api/admin/auth/session` | Returns `{ authenticated, user, provider }`. |

---

## Protected Admin CMS Endpoints

All routes below enforce RBAC (`super_admin`, `admin`, `editor`), return `401`/`403` when unauthorized, carry `Cache-Control: no-store`, and automatically revalidate public portfolio pages upon write.

| Resource | Routes | Methods |
| --- | --- | --- |
| Analytics | `/api/admin/analytics` | `GET` |
| Profile & CV | `/api/admin/profile` | `GET`, `PUT` |
| Categories | `/api/admin/categories`, `/api/admin/categories/[id]` | `GET`, `POST`, `PUT`, `DELETE` |
| Projects | `/api/admin/projects`, `/api/admin/projects/[id]` | `GET`, `POST`, `PUT`, `DELETE` |
| Skills | `/api/admin/skills`, `/api/admin/skills/[id]` | `GET`, `POST`, `PUT`, `DELETE` |
| Experience | `/api/admin/experience`, `/api/admin/experience/[id]` | `GET`, `POST`, `PUT`, `DELETE` |
| Education | `/api/admin/education`, `/api/admin/education/[id]` | `GET`, `POST`, `PUT`, `DELETE` |
| Achievements | `/api/admin/achievements`, `/api/admin/achievements/[id]` | `GET`, `POST`, `PUT`, `DELETE` |
| Publications | `/api/admin/publications`, `/api/admin/publications/[id]` | `GET`, `POST`, `PUT`, `DELETE` |
| Technical Blog | `/api/admin/blog`, `/api/admin/blog/[id]` | `GET`, `POST`, `PUT`, `DELETE` |
| Social Links | `/api/admin/social-links`, `/api/admin/social-links/[id]` | `GET`, `POST`, `PUT`, `DELETE` |
| Contact Inbox | `/api/admin/messages`, `/api/admin/messages/[id]` | `GET`, `PATCH`, `DELETE` |
| Site & AI Settings | `/api/admin/settings` | `GET`, `PUT` |
| Knowledge Base | `/api/admin/knowledge`, `/api/admin/knowledge/[id]` | `GET`, `POST`, `DELETE` |
| RAG Auto-Sync | `/api/admin/knowledge/sync` | `POST` |
| Chatbot Logs | `/api/admin/chatbot-logs` | `GET` |
| Secure Media Upload | `/api/admin/upload` (`multipart/form-data`: `file`, `kind=image\|video\|document`) | `POST` |
