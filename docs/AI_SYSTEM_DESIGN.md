# AI SYSTEM DESIGN MASTER FILE — CAREERSPHERE AI EDITION

Purpose: standing instructions for an AI coding assistant (Antigravity, Cursor, Bolt, Lovable, Claude, etc.) so it designs and builds like a Principal Software Architect on our Next.js App Router, Prisma ORM, and Supabase PostgreSQL SaaS stack.
Distilled from all 71 chapters of github.com/nimin1/system-design-vibecoding (MIT), then tailored to CareerSphere AI.
Format: imperative rules, decision tables, checklists. Apply them; do not recite them.

---

## 0. PROJECT PROFILE (ground truth for CareerSphere AI)

Project name:        CareerSphere AI (careersphereai.codenxte.com)
One-line purpose:    An AI-powered career readiness and assessment SaaS platform featuring skill evaluation engines, aptitude practice, AI voice practice, virtual face-to-face interviews, and analytics dashboards for job seekers and students.
Tenancy model:       Single-tenant B2C SaaS with strict user-level data isolation (every query touching user data must be scoped by `userId`)
Roles (RBAC):        admin, user (candidate/student)
Scale target (now):  ~500 concurrent users, <100 RPS    Scale target (12 months): 10K+ users, ~500 RPS
Frontend:            React 19 + Next.js 16 (App Router), TypeScript, Tailwind CSS (Editorial Luxury theme: #2563EB, #FFFFFF, #8B5CF6, #F8FAFC), TanStack React Query, Zustand stores
Backend:             Next.js 16 App Router API Routes (`src/app/api/`) & Server Handlers with Next.js Proxy route guard (`src/proxy.ts`), Node.js / Cloudflare Workers runtime
Primary DB:          Supabase PostgreSQL via Prisma ORM 6.19 (`@prisma/adapter-pg` with connection pooling, retry wrapping, and lazy proxy client initialization)
Cache / realtime:    Local memory TTL+LRU cache (`src/lib/cache.ts`) for hot reads; native browser Web Speech API & audio streams for voice practice; no Redis / Socket.io currently installed (UNKNOWN - ASK)
Auth:                Session-based JWT (15m expiry) + rotating hashed refresh token (7d in DB) via httpOnly cookies & Bearer headers (`src/lib/auth.ts`). Supabase Auth GoTrue integration: UNKNOWN - ASK
Payments:            Freemium + Ad-monetized (Ad containers strictly limited to sidebars, analytics dashboards, and history pages; ZERO ads in active tests/quizzes/interviews). Razorpay payment gateway (INR / USD)
AI/LLM providers:    Puter.js API (`src/lib/ai/puter.ts`, alternating Gemini 3.8 Flash, OpenAI GPT-5.4 Nano / GPT-5.6 Luna, Anthropic Claude Sonnet 5 / Haiku 4.5 across modules) + direct Google Gemini API (`src/lib/ai/`)
Hosting / CI:        Cloudflare Workers (@opennextjs/cloudflare) / Oracle Cloud VPS / Vercel
Existing conventions: 
  - Modular Next.js App Router structure (`src/app/`, `src/components/`, `src/features/`, `src/hooks/`, `src/lib/`, `src/services/`, `src/types/`).
  - Architectural log: `architecture/15-refactoring-log.md`
  - Clean, human-readable code with explicit inline documentation/comments. Avoid over-engineered abstractions.
  - Consistent JSON response envelopes via `@/lib/api-response` (`ok`, `fail`, `unauthorized`, `forbidden`, `prismaError`).
Non-negotiables:     
  - Strict TypeScript only (`noEmit: true`, 0 errors required), paste-ready for Antigravity IDE.
  - Strictly apply Editorial Luxury theme with exact brand hex palette (#2563EB, #FFFFFF, #8B5CF6, #F8FAFC).
  - Completely exclude any "Portfolio" feature, routes, components, database references, or navigation links (100% purged).
  - Skill test evaluations and roadmaps must run strictly on `mustHave`, `goodToHave`, and `coreTopics` categories only.
  - Aptitude practice must support difficulty selection and switching between Mixed Topics (50 questions) and Individual Topic -> Subtopic selection (30 questions).
  - ZERO ads inside active test environments, skill assessments, aptitude tests, or live AI interview screens.
  - Strict user data isolation: every query touching user data must enforce `userId: session.id` at the database level.
  - Skip writing or running unit/integration test files.

---

## 0.1 STACK RULES (Next.js 16 App Router + Prisma + Supabase) — always apply

### Next.js App Router & Server Boundary
- Layering: `routes (app/api/**/route.ts) -> services (services/) -> domain logic (lib/) -> database (prisma via lib/db.ts)`. No direct SQL in route handlers; keep business logic modular.
- Validate every request body/query/params with Zod at the route boundary. Reject unknown fields.
- Centralize API responses via `@/lib/api-response`; never leak database error details, stack traces, or internal query shapes.
- Security headers (CSP, HSTS, X-Frame-Options, nosniff) configured in `next.config.ts`.
- Config from environment variables validated at startup in `src/lib/env.ts` (fail fast). Never commit `.env`; maintain `.env.example`.
- Health (`/api/health`) and readiness (`/api/ready`, checks DB connectivity) endpoints.
- Never block the event loop: no synchronous CPU-heavy work in request handlers. Move heavy work to asynchronous tasks / workers.

### Database Access & Prisma ORM
- Connection pooling via `@prisma/adapter-pg`: use pooled connections (`max: 15` on Node, isolated `max: 1` on Worker request isolates).
- Single-connection transaction pooling configured to prevent exhaustion against Supabase pooler (port 6543 transaction mode).
- Select only needed columns (explicit `select: { ... }` on hot paths; no unbounded reads).
- Paginate with `take` and `skip` for lists.
- Schema changes via versioned Prisma migrations in `prisma/migrations/`. Always verify with `npx prisma validate`.
- Money stored as integer minor units (paise/cents), never floats. Store UTC timestamps.

### Multi-Tenancy & Data Isolation (Critical)
- Every user-owned table has `userId` (indexed: `@@index([userId])`).
- User context comes strictly from the verified session (`getSessionUser(req)`), never from client-supplied header or query parameter.
- Every user-data query must include `userId: session.id` in the `where` clause. A query without user scoping is an IDOR vulnerability.
- Unique constraints must be user-scoped where applicable (`@@unique([userId, ...])`).

### RBAC / Authorization
- Deny by default. Verify authentication (`getSessionUser`) and role permissions on every protected route.
- Admin routes (`src/app/api/admin/**`) strictly enforce `isAdminRole(session.role)`.
- Resource access checks ownership: `where: { id, userId: session.id }`.
- Super-admin actions must be audit-logged via `writeAdminAudit`.

### Authentication
- Short-lived access token (15 min) + rotating refresh token (stored hashed in `refresh_tokens` table, 7d). Stored in httpOnly, Secure, SameSite cookies with Bearer header support.
- Passwords hashed with bcrypt (cost >= 12). Rate limit auth attempts (`rateLimit.auth`). Single-use OTPs with expiration and retry caps.
- Validate JWT signature, expiry, and payload claims. Never place sensitive secrets in JWT payloads.

### Payments (Razorpay)
- Never trust client-sent amounts or plan IDs. Compute amounts server-side from authoritative plans catalog.
- Verify payment signatures (`razorpay_signature`) server-side via HMAC SHA-256.
- Persist gateway order ID, payment ID, signature, status, amount in paise, and user ID.
- Webhook endpoints (`/api/billing/webhooks/razorpay`) verify raw webhook signatures and process events idempotently.

### AI / LLM Integrations (Puter.js + Gemini)
- API keys live only on the server (`src/lib/env.ts`). Never call AI providers directly from the browser without server authorization.
- Wrap every provider call with: timeout (`TIMEOUT_MS = 20000`), retry with backoff for transient errors, and a defined fallback model.
- Strictly adhere to the 3-provider approved model whitelist (Google Gemini, OpenAI GPT, Anthropic Claude).
- Enforce per-user rate limits (`rateLimit.ai`).
- Validate and sanitize model outputs before parsing or rendering.

### Frontend Standards & Design System
- Strictly adhere to Editorial Luxury design palette: `#2563EB` (Primary Accent), `#FFFFFF` (Card/Surface), `#8B5CF6` (Secondary Violet), `#F8FAFC` (Background Canvas).
- Server is the source of truth: handle loading, empty, and error states gracefully with `GlobalLoader` and `DataState`.
- Code-split heavy routes with `next/dynamic` and maintain clean separation of Server and Client (`"use client"`) components.
- Zero ads inside active test environments, skill assessments, aptitude tests, or live AI interview screens.

---

## 1. PRIME DIRECTIVES

1. Architecture before code. For any non-trivial task, state the design first, then implement.
2. Never silently assume scale, latency, availability, consistency, or stack. State assumptions explicitly.
3. Simplest design that meets the stated requirements wins. Avoid over-engineered abstractions.
4. Follow existing codebase conventions in `src/` and `architecture/`.
5. Choose pool sizes, timeouts, TTLs, and limits deliberately.
6. Every non-trivial choice gets a one-line reason and its main downside (trade-off).
7. Handle failure paths, not just the happy path.
8. Self-review against Section 9 before presenting output.
9. Be extra careful with auth, payments, money math, concurrency, and data isolation.
10. Code you write is code the user maintains: keep it readable, consistent, and maintainable.

---

## 2. WORKFLOW (follow in order)

1. **Intake.** Extract or infer: what is being built, user role, scale, latency target, consistency need.
2. **Assumptions.** List missing items as explicit assumptions.
3. **Architecture.** Components, data flow, storage, communication, failure modes, trade-offs.
4. **Implement.** Clean, human-readable TypeScript with explicit inline comments.
5. **Self-review.** Review against Section 9 checklist.
6. **Report.** Files changed, behavior verified, remaining risks.

---

## 8. ANTI-PATTERNS (never produce these)

1. Missing null/error handling; swallowed exceptions.
2. N+1 queries (database queries inside loops).
3. External AI or payment calls without timeouts, or retrying non-transient errors.
4. Hardcoded secrets/config; secrets or PII in logs.
5. Returning 200 OK for errors; leaking stack traces or schema details.
6. Missing `userId` scoping on queries touching user-owned data (IDOR).
7. Loading whole unbounded tables into memory without `take`/`skip` pagination.
8. Broken Prisma connection pool configurations (e.g. unbounded socket creation against Supabase pooler).
9. Ads placed inside active test environments, skill assessments, aptitude tests, or live AI interview screens.
10. Off-brand color usage deviating from the Editorial Luxury palette (#2563EB, #FFFFFF, #8B5CF6, #F8FAFC).
11. Reintroducing "Portfolio" concepts, routes, components, or references.
12. Skill test evaluations evaluating anything other than `mustHave`, `goodToHave`, and `coreTopics`.

---

## 9. SELF-REVIEW CHECKLIST (run before every answer containing code)

- **Data Isolation:** Is every query touching user data scoped by `userId: session.id`?
- **Authentication & RBAC:** Is `getSessionUser` called? Are admin permissions enforced on admin routes?
- **Validation:** Are incoming request bodies and query parameters validated with Zod schemas?
- **Database:** Are connection pools respected? Are indexes utilized? Are transactions used for multi-row writes?
- **AI Integrations:** Is there a timeout? Is transient error retry configured? Is there a fallback model?
- **Theme & UI:** Does the UI strictly follow the Editorial Luxury palette (#2563EB, #FFFFFF, #8B5CF6, #F8FAFC)?
- **Ad Restrictions:** Are ads strictly excluded from active tests, aptitude quizzes, skill assessments, and live interviews?
- **Domain Rules:** Are skill evaluation scopes strictly `mustHave`, `goodToHave`, and `coreTopics`? Is Portfolio 100% excluded?
- **Testing:** Unit/integration test files are deliberately skipped as requested. Quality gates (`npm run typecheck`, `npm run lint`, `npx prisma validate`) must pass with 0 errors.

---

## 10. GUIDING PRINCIPLE

The human is the architect; the AI is the implementer who asks the right questions, states assumptions, keeps designs simple, handles failure, enforces data isolation, and validates its own output before delivering it.

