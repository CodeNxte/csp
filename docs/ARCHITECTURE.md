# CareerSphereAI Architecture Blueprint

CareerSphereAI is structured as a **Full-Stack Next.js 16 App Router Modular Monolith** built on TypeScript, Tailwind CSS, Prisma 6, and PostgreSQL.

---

## 1. Layered Dependency Direction

All dependencies flow strictly **inward**:

```
Presentation (src/app, src/components)
  ├──► Domain Modules (src/modules/<domain>)
  │      ├── Client UI containers, hooks, module types, Zod schemas
  │      └── HTTP API services (src/services) & Zustand client stores (src/stores)
  └──► Route Handlers (src/app/api/**/route.ts)
         ├──► Server Domain & Core Infrastructure (src/server/**, import "server-only")
         │      ├── src/server/db/         (PrismaClient + pg.Pool singleton, retry, config)
         │      ├── src/server/auth/       (JWT/session/OTP/bans/registration guards)
         │      └── src/server/voice/      (Deterministic grammar engine migrated from server/)
         └──► Adapters & Shared Utilities (src/lib/**)
                └── Integrations (ai/, email, pdf-ocr, resume-pdf, creativity-ai)
```

### Guardrails
1. **No Prisma or secrets in client bundles**: Server modules (`src/server/db`, `src/server/auth`, `src/lib/env`) use `import "server-only"` so Next.js rejects any accidental Client Component import at compile time.
2. **Standardized API response envelope**: All Route Handlers return `ok()`, `created()`, `fail()`, `badRequest()`, `unauthorized()`, `forbidden()`, `notFound()`, `serverError()`, or `prismaError()` from `src/lib/api-response.ts`, serialized cleanly including `BigInt` values.
3. **Stateless request handling & Next.js 16 Proxy**: Optimistic token presence routing runs in `src/proxy.ts`; strict JWT verification + DB user/role/suspension checks run inside Route Handlers.
4. **Idempotency & Concurrency**: Billing webhooks/checkout verification, career score recalculations, and daily challenge submissions run safe idempotent checks/transactions against PostgreSQL.

---

## 2. Directory Structure

| Directory | Responsibility |
|:--|:--|
| `src/app/` | App Router pages (`(app)/`, `(marketing)/`, auth routes, `/admin`), layouts, `error.tsx`/`global-error.tsx`/`not-found.tsx`/`loading.tsx`, and `/api/**/route.ts` endpoints |
| `src/modules/` | Self-contained domain modules (`admin`, `aptitude`, `ats`, `builds`, `career-score`, `daily-challenge`, `dashboard`, `explorers`, `gamification`, `interviews`, `marketing`, `mentor`, `notifications`, `pricing`, `resume`, `settings`, `skills`, `voice`) |
| `src/components/` | Shared design-system primitives (`ui/`), workspace/auth chrome (`layout/`), and cross-app helpers (`shared/`, `session/`) |
| `src/server/` | Server-only core (`db/`, `auth/`, `voice/` deterministic grammar engine) |
| `src/lib/` | Framework-agnostic utilities (`cn`, `env`, `http`, `validation`, `api-response`), integration adapters (`ai/`, `email`, `pdf-ocr`, `resume-pdf`), domain calculators, and test suites |
| `src/services/` & `src/stores/` | Typed browser API clients and lightweight Zustand client state stores (`auth-store`, `gamify-store`, `ui-store`, `active-session-store`) |
| `src/types/` & `src/data/` | Shared TypeScript interfaces, declaration files, interview banks, and admin sample JSON templates |
| `prisma/` | Schema (`schema.prisma`), migrations, and database seed script |
| `server/` | **Minimal isolated WebSocket transport only** (`live-relay.mjs`, `live-relay-config.mjs`, `live-relay-server.mjs`) used by `server.mjs` / `npm run relay:start` for `/api/voice/live-ws` |

---

## 3. `server/` Consolidation Strategy

- **Migrated into Next.js (`src/server/voice/`)**: `grammar-engine.mjs` and `grammar-engine.d.mts` contain pure deterministic regex grammar rules with zero persistent-connection state. They are moved directly into `src/server/voice/` and imported via `@/server/voice/grammar-engine.mjs`; the legacy `@server/*` TypeScript path alias is removed.
- **Isolated Real-Time WebSocket Transport (`server/`)**: Next.js App Router HTTP Route Handlers are request/response functions and cannot handle raw Node `http.Server` WebSocket `upgrade` listeners required for full-duplex Gemini Live `BidiGenerateContent` streaming at `/api/voice/live-ws`. Therefore, ONLY the 3 minimal relay transport files (`live-relay.mjs`, `live-relay-config.mjs`, `live-relay-server.mjs`) remain isolated under `server/` with zero HTTP controllers, database access, or business logic.
