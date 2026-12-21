# PROJECT_MEMORY.md — CareerSphereAI "Elephant" Memory

> **Purpose:** durable architectural memory for this repository. It exists so every
> new task can start with a small, accurate context instead of re-discovering the
> codebase — and so unrelated features are never disturbed by accident.
>
> **Status:** initialized 2026-11-29 (documentation only; no application code changed).
> **Companions:** `AGENTS.md` (Next.js 16 agent rules, auto-managed), `.antigraviterules`,
> `README.md`, `docs/AI_SYSTEM_DESIGN.md`, `docs/voice-gemini-live.md`.
> **Entry points:** `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, and `.antigraviterules`
> all point here, so every agent starts from this memory.
> **No `CLAUDE.md` / `.cursorrules` existed before** — thin pointers were added; this
> file remains the canonical long-term memory.

---

## 0. How To Use This File

### 0.1 The Elephant — long-term memory

This file is the **single source of architectural truth**. It records what exists,
where it lives, how data flows, and what must not be touched. It is updated at the
end of every completed task (see the Goldfish Protocol).

### 0.2 The Goldfish Protocol — short-term execution

Every new feature request follows this exact sequence:

1. **Read `PROJECT_MEMORY.md` first.** Do not open unrelated source files until you
   know which slice of the system the task belongs to.
2. **State the plan** in 3–6 bullets: the goal, the files you expect to touch, and
   any schema/API impact. Ask before proceeding if the scope is ambiguous.
3. **Only touch the files required for the current task.** No drive-by formatting,
   renaming, refactoring, dependency bumps, or "while I'm here" fixes.
4. **Read the relevant Next.js 16 guide** in `node_modules/next/dist/docs/` before
   writing framework code. This Next.js version differs from older training data.
5. **Verify narrowly:** run `npm run typecheck` and `npm run lint` (per
   `.antigraviterules`). Run the broader README quality gates only when the task
   changes datasets, schema, or production build behavior.
6. **Update this file** at the end of the task:
   - Add a row to the Task Log (§13).
   - Update the affected architecture/data-flow section if behavior changed.
   - Note any new files, routes, models, or known quirks.
7. **End the session cleanly.** Summarize what changed, what was intentionally not
   changed, and the next step. The next task starts with a fresh context window and
   re-reads this file.

**Hard rule:** if a task requires touching a feature outside its stated scope,
stop and ask. "Isolated and bug-free" wins over "clever and broad."

---

## 1. Project Snapshot

| Item | Value |
|:--|:--|
| Product | CareerSphereAI v3 — AI career prep, skill validation, interview intelligence |
| Repo root | `C:\Users\ELCOT\GitHub\CareerSphereAI` |
| Runtime | Node.js `>= 20.9.0` |
| Framework | Next.js `^16.3.4` (App Router, Turbopack, standalone output) |
| UI | React `^19.2.6`, Tailwind CSS `^3.4.19`, Framer Motion, Lucide |
| Language | TypeScript `^5.9.3` (strict) |
| Database | PostgreSQL 15 (Supabase) via Prisma `^6.19.3` + `@prisma/adapter-pg` |
| Client state | TanStack React Query v5 + Zustand v5 |
| Validation | Zod v4 |
| Payments | Razorpay (checkout + signed webhooks) |
| Voice | Google Gemini Live v1beta over WebSocket (24 kHz PCM) |
| Tests | `tests/data-management.test.ts` (dataset integrity) |

### Core scripts

```bash
npm run dev            # node server.mjs (Next.js + embedded Gemini Live relay)
npm run build          # next build
npm start              # node server.mjs (production)
npm run relay:start    # standalone relay on a VPS
npm run typecheck      # tsc --noEmit
npm run lint           # eslint .
npm run data:validate  # dataset registry validation
npm run test:data      # dataset integrity test suite
npm run prisma:generate / prisma:push / prisma:seed
```

---

## 2. Core Architecture

### 2.1 High-level shape

```
Browser
  |  HTTPS                          |  WSS (Gemini Live)
  v                                 v
Next.js 16 App Router          Live Voice Relay
  - RSC + Route Handlers          - server/live-relay.mjs
  - proxy.ts route guard          - single-use 60s tickets
  - JWT httpOnly sessions         - 24 kHz PCM bidi stream
  |                                 |
  v                                 v
Prisma 6.19 (pg Pool)          Google Gemini Live API
  |
  v
PostgreSQL / Supabase
```

- **One application, one backend.** The legacy Express server is gone; `/api/*` is
  served by Next.js Route Handlers. `server.mjs` hosts the App Router and, on
  persistent Node hosts, embeds the WebSocket relay. Serverless deployments run
  `server/live-relay-server.mjs` separately and point the client at
  `NEXT_PUBLIC_LIVE_RELAY_URL`.
- **Server Components by default.** Client Components are opt-in with `"use client"`.
  Feature UI lives in `src/features/*`; route files in `src/app/**` stay thin.
- **API envelope.** Every JSON response is `{ success, data, message?, errors?, ... }`
  (`src/lib/api-response.ts`). `src/lib/http.ts` unwraps `data` for callers and
  transparently refreshes once on 401.
- **Data isolation.** Every user-scoped query/mutation enforces `userId: session.id`
  (or an explicit self/admin check). Never trust a client-supplied user ID.
- **AI routing.** Multi-provider mesh (Gemini / GPT-4o-mini / Puter.js) with
  timeouts and fallbacks; API keys stay server-side.

### 2.2 Request lifecycle

1. `src/proxy.ts` (Next.js 16 "Proxy" = renamed middleware) performs **optimistic**
   redirects only: token presence for protected prefixes, `/admin` → `/admin-login`.
   It deliberately does **not** trust JWT claims.
2. The route/layout resolves the real session with `getSessionUser()` (`src/lib/auth.ts`):
   verifies the JWT, loads the DB user, rejects `suspended` / `banned`.
3. Route Handlers validate with Zod (`src/lib/validation.ts`), rate-limit, scope by
   `session.id`, then use Prisma.
4. Errors map through `prismaError()`; expected P2002/P2025 are not logged, unexpected
   errors are recorded in the in-app error log.

### 2.3 Security invariants

- Access token 15m + rotating SHA-256-hashed refresh token 7d, stored in **httpOnly
  cookies**. JS never reads/writes tokens (`src/lib/auth-tokens.ts` clears legacy keys).
- Anti-IDOR on every user-data access.
- Cron endpoints and Razorpay webhooks use constant-time comparison.
- Profile-gated features return `403 PROFILE_INCOMPLETE` with
  `redirectTo: "/settings?tab=profile"` (`src/lib/profile-gate.ts`); admins bypass.
- `next.config.ts` intentionally has no `images.remotePatterns` (avoids an open image
  proxy). Add a specific host only if a real remote image is introduced.

---

## 3. Folder Structure

```
CareerSphereAI/
├── prisma/
│   ├── schema.prisma          # 65 models, PostgreSQL, Citext + uuid-ossp
│   ├── migrations/            # migration history
│   └── seed.ts                # seeder
├── public/                    # static assets, branding
├── server/                    # Gemini Live WebSocket relay (embedded or standalone)
├── src/
│   ├── app/
│   │   ├── (app)/             # protected workspace (Sidebar + Topbar + Mentor)
│   │   ├── (marketing)/       # public landing, pricing, legal, features
│   │   ├── admin/             # admin portal shell (page is client-side hub)
│   │   ├── api/               # Route Handlers (auth, skills, resume, billing, admin…)
│   │   ├── resume/shared/[token]/  # token-gated public resume view
│   │   ├── login|register|verify-*|forgot-password|reset-password/
│   │   ├── layout.tsx         # root layout + providers
│   │   └── providers.tsx      # React Query + VoiceSettings + Toaster + ErrorBoundary
│   ├── components/            # shared UI (ui/, layout/, shared/, voice/, ads/, …)
│   ├── features/              # domain modules (auth, workspace, system, admin, …)
│   ├── hooks/                 # reusable client hooks
│   ├── lib/                   # server/client infrastructure (auth, db, AI, voice…)
│   ├── services/              # typed API client layer
│   ├── stores/                # Zustand stores
│   ├── types/                 # shared TypeScript contracts
│   ├── data/                  # sample templates / static content
│   └── proxy.ts               # Next.js 16 route guard (middleware)
├── data-management/           # dataset registry, import/validate/verify scripts
├── tests/                     # dataset integrity tests
├── docs/                      # architecture, AI system design, voice design
├── server.mjs                 # unified production/dev server
├── next.config.ts             # redirects, headers, Turbopack root
└── PROJECT_MEMORY.md          # ← this file
```

### Feature module convention

```
src/features/<domain>/
├── <DomainPage>/index.tsx          # page-level composition ("use client" if needed)
└── <DomainPage>/components/*.tsx   # presentational + form sections
```

Route files in `src/app/**` should only import and wrap the feature component (see
`src/app/(app)/settings/page.tsx`).

---

## 4. Routing Map

| Area | Route(s) | Notes |
|:--|:--|:--|
| Public | `/`, `/pricing`, `/about`, `/features`, `/faq`, … | `(marketing)` group |
| Auth | `/login`, `/register`, `/verify-otp`, `/verify-email`, `/forgot-password`, `/reset-password`, `/admin-login` | outside `(app)` |
| Workspace | `/dashboard`, `/skills`, `/aptitude`, `/studio`, `/voice`, `/resume`, `/ats-check`, `/mentor`, `/career-score`, `/daily-challenge`, `/leaderboard`, `/achievements`, `/explorers`, `/billing`, `/settings`, `/notifications`, `/refer`, `/content` | `(app)` group, protected |
| Profile | `/profile` | **Redirects** to `/settings?tab=profile` |
| Admin | `/admin` | role enforced per API call |
| Public share | `/resume/shared/[token]` | bypasses auth by design |
| API | `/api/**` | Route Handlers |

- `src/proxy.ts` protected prefixes: dashboard, career-score, ats-check, resume,
  content, studio, mentor, skills, voice, billing, settings, refer, aptitude,
  daily-challenge, explorers, leaderboard, achievements, notifications.
- Permanent aliases in `next.config.ts`: `/explorer`→`/explorers`,
  `/live-speaking`→`/voice`, `/resume-interview`→`/studio`, `/wordlab`→`/voice`,
  `/workspace*`→`/dashboard`, `/assessment*`→`/aptitude`, etc.

---

## 5. State Management

| Layer | Where | Responsibility |
|:--|:--|:--|
| Server state | TanStack React Query (`src/lib/query-client.ts`) | caching, invalidation, background refetch; cleared on logout |
| Auth/session | `src/stores/auth-store.ts` (Zustand) | `user`, `isAuthenticated`, `hydrate()`, `fetchProfile()`, `logout()`; tokens live only in httpOnly cookies |
| Gamification | `src/stores/gamify-store.ts` | XP, streak, level, badges; warmed after auth/profile saves |
| UI | `src/stores/ui-store.ts` | sidebar/theme/transient UI state |
| Billing | `src/stores/billing-store.ts` | plan, usage, invoices, subscription |
| Aptitude | `src/stores/aptitude-store.ts` | active test session state |
| Active session | `src/stores/active-session-store.ts` | cross-feature session lock/state |
| Voice settings | `src/lib/gemini-live/VoiceSettingsContext.tsx` | selected voice + routing mode; `localStorage` keys `careersphere.voice.settings.v1` and `sphere_selected_voice` |

**Session restore:** `Providers` mounts the app; `auth-store.hydrate()` calls
`GET /api/auth/me` once. A 401 triggers `logout()` (path-only redirect guard).

---

## 6. Data Model (Prisma)

`schema.prisma` contains **65 models**. All primary keys are `Int @id @default(autoincrement())`.
Database columns are snake_case via `@map`; TypeScript properties are camelCase except
legacy `User` profile columns (`target_role`, `profile_image`, `created_at`, `updated_at`).

### 6.1 Identity & profile models (most important for Settings)

#### `User` → table `users`

| Field | Type | Notes |
|:--|:--|:--|
| `id` | Int PK | |
| `name` | String | |
| `email` | String `@unique @db.Citext` | case-insensitive |
| `password` | String | bcrypt hash |
| `username` | String `@unique @db.Citext` | |
| `role` | `UserRole` | `user` \| `admin` \| `super_admin` \| `content_admin` |
| `planId` | String | default `"free"` |
| `target_role` | String? | **legacy/profile column, snake_case** |
| `bio`, `linkedin_url`, `github_url`, `location`, `profile_image`, `phone` | String? | optional |
| `education_status`, `degree`, `college`, `graduation_year` | mixed | optional |
| `verified`, `suspended`, `banned` | Boolean | auth gates |
| `xp` | BigInt | gamification |
| `streak`, `lastStreakAt`, `lastLoginAt` | mixed | gamification/activity |
| `created_at`, `updated_at` | DateTime | timestamptz |

Relations include `userSkills`, `careerTarget`, `resumes`, `skillTestSessions`,
`initialSkillRoadmaps`, `targetRoleTopicProgress`, `notifications`, `payments`, etc.

#### `CareerTarget` → `career_targets` (one per user)

| Field | Type | Notes |
|:--|:--|:--|
| `userId` | Int `@unique` | 1:1 with `User` |
| `targetRole` | String? | mirror of the selected role |
| `skills` | String[] | mirror of profile skill names |
| `alternativeRoles` | String[] | optional |
| `careerLevel` | String? | optional |

#### `Skill` → `skills` (catalog of normalized names)

`id`, `name @unique`, `normalizedName @unique`, timestamps.

#### `UserSkill` → `user_skills` (canonical user↔skill link)

| Field | Type | Notes |
|:--|:--|:--|
| `userId` | Int | |
| `skillId` | Int | FK → `Skill` |
| `skillName` | String | denormalized display name |
| `source` | String | default `"manual"` |
| `level` | String? | e.g. Beginner / Intermediate |
| `verified` | Boolean | set by skill tests |

Unique on `(userId, skillId)`.

#### `SkillCatalog` → `skill_catalog`

Discovery/generation catalog: `name @unique`, `category`, `status`, `relatedRoles`,
`dependsOn`, `questionTarget`, `generationPriority`. Profile saves auto-upsert here
with `category = "user_profile"`, `status = "active"`.

#### `RoleCatalog` → `role_catalog`

Role blueprint: `title @unique`, `category`, `essentialSkills`, `advancedSkills`,
`recommendedSkills`, `normalSkills`, `coreTopics`, `softSkills`, `skillRequirements`,
`status`. This is the curriculum source for target-role roadmaps.

### 6.2 Skill Engine / roadmap models

- **`InitialSkillRoadmap`** (`initial_skill_roadmaps`) — the stage container.
  Key fields: `targetRole`, `version`, `generationSource`
  (`profile` \| `role-change` \| `manual` \| `mastery` \| `target-role`),
  `stageCode` (`STG-01`, `STG-02`, … or NULL for internal roadmaps),
  `stageNumber`, `stageType` (`BASELINE_PROFILE` \| `CUSTOM_AI_ORDERED`),
  `selectedSkills`, `stageStatus`, `isFinalExamUnlocked`, `isFinalExamCompleted`.
  Unique `(userId, targetRole, version)` and `(userId, stageCode)`.
- **`RoadmapItem`** (`roadmap_items`) — ordered assessment item. Strict curriculum
  scope is **only** `mustHave` \| `goodToHave` \| `coreTopics`; individual tests are
  scored out of 30, final exams out of 50.
- **`TargetRoleTopicProgress`** (`target_role_topic_progress`) — additive 50%
  practice-benchmark ledger per `(userId, targetRole, topic)`. Never written by
  official skill tests.

### 6.3 Other model groups

Resume (`Resume`, `ResumeSnapshot`, `AtsAnalysis`, `ResumeSkillAnalysis`,
`ResumeTemplateRegistry`/`Version`), aptitude (`AptitudeQuestion`, `AptitudeProgress`,
topic taxonomy), interviews (`InterviewQuestion`, `MockInterview`, `ResumeInterview`),
voice (`VoiceSession`, `VocabularyWord`, `SpeedDrill`, `SpeakingScenario`), gamification
(`XpEvent`, `Achievement`, `BadgeUnlock`, `UserPerformance`, `UserStatsHistory`,
`DailyChallenge`, `ChallengeSubmission`), billing (`Payment`, `Subscription`, `Invoice`,
`BillingWebhookEvent`), admin/system (`AppConfig`, templates, `AuditLog`,
`AiRequestTrace`, `SchedulerRun`, `QuestionGenJob`).

---

## 7. Authentication & Session Flow

### 7.1 Registration (no User row until verified)

1. `POST /api/auth/register` validates `{ name, email, password, username?, target_role? }`.
2. Checks bans and existing accounts, hashes the password, generates a 6-digit OTP,
   and stores a temporary `RegistrationSession` (hashed OTP, expiry, attempts).
   **No `users` row is created.**
3. `POST /api/auth/otp/verify` (type `email_verification`) verifies the OTP and, in a
   transaction, creates the permanent `User` (with `target_role` if supplied) plus a
   `UserPerformance` row. Then it issues the session cookies.
4. Welcome XP and notification are best-effort side effects.

### 7.2 Login / refresh / logout

- `POST /api/auth/login`: validates credentials, rejects unverified/suspended/banned,
  stamps `lastLoginAt`, records `UserActivity`, awards login XP, sets httpOnly
  `token` + refresh cookies.
- `POST /api/auth/refresh`: rotates the refresh token (create-new-then-delete-old in a
  transaction; race-safe).
- `POST /api/auth/logout`: clears cookies and revokes the refresh token.
- `GET /api/auth/me`: authoritative session read (see §8.2).

### 7.3 Authorization boundaries

- `src/proxy.ts` is **optimistic only**.
- Every Route Handler calls `getSessionUser()` (JWT verify + DB lookup + status check).
- Admin routes additionally verify `session.role` server-side.
- `src/lib/profile-gate.ts` gates skill/roadmap/aptitude features on profile completion.

---

## 8. Profile & Settings Data Flow (canonical reference)

### 8.1 UI composition

```
/settings?tab=profile
  └─ src/app/(app)/settings/page.tsx
       └─ src/features/system/SettingsPage/index.tsx
            ├─ ProfileTab        (tab=profile)
            ├─ VoiceTab          (tab=voice)
            ├─ AccountTab        (tab=account)
            ├─ NotificationsTab  (tab=notifications)
            ├─ BillingTab        (tab=billing)
            └─ PrivacyTab        (tab=privacy)
```

`/profile` is a client redirect to `/settings?tab=profile`.
`ProfileTab` composes `ProfileSections.tsx`:
`PersonalSection`, `TargetRoleAndSkillsSection`, `EducationSection`, `LinksSection`,
plus `PrefillReview` for resume extraction.

### 8.2 Read path

`useAuthStore.fetchProfile()` → `authService.getProfile()` → `GET /api/auth/me`:

1. `getSessionUser(req, { include: { userSkills: { include: { skill: true } }, careerTarget: true } })`.
2. `stripPassword(user)`.
3. Flatten `userSkills` into `current_skills: [{ name: skill.name, level }]`.
4. Resolve `targetRole = user.target_role || careerTarget.targetRole || null`.
5. Compute completion with `computeProfileCompletionServer()`.
6. Return the user plus compatibility aliases:
   `target_role`, `targetRole`, `current_skills`, `existingSkills` (names),
   `skills` (objects), `profileCompletion`, `onboarded`,
   `isProfileComplete`, `is_profile_complete`.

`GET /api/auth/profile` returns the same shape (plus the full included relations);
it is available but `/api/auth/me` is the primary session read.

### 8.3 Write path — `PATCH /api/auth/profile`

Client: `ProfileTab.saveSection(payload)` → `authService.updateProfile()` →
`PATCH /api/auth/profile`. The section handlers send a mix of aliases; the server
accepts `target_role` **or** `targetRole`, and `current_skills` / `existingSkills` /
`skills`.

Server sequence (all inside one `prisma.$transaction`):

1. **Validate** with `schemas.profileUpdate` (Zod).
2. **Username uniqueness** check (`409` on clash).
3. **Normalize skills**:
   - `"React"` → `{ name: "React", level: "Beginner" }`
   - `{ name, level? }` → level defaults to `"Beginner"`
   - names are trimmed; empty names dropped.
4. **Upsert `CareerTarget`**: set `targetRole` (incoming or existing) and `skills`
   (names array). Creates the row if absent.
5. **Replace `UserSkill` rows**:
   - For each normalized skill, find `Skill` by `normalizedName`
     (`lowercase`, strip punctuation except `+#. `, collapse spaces); create if missing.
   - Best-effort upsert `SkillCatalog` (`category: "user_profile"`, `status: "active"`).
   - `deleteMany` all `UserSkill` for the user, then `createMany` the new set.
   - Award 25 XP once per user (`skills_update` idempotency key).
   - **Sync Track 1** (`InitialSkillRoadmap` where `version = 1`): update `items` and
     `totalItems`; delete obsolete `RoadmapItem`s with `currentScore < 50`; append
     missing skills as pending high-priority items.
6. **Update `User` columns**: `target_role`, `name`, `username`, `phone`, `location`,
   `bio`, `linkedin_url`, `github_url`, `education_status`, `degree`, `college`,
   `graduation_year`, `profile_image` (only fields present in the payload).
7. **Re-read** the user and evaluate `isProfileFullyComplete()`. If complete, award
   50 XP once (`profile_complete` idempotency key).
8. **Return** the fresh user with `userSkills.skill` + `careerTarget`, shaped exactly
   like §8.2.
9. After commit, `checkAndUnlockAchievements(session.id)` runs best-effort.

Client after save: `setUser(updated)` → `fetchProfile()` → `gamifyStore.refreshProgress()`
→ `router.refresh()` → success toast.

### 8.4 Source-of-truth matrix

| Data | Canonical source | Mirrors / derived | Read by |
|:--|:--|:--|:--|
| Target role | `users.target_role` (first priority) | `career_targets.targetRole` | `/api/auth/me`, profile completion, roadmap resolution |
| Skills | `user_skills` + `skills` (canonical) | `career_targets.skills`, `SkillCatalog` | `/api/auth/me` (`current_skills`), skill engine, gap analysis |
| Skill levels | `user_skills.level` | — | profile UI, skill tests |
| Completion | computed on read (`src/lib/profile-completion.ts`) | `profileCompletion`, `isProfileComplete`, `onboarded` aliases | UI, profile gate |
| Voice choice | `localStorage` (`careersphere.voice.settings.v1`, `sphere_selected_voice`) | best-effort profile sync | all voice features |
| Notification prefs | **UI local state only** (no persistence yet) | — | Notifications tab |
| Privacy prefs | **UI local state only** (no persistence yet) | — | Privacy tab; export builds a local JSON blob |
| Billing | `subscriptions`, `payments`, `invoices` via `/api/billing/*` | `planId` on `User` | Billing tab/store |

**Important:** `target_role` and skills are intentionally dual-written. When changing
profile logic, keep `users.target_role` + `career_targets` + `user_skills` consistent
in the same transaction. Do not "simplify" one away without an explicit migration plan.

### 8.5 Profile completion rules

Only **three** core fields count (`src/lib/profile-completion.ts`):

1. Full name (falls back to email).
2. Target role (`target_role` \| `targetRole` \| `careerTarget.targetRole`).
3. At least one skill (`current_skills` \| `existingSkills` \| `skills` \| `userSkills` \| `careerTarget.skills`).

Bio, links, phone, location, and education are supplementary and do **not** block 100%.
**Profile completion is no longer an access gate (2026-11-30):** `profileIncompleteResponse`
in `src/lib/profile-gate.ts` now always returns `null`, so every authenticated user can
open every feature immediately. The completion *calculation* still powers Settings UI
progress and the `isProfileComplete` / `onboarded` aliases — it just does not block routes.

### 8.6 Downstream consumers of profile data

- **Skill Engine** (`/api/skill-tests/*`, `src/lib/skill-roadmap.ts`):
  `createInitialRoadmap()` in `baseline` mode derives Stage 1 items **exclusively**
  from `user_skills`; the target role's catalog only classifies/prioritizes them.
  It creates `InitialSkillRoadmap` with `generationSource: "profile"`,
  `stageType: "BASELINE_PROFILE"`, `stageCode: "STG-0N"`.
- **Skill Engine entry flow (2026-11-30):**
  `SkillEngine/index.tsx` derives `roleModalOpen` when a signed-in non-admin user has
  no `target_role`/`targetRole`; submitting the focused modal calls
  `PATCH /api/auth/profile` (`target_role`) then `fetchProfile()` so DB + local state
  stay in sync. `Skill Test` (`TestSection` → `CurriculumAndFinalTest`) treats
  `userProfileSkills.length === 0` with nothing assessed as a **first-run setup**:
  the inline builder is unlocked, shows Target-Role-suggested skills + custom topics,
  and on submit calls `authService.updateProfile({ target_role, current_skills })`
  (then invalidates `skill-roadmap-tracks` / `initial-skill-roadmap`), which makes
  `GET /api/skill-roadmap/tracks` synchronize Stage 1 to exactly the chosen skills.
  Later stages still use `POST /api/skill-roadmap/tracks` behind the final-exam gate.
- **Target Role Roadmap** (`/api/roadmap/target-role`):
  `resolveTargetRoleForUser()` reads `users.target_role` then
  `careerTarget.targetRole`, falling back to the first active `RoleCatalog` role
  (and persisting it). The roadmap itself is read-only and never truncated by skills.
- **Gap analysis / role matching / ATS**: consume `user_skills`, `careerTarget`,
  and `RoleCatalog` blueprint data. Do not mutate profile rows from these features.
- **Mentor / interview / resume**: read the same profile payload for grounding.

### 8.7 Resume → profile auto-fill

`POST /api/auth/profile/parse-resume` (auth + AI rate limit) accepts a file
(PDF/DOCX/TXT, ≤10 MB) or `resumeText`. Scanned PDFs may return
`{ status: "processing", jobId }`; the client polls `/api/documents/jobs/[jobId]`
and resubmits recovered text. The response is **review-only** (`extracted`,
`source`, `confidence`). `ProfileTab` shows `PrefillReview`; only after the user
accepts does it seed the edit forms. Persistence still happens through
`PATCH /api/auth/profile`.

### 8.8 Other Settings tabs (do not over-assume persistence)

- **AccountTab**: password change via `POST /api/auth/password/change`. The email-change
  UI calls `requestOtp(newEmail, "change_email")`, but `schemas.otpRequest` only accepts
  `email_verification` / `password_reset`, and confirmation is currently a success toast
  only — treat email change as **not fully wired** (see §14).
- **VoiceTab**: 8 Gemini voices; persisted in `localStorage` via `VoiceSettingsContext`.
- **NotificationsTab**: toggles are React state with a simulated save toast. There is
  **no API call** yet. Do not build features that assume server persistence.
- **PrivacyTab**: toggles are local state; "export" builds a client-side JSON blob from
  the auth store. Account deletion UI is present but not wired to a route.
- **BillingTab**: uses `useBillingStore` + `useRazorpay` + `/api/billing/*`.

### 8.9 Known quirks / do-not-break list

- `User` uses snake_case columns (`target_role`, `profile_image`, `created_at`).
- `GET /api/auth/me` returns the user object directly inside `{ success, data }`;
  `http.ts` unwraps it. The `"user" in res` guard in the store is legacy tolerance.
- Registration writes only `users.target_role`, not `CareerTarget`; the first profile
  save creates `CareerTarget`.
- Skills are replaced wholesale on every profile save (`deleteMany` + `createMany`),
  so IDs are not stable across saves. Never store a `UserSkill.id` long-term.
- The `version = 1` roadmap sync in the profile PATCH is a special case; other stages
  are managed by the skill engine.
- `SkillCatalog` auto-upsert is best-effort and may be skipped on conflict.
- `/profile` is only a redirect; there is no separate profile page.
- `src/proxy.ts` is the middleware (Next.js 16 rename). Do not add `middleware.ts`.
- `AGENTS.md` contains an auto-generated Next.js block; `next dev` rewrites it.

---

## 9. Strict Guardrails (non-negotiable)

1. **Never modify, delete, refactor, rename, reformat, or "clean up" existing
   unrelated features unless explicitly instructed.** This includes routes, components,
   stores, services, schema fields, migrations, styles, and comments.
2. **Scope discipline.** Touch only the files named in the task plan. If a shared file
   must change, explain why and keep the diff minimal.
3. **No schema changes without explicit approval.** Any Prisma change requires a
   migration, `prisma generate`, and a data-flow review of every consumer.
4. **Preserve API contracts.** Keep the `{ success, data, message }` envelope and the
   existing profile aliases (`target_role`, `targetRole`, `current_skills`,
   `existingSkills`, `skills`, `profileCompletion`, `isProfileComplete`, `onboarded`).
5. **Never weaken security.** Keep `userId: session.id` scoping, httpOnly cookies,
   rate limits, Zod validation, and constant-time webhook checks.
6. **No mock/placeholder data in production paths.** Follow the repo's zero-mock rule.
7. **Respect the design system.** Editorial Luxury palette: `#2563EB` primary,
   `#FFFFFF` surface, `#8B5CF6` secondary, `#F8FAFC` canvas. Use existing UI primitives.
8. **Curriculum scope is strict:** `mustHave`, `goodToHave`, `coreTopics` only.
   Individual skill tests = 30 marks; final exams = 50 marks.
9. **No "Portfolio" concepts/routes/schema/UI.**
10. **Verify before claiming done:** `npm run typecheck` and `npm run lint`. For schema,
    dataset, or build changes also run the relevant README quality gates.
11. **If uncertain, stop and ask.** Do not guess at product intent or invent endpoints.

### Never touch without an explicit task

- `prisma/migrations/**`, `prisma/schema.prisma`
- `src/lib/auth.ts`, `src/lib/session.ts`, `src/lib/auth-tokens.ts`, `src/proxy.ts`
- `src/lib/profile-completion.ts`, `src/lib/profile-gate.ts`
- `src/app/api/auth/profile/route.ts` (unless the task is profile persistence)
- `next.config.ts` headers/redirects, `server.mjs`, relay config
- `AGENTS.md` auto-generated block, `.github/workflows/**`
- Global styles / Tailwind tokens

---

## 10. Task Execution Template (copy into each task)

```
TASK: <one sentence>
SCOPE (files I expect to touch):
  - <path>
  - <path>
READ FIRST: PROJECT_MEMORY.md §<relevant sections>
DATA/API IMPACT: none | <describe>
PLAN:
  1. ...
  2. ...
VERIFY: npm run typecheck && npm run lint
DONE WHEN: <observable outcome>
```

At the end of the task:

```
CHANGED:
  - <path>: <what and why>
NOT CHANGED (intentionally):
  - <areas verified untouched>
MEMORY UPDATE:
  - §<section> updated
  - Task Log row added
NEXT STEP: <one line>
```

---

## 11. Environment Notes

- Required env: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET` (≥32 chars), `CLIENT_URL`,
  `ALLOWED_ORIGINS`, `GEMINI_API_KEY`.
- Optional: `NEXT_PUBLIC_LIVE_RELAY_URL`, `LIVE_RELAY_ALLOWED_ORIGINS`, `CRON_SECRET`,
  `GMAIL_USER`, `GMAIL_APP_PASSWORD`, `RAZORPAY_*`.
- `src/lib/database-config.ts` is the single source for DB URL resolution and pooling;
  production throws closed if `DATABASE_URL` is missing.
- Prisma uses `@prisma/adapter-pg` with a tuned `pg.Pool`; reads use transient retry.

---

## 12. Documentation Index

| Doc | Purpose |
|:--|:--|
| `README.md` | product overview, features, deployment, quality gates |
| `AGENTS.md` | Next.js 16 agent rules (auto-managed block) |
| `.antigraviterules` | standing workspace rules and domain constraints |
| `docs/AI_SYSTEM_DESIGN.md` | full system design, API contracts, anti-patterns |
| `docs/voice-gemini-live.md` | Gemini Live relay, audio pipeline, model routing |
| `data-management/DATA_INVENTORY.md` | dataset registry and question banks |
| `PROJECT_MEMORY.md` | this file — architecture + Goldfish Protocol |

---

## 13. Task Log

> Append newest entries at the top. Keep them short: date, task, files, notes.
> This log is how the next session knows what changed without reading every diff.

| Date | Task | Files touched | Notes |
|:--|:--|:--|:--|
| 2026-12-21 | Document `.env.example` with grouped sections & comments | `.env.example`, `AGENTS.md`, `PROJECT_MEMORY.md` | Organized `.env.example` into 9 commented sections covering URLs/CORS, PostgreSQL/Prisma, JWT/Auth, AI & Gemini Live relay, OCR/Uploads, Gmail SMTP, Razorpay, rate limits/AI quotas, and Redis/Sentry with zero secrets; verified `npm run test:data` (9/9 passing). |
| 2026-12-21 | Modular Monolith refactor, `server/` consolidation & dead-code purge | `docs/ARCHITECTURE.md`, `src/modules/**`, `src/server/{db,auth,voice}/**`, `src/lib/auth-tokens.ts`, `tsconfig.json`, `tailwind.config.ts`, `package.json`, `server/README.md` | Migrated `server/grammar-engine.*` into `src/server/voice/`, isolated ONLY the minimal Gemini Live WebSocket relay transport in `server/` (`live-relay*.mjs`), consolidated Prisma (`src/server/db/`) and auth/session/OTP/bans guards (`src/server/auth/`) with `server-only`, moved active domain modules from `src/features/` to 19 bounded-context folders under `src/modules/`, removed `@server/*` alias, and purged 262 dead legacy files, empty dirs, `src/assets/`, stale dev logs, and 3 unused npm dependencies (`canvas-confetti`, `@types/canvas-confetti`, `react-dropzone`). |
| 2026-12-21 | Global UI spatial precision, slim sidebar, background blending & layout balance pass | `src/components/layout/{Sidebar,AppShell,Topbar}.tsx`, `src/features/admin/AdminDashboard/{index,components/AdminSidebar}.tsx`, `src/components/ui/{Card,BackgroundFX}.tsx`, `src/features/marketing/components/CanvasBackdrop.tsx`, `src/app/globals.css`, `tailwind.config.ts`, `src/features/marketing/data/site.ts`, workspace/marketing page containers | Slimmed left sidebar to `218px` (`68px` collapsed) with proportional pill/icon spacing; isolated & softened ambient background animations (`auroraDrift` GPU `transform`/`opacity` + radial fade masks + higher-clarity light canvas veils); tightened multi-column `gap-x-3.5`/`gap-x-4` spacing and balanced adjacent card heights (`items-stretch`, `flex-col justify-between`, real summary footers) across Dashboard, CareerScore, Skill Engine, Aptitude, Daily Challenge, ATS, Resume Workbench, Content Studio, Interview Studio, Voice Practice, AI Mentor, Settings/Billing, Admin, Landing, and Marketing pages. |
| 2026-12-21 | Remove "Or Paste Resume Text" field from ATS Analyzer | `src/features/ats/components/AtsCheckContainer.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Removed the `"Or Paste Resume Text"` textarea, unused `resumeText` state, `"Use Extracted Text"` modal button, and paste-text subtitle/OCR fallback copy in `AtsCheckContainer.tsx` while preserving saved-resume selection, PDF/DOCX/TXT uploads, OCR polling, and extracted text preview. |
| 2026-12-21 | Fix workspace sidebar extra-space alignment & landing/marketing fixed navbar clearance | `src/components/layout/{AppShell,Sidebar}.tsx`, `src/app/page.tsx`, `src/app/(marketing)/layout.tsx`, `src/features/public/LandingPage/index.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Removed redundant `lg:ml-[236px]`/`lg:ml-[72px]` margin on the content column next to the sticky `Sidebar`, restored `px-4 sm:px-6 lg:px-8 py-5 sm:py-6` workspace padding, wired `Sidebar` collapse/expand buttons to `toggleSidebarCollapse`, and added `pt-16` fixed-navbar offset on `/` and `(marketing)` layouts. Verified `typecheck`, `eslint`, `npm run build`, and headless Chromium measurements (`extraGap: 0` at `264px` & `78px`; `68px` desktop / `39px` mobile landing gap). |
| 2026-12-21 | Resolve all remaining merge-divergence TypeScript/ESLint errors, fix `/ats-check` & `/explorers` runtime bugs, and verify production build + 64 Chromium route-viewports | `src/lib/{database-config,env,email,otp,notifications,rate-limit,question-bank,awards,aptitude-pool,aptitude-pool.server,progress}.ts`, `src/app/api/skill-tests/final-assessment/route.ts`, `src/stores/auth-store.ts`, `src/services/skill.service.ts`, `src/components/{ui/{Modal,Card,DataTable,SpeechControls},layout/PageWrapper}.tsx`, `src/features/builds/ResumeBuilder/{contentModel.ts,ResumeOptimizeAndAuditModal.tsx}`, `src/features/explorers/{data.ts,components/role-explorer.tsx}`, `src/features/admin/AdminDashboard/{AdminContentAndAiOps.tsx,AdminUsersAndBans.tsx,components/ReferralsPanel.tsx}`, `src/features/system/SettingsPage/BillingTab.tsx`, `src/features/workspace/{Leaderboard/index.tsx,CareerScorePage.tsx,Dashboard/components/DashboardOverview.tsx,AptitudePage/index.tsx,VoicePractice/{LiveSphereTab,VocabularyAndDrillsTab}.tsx}`, `src/features/{marketing/{components/{CanvasBackdrop,SearchableFAQ},data/faq},public/PricingPage/{index,components/pricingData}}.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Cleared all remaining TypeScript and React 19 ESLint errors (`typecheck` 0 errors, `eslint . --quiet` 0 errors), passed 15/15 unit tests (`src/lib/*.test.ts`), built all 222 Next.js pages (`npm run build`), fixed `DataTable` `undefined === undefined` `sort.dir` crash on `/ats-check` and `RoleCatalog` `role` vs `title` mapping on `/explorers`, and verified 0 failures across HTTP sweep and 64 headless Chromium route-viewports (`1440×900` & `390×844`). |
| 2026-12-21 | Merge-repair: restore legacy UI-kit/lib exports broken by upstream merge (CardContent/CardTitle/ProgressBar/TabItem/DataTableColumn, Badge color/size, strList/istDayKey/XP_LEVELS/english-only helpers, apiErrorMessage/http, services/api default + Compat types) | src/components/ui/{Card,Badge,Progress,Tabs,DataTable,Button,Input,Modal,Dropdown,EmptyState}.tsx, src/lib/{http,normalization,progress,game,english-only}.ts, src/services/api.ts | Typecheck errors reduced from 1,170 to ~435; remaining ~435 are merge-divergence data-shape/legacy-consumer type errors, so production build not yet verified. |

| 2026-12-20 | Pull latest `main` from `origin` | `AGENTS.md`, `PROJECT_MEMORY.md` | Fast-forwarded `main` from `0b2bead` to `b9d6f72`, including the shared `PageSkeleton` loading-state consolidation and redesign progress doc; preserved local changes in `AGENTS.md`, `PROJECT_MEMORY.md`, and `src/lib/db.ts`, retaining both sets of AGENTS summaries. |
| 2026-12-20 | Pull latest `main` from `origin` | `AGENTS.md`, `PROJECT_MEMORY.md` | Fast-forwarded `main` from `dc048b4` to `0b2bead`; preserved local changes in `AGENTS.md`, `PROJECT_MEMORY.md`, and `src/lib/db.ts`, keeping both upstream and local AGENTS task summaries. Validation: typecheck reports 1,170 diagnostics; lint reports 11 errors and 34 warnings. |
| 2026-12-19 | Pull latest `main` from `origin` | `AGENTS.md`, `PROJECT_MEMORY.md` | Fast-forwarded `main` to `dc048b4`; preserved existing local changes in `AGENTS.md`, `PROJECT_MEMORY.md`, and `src/lib/db.ts`, merging the appended AGENTS summaries without discarding either side. |
| 2026-12-17 | Fix PostgreSQL/Supabase TLS self-signed certificate error in `db.ts` | `src/lib/db.ts`, `AGENTS.md`, `PROJECT_MEMORY.md` | Stripped `sslmode`/`ssl`/`pgbouncer` query params before constructing `pg.Pool`, set `ssl: { rejectUnauthorized: false }` for remote PostgreSQL hosts (while keeping `ssl: false` for localhost), added `keepAlive` / `connectionTimeoutMillis` / background pool error handler, and wrapped `PrismaClient` with `withTransientReadRetry`. Verified `prisma.user.findUnique()` succeeds against Supabase pooler and `eslint src/lib/db.ts` passes cleanly. |
| 2026-12-14 | Exact Reference Overview Dashboard (`/dashboard`) Rebuild & Phase 5 Frosted Bento Finalization (`AI Mentor`, `Daily Challenge`, `Notifications`, `Settings`, `Billing`, Shared Modals/Toasts) | `src/features/workspace/Dashboard/components/{DashboardOverview,ActivityHistoryModal}.tsx`, `src/app/(app)/{loading,dashboard/loading,mentor/loading,daily-challenge/loading,notifications/loading,settings/loading,billing/loading}.tsx`, `src/features/mentor/AIMentor/{index,components/{ChatMessages,ChatInput}}.tsx`, `src/features/daily-challenge/components/{DailyChallengeContainer,AnalyticsView,UnifiedTodayChallenge,TodayChallenge}.tsx`, `src/features/system/{NotificationsPage/{index,components/NotificationItem},SettingsPage/{index,components/{NotificationsTab,PrivacyTab,ProfileTab,ProfileSections,VoiceTab,AccountTab,BillingTab}}}.tsx`, `src/components/{ui/{Modal,CommandPalette},session/ActiveSessionGuardModal}.tsx`, `src/app/providers.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Rebuilt `Overview` (`DashboardOverview.tsx` & `dashboard/loading.tsx`) to match the target reference layout with 4 top quick-nav pill buttons (`Analytical Dashboard`, `Skill Tracks`, `AI Mentor`, `Profile`), 8-col Hero (`Learn • Grow • Achieve` + blended `/illustrations/hero-student.jpg`) + 4-col radial `Career Score` card, middle 5/4/3 Bento row (`Learning Progress` 4 rings, `Your Stats` 4 pastel KPI tiles with `This Month` dropdown, `Upgrade to Pro Plan` gradient card with `/illustrations/upgrade-rocket.jpg`), and lower 4/4/4 row (`Recommended for You`, `Recent Activities`, `Achievements`) using real backend metrics. Completed Phase 5 frosted-glass Bento UI upgrades across AI Mentor, Daily Challenge, Notifications, Settings/Billing tabs, `ActivityHistoryModal`, `CommandPalette`, `Modal`, `ActiveSessionGuardModal`, and `Toaster` notifications while preserving `public/image.png`, all APIs, and reference/Phase 1–4 pages. |
| 2026-12-14 | Phase 4: Frosted Bento Refactor on Interview Preparation (`Interview Studio`, `Mock Interviews`, `Voice Practice`) | `src/features/workspace/InterviewStudio/{index.tsx,components/{StudioTabs,InterviewOverview,QuestionBank,InterviewHistoryView,mock/{MockSetup,MockReport},resume/{UploadView,ReportView},video/{VideoInterviewRoom,CandidateStage,StageControls,AiAvatar}}.tsx}`, `src/features/workspace/VoicePractice/{index.tsx,components/{VoiceTabs,analytics/VoiceAnalyticsDashboard,history/VoiceHistorySection,live/{LiveCallView,LiveSpeakingSection,PreJoinSheet,LiveReportView},speaking/{ScenarioLibrary,ScenarioDetail,SpeakingMockSection,RecordingView,FeedbackView}}.tsx,SpeedDrillRoadmap/index.tsx,Vocabulary/VocabularySection.tsx}`, `src/app/(app)/{studio,voice}/loading.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Applied unified Phase 1 frosted-glass Bento design system across `/studio`, `/interviews`, `/voice`, and `/voice-practice`. Upgraded `InterviewOverview` & `VoiceAnalyticsDashboard` with 4-col KPI strips (1 cobalt-to-amethyst gradient spotlight w/ rising-bar watermark), lavender Launch Studio hero setup, frosted `VideoInterviewRoom` stage with non-overlapping circular `"You"` mobile PiP and soft rose End pill, CareerScore-style 2-col diagnostic reports (`MockReport` & `ReportView`) with collapsible Q&A feedback accordions, Leaderboard-style session ledgers (`InterviewHistoryView` & `VoiceHistorySection`), Voice Practice mobile mode bar (`Speed Drill`, `Vocabulary`, `Live Speaking`), cobalt-to-violet gradient speaking visualizers, and live full-duplex `LiveCallView`. Preserved all voice/TTS/STT/camera/PiP logic, 15m timers, 2–5m speaking rules, and all prior completed pages. |
| 2026-12-14 | Phase 3: Frosted Bento Refactor on Resume & Jobs (`ATS Analyzer`, `Resume Workbench`, `Content Studio`, `Role & Job Matching`) | `src/features/ats/components/{AtsCheckContainer,AtsUploadZone,AtsGeneralReport,AtsRoleReport,AtsHistoryView,AtsPreviewModal}.tsx`, `src/features/workspace/ResumeWorkbench/index.tsx`, `src/features/builds/ContentStudio/index.tsx`, `src/features/builds/ResumeBuilder/components/ResumePagePreview.tsx`, `src/features/explorers/components/{EnhancedSearchBar,role-explorer}.tsx`, `src/app/(app)/explorers/page.tsx`, `src/app/(app)/{ats-check,resume,content,explorers}/loading.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Applied Phase 1 frosted-glass Bento design system (`bg-white/90 backdrop-blur-md border-indigo-100/80`, gradient badges/pills/progress bars, CareerScore-style 2-card ATS Score + Diagnostic Summary hero with rising-bar watermark) across `/ats-check`, `/ats-scanner`, `/resume`, `/content`, and `/explorers`. Upgraded ATS Upload Zone with lavender dashed dropzone and circular gradient upload icon; upgraded ATS General/Role reports with verified strengths vs priority fixes splits and matched/missing keyword pills; polished Content Studio split-pane editor/output + slide-over history drawer and ResumePagePreview frosted controls; upgraded `/explorers` (`Role & Job Matching`) with live `/api/roles/match` fit scores, `Dropdown` filters, segmented tabs (`All Roles`, `Best Matches`, `Saved`), frosted role cards, detail blueprint modal, and `EmptyState`. Preserved all parsing, export/print, AI generation, and prior completed pages. |
| 2026-12-14 | Phase 2: Frosted Bento Refactor on Career Development (`Skill Engine` & `Aptitude Practice`) | `src/features/workspace/SkillEngine/{index.tsx,components/{SkillEngineTabs,ScoreProgressBarChart,SkillEngineAnalytics,GapSection,CurriculumAndFinalTest,RoadmapSection,TestSection,TargetRolePractice,SkillTestInitModal,TestHistoryLedger}.tsx}`, `src/features/workspace/AptitudePage/{index.tsx,components/{AnalyticsView,PracticeView,IndividualTopicSelector,TopicsView,TestView,ResultsView,HistoryView}.tsx}`, `src/app/(app)/{skills,aptitude}/loading.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Applied unified Phase 1 frosted-glass Bento design system (`bg-white/90 backdrop-blur-md border-indigo-100/80 rounded-[20px]`/`rounded-2xl`, cobalt-to-amethyst spotlight KPI cards w/ rising-bar watermarks, soft lavender focus spotlights, blue-purple gradient progress bars, segmented pill filters, and pill CTA hierarchy) across `/skills` and `/aptitude`. Skill Engine gained `Home > Career Development > Skill Engine` header + pill CTAs, verified-strengths vs priority-focus split, and connected bento stage track cards (`Completed`/`In Progress`/`Upcoming`) + 50-Mark exam & inline builder styling. Aptitude Practice gained `Home > Career Development > Aptitude Practice` header + Quick Practice CTA, 4-card KPI strip + lavender focus recommendation banner, frosted mode/category/topic cards, and frosted test/results/history workspaces. Left `image.png`, `/dashboard`, and reference pages (`/career-score`, `/refer`, `/leaderboard`, `/achievements`) untouched. |
| 2026-12-14 | Phase 1: Centralized Frosted Bento System, Shell Polish & Overview Dashboard Redesign | `src/lib/design-tokens.ts`, `src/components/ui/{Card,Badge,Button,Progress,EmptyState,Input,Tabs,Dropdown}.tsx`, `src/components/layout/{PageWrapper,Sidebar,Topbar,MobileBottomNav}.tsx`, `src/features/workspace/Dashboard/components/{DashboardOverview,DailyGoalsCard,MomentumCard,ProfileNudge}.tsx`, `src/app/(app)/dashboard/loading.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Standardized frosted-white `bg-white/90 backdrop-blur-md` cards, indigo-lavender soft washes, cobalt-amethyst-magenta spotlight gradients, gradient progress rings/bars, and pill CTA hierarchy across shared primitives. Polished Sidebar (soft lavender-blue active pill + indigo icons), frosted Topbar search/bells/profile, and frosted MobileBottomNav. Rebuilt `Overview` dashboard with Home breadcrumb + header, 5-card KPI + spotlight strip, full-width Highest-leverage action strip, CareerScore + 4-Pillar Learning Progress row, 4-module quick-launch grid, and 3-column Daily Checklist / Recent Activities / Achievements cards. Left `image.png` backdrop and `/career-score`, `/refer`, `/leaderboard`, `/achievements` untouched. |
| 2026-12-14 | Exact XP & Achievements (`/achievements`) Reference Redesign | `src/features/workspace/AchievementsPage/index.tsx`, `src/app/(app)/achievements/loading.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Rebuilt `AchievementsPage` and loading skeleton to match reference screenshot: Home breadcrumb (`Progress > Achievements & Credentials`), amber Trophy header + trophy/laurel/scroll SVG illustration; 4-card top KPI strip (interactive `{streakDays} Day Streak / Leaderboard` card + `Credentials Earned` + `In-Progress Milestones` + `Locked Achievements`); split 4/8 Bento row featuring `Achievement XP` card with gift-box artwork and `Career Progress Analytics` card (`Tier Progress` `Dropdown`, Rank bar + `Total XP` & `Consistency` tiles, 4 connected `Bronze/Silver/Gold/Platinum` `Milestone Tier Progression` cards with medal badges); and `Milestone & Credential Showcase` horizontal shield carousel with pill filter tabs, `<`/`>` scroll controls, and click-to-inspect `BadgeCard` modal. Preserved all `gamifyService` and `badgesData` integrations. |
| 2026-12-14 | Set `public/image.png` as Application-Wide Background | `src/app/globals.css`, `src/components/layout/AppShell.tsx`, `src/features/marketing/components/CanvasBackdrop.tsx`, `src/features/marketing/data/site.ts`, `src/app/login/login-screen.tsx`, `src/features/auth/Register/index.tsx`, `src/features/admin/AdminDashboard/index.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Applied `public/image.png` (`url('/image.png')`, `cover`, fixed/centered) with a subtle luminous wash (`#F5F7FF`) across global `body`, authenticated workspace `AppShell` (loading + active views), public/marketing `CanvasBackdrop` & `BENTO_CANVAS_CLASS` / translucent `BENTO_SECTION_TINT_CLASS`, `/login`, `/register`, and `AdminDashboard` while keeping cards crisp white and high-contrast. |
| 2026-12-14 | Exact Leaderboard (`/leaderboard`) Reference Redesign | `src/features/workspace/Leaderboard/index.tsx`, `src/app/(app)/leaderboard/loading.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Rebuilt Leaderboard to match reference screenshot: Home breadcrumb (`Progress > Leaderboard`) + amber Trophy badge + full-pill white `Share Card` button + trophy podium SVG illustration; `Global Cohort Rankings` container with 5-column cards (4 circular-icon KPI tiles + gradient `Current Level` card with rising chart watermark); `Top Performers` container with full-pill `View Full Rankings` CTA and 3 horizontal rank cards featuring laurel rank badges, avatars, roles, gradient level pills, XP, and consistency/CS chips; and `Global Rankings` table with `Sorted by` `Dropdown`, Progress bars, and server-ranked rows `#4+`. Preserved `gamifyService.getLeaderboard` and `ShareCardModal` contracts. |
| 2026-12-14 | Exact Refer & Earn (`/refer`) Reference Redesign | `src/features/workspace/ReferralPage/index.tsx`, `src/app/(app)/refer/loading.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Rebuilt Refer & Earn page to match reference screenshot: Home breadcrumb (`Progress > Refer & Earn`) + purple Gift header + full-pill gradient `+200 XP Per Referral` badge + gift-box SVG illustration; combined Hero invite card (megaphone network SVG + Referrer/Referee XP tiles + crisp white Referral Code / Direct Invite Link full-pill copy box & circular WhatsApp/LinkedIn/X/Email share buttons); 4-block KPI & Milestone strip; `Pro Access Milestones` 4-tier connected cards with progress bar; side-by-side `Have a Peer's Referral Code?` card & `Referred Peers History` audit ledger with empty-state illustration. Preserved `gamifyService` contracts. |
| 2026-12-13 | Exact CareerScore™ Reference Redesign & Full-Pill Button Pattern | `src/components/ui/Button.tsx`, `src/components/layout/PageWrapper.tsx`, `src/features/workspace/CareerScorePage/index.tsx`, `src/features/workspace/CareerScorePage/components/ScoreBreakdownCard.tsx`, `src/app/(app)/career-score/loading.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Enabled full-pill (`rounded-full`) defaults & blue-violet-magenta gradient / soft-lavender AI button pattern across `Button.tsx`. Rebuilt `CareerScorePage` and `ScoreBreakdownCard` to match reference: Home breadcrumb + Star badge header + full-pill Share Card/Recalculate buttons, 2-card Hero row (gradient ring gauge + ascending watermark card and crisp white Diagnostic Summary card with 3 footer metrics), full-width Highest-leverage action strip, 4-column `4-Pillar Diagnostic Breakdown` cards with full-width pill gradient CTAs, and `Verified Strengths`/`Priority Focus Areas` with gradient bars and soft-lavender `Practice ->` pill buttons. |
| 2026-12-13 | Reference-Exact CareerSphereAI UI Architecture, Overview-First Features & Dropdown System | `src/lib/design-tokens.ts`, `tailwind.config.ts`, `public/illustrations/{hero-student,upgrade-rocket}.jpg`, `src/components/ui/{Dropdown,QuickNavStrip,EducationalIllustrations}.tsx`, `src/components/layout/{Sidebar,Topbar,AppShell,PageWrapper}.tsx`, `src/features/workspace/Dashboard/components/DashboardOverview.tsx`, `src/features/workspace/{CareerScorePage,SkillEngine,AptitudePage,InterviewStudio,VoicePractice,ResumeWorkbench,AchievementsPage}/**`, `src/features/ats/components/{AtsCheckContainer,AtsUploadZone,AtsHistoryView}.tsx`, `src/features/mentor/AIMentor/index.tsx`, `src/features/explorers/components/EnhancedSearchBar.tsx`, `src/features/system/SettingsPage/components/ProfileSections.tsx`, `src/features/admin/AdminDashboard/{index,components/{AdminTopbar,DashboardPanel,AiTracesPanel,crmShared}}.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Matched reference screenshot geometry: stacked `Logo.png` + `Overview` hero pill Sidebar with one-by-one collapsible groups, compact `h-14` search/avatar Topbar, 4-button `QuickNavStrip`, exact 8-section `/dashboard` (`1366×768` laptop fit) with generated student/rocket artwork & SVG illustrations, analytics-first overviews across every major module (`SkillEngine`, `Aptitude`, `InterviewStudio`, `VoicePractice`, `ATS`, `CareerScore`, `AIMentor`, Admin), and custom accessible `Dropdown`/`MultiSelectDropdown` menus replacing raw selects and exposed filter strips. |
| 2026-12-13 | Complete A–Z CareerSphereAI UI/UX Transformation | `src/lib/design-tokens.ts`, `tailwind.config.ts`, `src/app/globals.css`, `src/app/layout.tsx`, `src/lib/chart-palette.ts`, `src/components/ui/**`, `src/components/layout/**`, `src/components/shared/**`, `src/components/voice/SphereAvatar.tsx`, `src/components/session/ActiveSessionGuardModal.tsx`, `src/features/marketing/**`, `src/features/public/**`, `src/features/auth/**`, `src/features/workspace/**`, `src/features/ats/**`, `src/features/builds/**`, `src/features/daily-challenge/**`, `src/features/mentor/**`, `src/features/system/**`, `src/features/admin/**`, `src/app/error.tsx`, `src/app/global-error.tsx`, `src/app/not-found.tsx`, `src/app/(app)/{error,loading}.tsx`, `src/app/(app)/dashboard/loading.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Implemented unified centralized design system (`#2563EB`/`#6D28D9`/`#D946EF` gradients, `#F5F7FF`/`#EEF2FF`/`#F3EFFF`/`#EFF6FF` backgrounds, `#11183F`/`#1E293B`/`#64748B` text, `#E2E8F0`/`#C7D9FF`/`#DDD0FF` borders, semantic green/amber/red states) while preserving `Playpen Sans` font & `public/Logo.png`. Built standardized Button, Card, Input, FormControls, AI components, collapsible Student & Admin sidebars, 17-section Landing Page, auth flows, all student modules, admin console, and error boundaries. Eliminated invalid `Sphere-*` & `#EFF6FF]0` typos and fixed `FeaturesExplorer` tab truncation; zero schema/backend/API changes. |
| 2026-12-05 | Project-Wide 4-Shade Purple Color System (`#F3E8FF` / `#C4B5FD` / `#8B5CF6` / `#5B21B6`) | `src/app/globals.css`, `tailwind.config.ts`, `src/app/**`, `src/components/**`, `src/features/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Defined centralized semantic tokens (`--color-primary`, `--color-primary-light`, `--color-primary-soft`, `--color-primary-deep`, `--color-interactive-hover`, `--color-surface-highlight`, `--color-border-accent`) and unified all public, auth, workspace, dashboard, and admin routes onto `#8B5CF6` Standard Purple. |
| 2026-12-05 | Implement AI Purple Design System (`#F3E8FF` / `#C4B5FD` / `#8B5CF6` / `#5B21B6`) | `src/app/globals.css`, `tailwind.config.ts`, `src/components/ui/{AiBadge,AiInsightPanel}.tsx`, 20 AI `.tsx` files across `Dashboard/ExecutiveBentoGrid`, `AIMentor`, `ats`, `InterviewStudio`, `VoicePractice`, `SkillEngine`, `CareerScorePage`, `ContentStudio`, `AGENTS.md`, `PROJECT_MEMORY.md` | Defined centralized CSS & Tailwind `ai` tokens (`light: #F3E8FF`, `soft: #C4B5FD`, `DEFAULT: #8B5CF6`, `deep: #5B21B6`), built reusable `AiBadge` and `AiInsightPanel` primitives, and applied AI Purple consistently across AI-powered features while preserving semantic Blue/Green/Gold/Red separation. |
| 2026-12-05 | Apply 24px architectural grid system across entire app + update Sign In & Sign Up pages | `src/components/layout/AppShell.tsx`, `src/features/marketing/data/site.ts`, `src/app/login/login-screen.tsx`, `src/app/login/components/HeroPanel.tsx`, `src/features/auth/Register/index.tsx`, `src/features/auth/Register/components/{LeftPanel,RegisterForm}.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Restored a crisp 24px architectural grid system across `AppShell` (`/dashboard` & internal workspace), `BENTO_CANVAS_CLASS` (public/marketing routes), `/login`, and `/register`, and standardized `#1D4ED8` Cobalt / `#6B21A8` Amethyst tokens on auth screens. |
| 2026-12-05 | Step 10: Admin Panel (`/admin`, `/admin-login`) Executive Bento Alignment | `src/features/admin/**` (37 `.tsx` files across Dashboard, Users, Content, Campaigns, AI Prompts/Traces, Settings, and Shell), `AGENTS.md`, `PROJECT_MEMORY.md` | Aligned all 37 Admin Panel modules to `#1D4ED8` Cobalt and `#6B21A8` Amethyst Executive Precision Bento tokens, completing the step-by-step unified redesign across the entire CareerSphere AI web application. |
| 2026-12-05 | Step 9: Growth, Profile & Settings Executive Bento Alignment | `src/features/workspace/{AchievementsPage,Leaderboard,ReferralPage}/**`, `src/features/system/**`, `src/features/builds/**` (16 `.tsx` files), `AGENTS.md`, `PROJECT_MEMORY.md` | Aligned all Growth, Profile, Billing, Notifications, Content Studio, and Settings components to `#1D4ED8` Cobalt and `#6B21A8` Amethyst Executive Precision Bento tokens. |
| 2026-12-05 | Step 8: AI Mentor (Rose) (`/mentor`) Executive Bento Alignment | `src/features/mentor/AIMentor/components/{ChatInput,ChatMessages,ProgressSummary}.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Aligned AI Mentor components to `#1D4ED8` Cobalt and `#6B21A8` Amethyst Executive Precision Bento tokens while preserving Rose persona, split Bento layout, and chat/escalation flows. |
| 2026-12-05 | Step 7: Voice Practice (`/voice`, `/voice-practice`) Executive Bento Alignment | `src/features/workspace/VoicePractice/**` (17 files across Live Speaking, Speaking Mock, Vocabulary, Speed Drill, Analytics, History), `AGENTS.md`, `PROJECT_MEMORY.md` | Aligned all VoicePractice modules to `#1D4ED8` Cobalt and `#6B21A8` Amethyst Executive Precision Bento tokens while preserving Gemini Live speaking, pronunciation practice, vocabulary drills, and analytics. |
| 2026-12-05 | Step 6: Interview Studio (`/studio`, `/interviews`) Executive Bento Alignment | `src/features/workspace/InterviewStudio/components/**` (10 files: `InterviewHistoryView`, `QuestionBank`, `MockReport`, `MockSetup`, `ReportView`, `UploadView`, `AiAvatar`, `CandidateStage`, `StageControls`, `VideoInterviewRoom`), `AGENTS.md`, `PROJECT_MEMORY.md` | Aligned all 10 InterviewStudio subcomponents to `#1D4ED8` Cobalt and `#6B21A8` Amethyst Executive Precision Bento tokens while preserving Mock, Resume, Video, and Question Bank workflows. |
| 2026-12-05 | Step 5: Resume & ATS Workbench (`/resume`, `/ats-check`, `/ats-scanner`) Executive Bento Alignment | `src/features/ats/components/{AtsGeneralReport,AtsHistoryView,AtsPreviewModal,AtsRoleReport,AtsUploadZone}.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Aligned all 5 ATS scanner components to `#1D4ED8` Cobalt and `#6B21A8` Amethyst Executive Precision Bento tokens while preserving the 3-tab `ResumeWorkbench`, General & Role-Based ATS modes, and 1-click Rose AI fix flows. |
| 2026-12-05 | Step 4: Aptitude & SQL Tests (`/aptitude`, `/tests`) Executive Bento Alignment | `src/features/workspace/AptitudePage/components/{AnalyticsView,HistoryView,IndividualTopicSelector,PracticeView,ResultsView,TestView,TopicsView}.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Aligned all AptitudePage subcomponents to `#1D4ED8` Cobalt and `#6B21A8` Amethyst Executive Precision Bento tokens while preserving segmented `AptitudeTabs`, focused `test`/`results` flows, and analytics/history queries. |
| 2026-12-05 | Step 3: Skill Engine & Roadmaps (`/skills`, `/roadmaps`) Executive Bento Alignment | `src/features/workspace/SkillEngine/components/{CurriculumAndFinalTest,GapSection,RoadmapSection,ScoreProgressBarChart,SkillEngineAnalytics,SkillTestInitModal,TargetRolePractice,TestCountdown,TestHistoryLedger,TestSection}.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Aligned all SkillEngine subcomponents to `#1D4ED8` Cobalt and `#6B21A8` Amethyst Executive Precision Bento tokens while preserving inline Target Role switcher, `SkillEngineTabs`, stage assessments, gap diagnostics, and roadmap flows. |
| 2026-12-04 | Step 2: CareerScore™ Hub (`/career-score`) Executive Bento Refactor | `src/features/workspace/CareerScorePage/index.tsx`, `ScoreBreakdownCard.tsx`, `scoreData.ts`, `BarChartIcon.tsx`, `ShareCardModal.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Replaced side-effect `useMemo` animation with clean `useEffect`, eliminated duplicate 4-`StatCard` row above `ScoreBreakdownCard`, removed contest promo clutter in favor of direct "Improve lowest pillar" action, unified `#1D4ED8`/`#6B21A8`/`#10B981`/`#EF4444` tokens & `rounded-full` Cobalt pills, fixed `70%+` label, and applied `"Rose"` fallback attribution. |
| 2026-12-04 | Step 1: Dashboard (Overview) — Direct-Access Bento Consolidation | `src/features/workspace/Dashboard/components/DashboardOverview.tsx`, `WelcomeBanner.tsx`, `ProfileNudge.tsx`, `ExecutiveBentoGrid.tsx`, `DailyGoalsCard.tsx`, `ActivityFeed.tsx`, `ActivityHistoryModal.tsx`, `MomentumCard.tsx`, `src/app/(app)/dashboard/loading.tsx`, deleted `QuickActions.tsx` & `ProfileProgressCard.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Eliminated duplicate 4-StatCard strip, redundant 8-card `QuickActions` grid, standalone Technical Stack banner, and duplicate `ProfileProgressCard`; surfaced pillar trends inside CareerScore Bento card, added Voice/Challenge/Resume launchers into Quick Scan card, trimmed duplicate streak/XP boxes in `MomentumCard`, added Rose fallback name, and enforced Executive Precision Bento `#1D4ED8`/`#6B21A8`/`#FFFFFF` tokens. |
| 2026-12-04 | Step 0: Source Foundation & Navigation Shell (Executive Precision Bento) | `tailwind.config.ts`, `src/app/globals.css`, `src/app/layout.tsx`, `src/stores/ui-store.ts`, `src/lib/roadmap-study.ts`, `src/components/ui/BrandLogo.tsx`, `src/components/layout/Sidebar.tsx`, `src/components/layout/Topbar.tsx`, `src/components/layout/MobileBottomNav.tsx`, `src/components/layout/PageWrapper.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Locked 100% Light Executive Precision Bento tokens (`#F0F4F8 -> #F8FAFC -> #EEF2FF`, `#1D4ED8` Cobalt, `#6B21A8` Amethyst, `#10B981` Success, `#EF4444` Danger), stripped `darkMode`/`setTheme`/remaining `dark:` classes, added Sidebar collapse toggle & Rose (`rose@careersphereai.codenxte.com`) fallback attribution, locked Topbar `90%` & PageWrapper `85%` widths, and styled MobileBottomNav & BrandLogo. |
| 2026-12-04 | Remove background dot-grid pattern across internal AppShell and public CanvasBackdrop | `src/components/layout/AppShell.tsx`, `src/features/marketing/components/CanvasBackdrop.tsx`, `src/features/marketing/data/site.ts`, `src/app/(marketing)/layout.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Stripped `radial-gradient(#e2e8f0_1px,transparent_1px)` `[background-size:16px_16px]` and `BENTO_DOT_GRID_CLASS` so both internal and public web application backgrounds render smooth light gradients with zero dot patterns. |
| 2026-12-04 | Complete Executive Precision Bento internal workspace refactor & direct-access UX upgrade | `src/components/layout/**`, `src/components/ui/**`, `src/components/voice/SphereAvatar.tsx`, `src/proxy.ts`, `src/app/(app)/**`, `src/features/workspace/**`, `src/features/ats/**`, `src/features/mentor/**`, `src/features/system/SettingsPage/**`, `src/lib/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Aligned Topbar (`90%` width), collapsed Sidebar (`w-20`), `AppShell` bottom clearance (`pb-20 lg:pb-6`), and `Tabs`/`Card` Cobalt Pill system. Added `ExecutiveBentoGrid` on `/dashboard` (CareerScore gauge, Skill tracker, inline ATS quick scan, Interview evals table, Rose quick-log), inline Role switcher on Skill Engine, segmented Aptitude tabs, "Fix with Rose AI" on ATS reports, 2-col clean Bento `/mentor` without doodle SVG, protected route aliases (`/roadmaps`, `/tests`, `/ats-scanner`, `/interviews`, `/voice-practice`), and Rose assistant unification. |
| 2026-12-04 | Lock in unified Executive Precision Bento across public & internal workspace + Direct-Access UX & cleanup | `src/features/marketing/data/site.ts`, `src/features/marketing/components/**`, `src/features/public/**`, `src/app/(marketing)/**`, `src/components/layout/**`, `src/components/ui/**`, `src/features/workspace/ResumeWorkbench/index.tsx`, `src/app/(app)/resume/page.tsx`, `src/features/ats/components/AtsCheckContainer.tsx`, `src/features/builds/ContentStudio/index.tsx`, `src/app/api/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Restored Executive Precision Bento (#F0F4F8->#F8FAFC->#EEF2FF + 16px dot-grid, #FFFFFF cards, Cobalt `#1D4ED8` / White `rounded-full` pills, sticky 90% navbar/footer, 85% `BENTO_SHELL` & `PageWrapper`). Added 5-tab `MobileBottomNav`, converted `/resume` into direct tabbed `ResumeWorkbench` (`ATS Scanner`, `AI Content Studio`, `Resume Interview Prep`), removed dead `ProfileLockGuard`/`ProfileCompletionModal`, deep-linked `QuickActions`, and standardized `Sphere`->`Rose` greetings. Zero feature/API loss. |
| 2026-12-04 | Upgrade public/marketing pages to bright daylight light theme (#FCFDFF / #F4F8FF / #F8F4FF) | `src/features/marketing/data/site.ts`, `src/features/marketing/components/**`, `src/features/public/**`, `src/app/(marketing)/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Replaced muted cool-gray canvas/bands/cards (`#F0F4F8` / `#F1F5F9` / `bg-slate-50`) with bright daylight pearl-sky-lavender blends (`#FCFDFF`, `#F4F8FF`, `#FEFEFF`, `#F8F4FF`), brighter `#2563EB -> #7C3AED` CTAs/highlights, and `border-blue-100` framing. Zero dot patterns, zero `(app)`/schema/API changes. |
| 2026-12-04 | Remove background dot grid and replace direct white card surfaces with blended light colors | `src/features/marketing/data/site.ts`, `src/features/marketing/components/**`, `src/features/public/**`, `src/app/(marketing)/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Removed `BENTO_DOT_GRID_CLASS` from `CanvasBackdrop.tsx` and `site.ts`; replaced `bg-white`/`bg-[#FFFFFF]`/`from-white` card, table, accordion, filter, navbar, footer, and button surfaces with blended light gradients (`from-[#F8FAFC]/95 via-[#EFF6FF]/85 to-[#F5F3FF]/85` and `bg-[#F8FAFC]/90`). Verified 0 dot-pattern matches and zero `(app)`, schema, or API changes. |
| 2026-12-04 | Finalize zero-duplication 4-screen public/marketing architecture with Rose attribution and full SEO/AEO/GEO | `src/features/public/PricingPage/components/pricingData.ts`, `src/features/marketing/data/faq.ts`, `src/app/(marketing)/how-it-works/page.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Separated billing-only FAQs (`pricingData.ts` on `/pricing`) from product/scoring/privacy FAQs (`faq.ts` on `/faq`), aligned `how-it-works/page.tsx` with `HowItWorks()` loop and `BENTO_SECTION_CLASS`/`BENTO_SECTION_TINT_CLASS`, and kept Rose (`rose@careersphereai.codenxte.com`) attribution and `CanvasBackdrop` dot-grid + gradient layers intact. Zero `(app)`, schema, or API changes. |
| 2026-12-04 | Deduplicate cross-page content and standardize all public/marketing pages to 4 full-screen-paced sections | `src/features/public/LandingPage/**`, `src/features/public/PricingPage/**`, `src/features/marketing/components/**`, `src/app/(marketing)/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Removed Hero's duplicate 4-card capability strip and cross-page `TrustSection`/`CareerPaths` bloat on `/` and `/features`/`/how-it-works`; expanded every individual route (`/`, `/features`, `/features/*`, `/how-it-works`, `/pricing`, `/about`, `/career-paths`, `/faq`, `/contact`, `/help-center`, legal) to 4 distinct generous screen bands (`min-h-[70vh..88vh]`, `py-16 lg:py-24`). |
| 2026-12-04 | Make SharedNavbar fixed and restore scrolling MODULE_CHIPS marquee in HeroSection | `src/features/marketing/components/SharedNavbar.tsx`, `src/app/(marketing)/layout.tsx`, `src/features/public/LandingPage/index.tsx`, `src/features/public/LandingPage/components/HeroSection.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Changed `SharedNavbar` wrapper from `sticky top-0` to `fixed inset-x-0 top-0`, added `pt-16` to `<main>` in both `(marketing)/layout.tsx` and `LandingPage/index.tsx`, and added the `animate-marquee` `MODULE_CHIPS` scrolling strip at the bottom of `HeroSection.tsx`. |
| 2026-12-04 | Remove background dot pattern and redesign HeroSection right panel with Telemetry Waveform + Twin KPIs + Shizuka Prompt Console | `src/features/marketing/data/site.ts`, `src/features/public/LandingPage/components/HeroSection.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Stripped `#e2e8f0_1px` dot-grid and `[background-size:16px_16px]` from `BENTO_CANVAS_CLASS` leaving smooth Cobalt/Amethyst/Cyan radial mesh over `#F0F4F8 -> #F8FAFC -> #EEF2FF`; rebuilt `HeroSection` 40% right column with audio cadence waveform, twin CareerScore™ & ATS tiles, and interactive Shizuka prompt chips (`SQL & Skills`, `ATS Bullet KPI`, `Voice Fluency`). |
| 2026-12-04 | Replace Rose attribution with Shizuka and redesign HeroSection with 60%/40% layout and vertical scorecard | `src/app/page.tsx`, `src/app/(marketing)/**`, `src/features/marketing/**`, `src/features/public/LandingPage/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Replaced `Rose` / `rose@` across all public and marketing pages with `Shizuka` (`shizuka@careersphereai.codenxte.com`), set `HeroSection` to `lg:grid-cols-10` (`lg:col-span-6` 60% left / `lg:col-span-4` 40% right), and built a compact vertical CareerScore™ scorecard (`Readiness Mix` / `Activity Log` toggle + Shizuka AI Mentor strip). |
| 2026-12-04 | Redesign HeroSection right panel with Interactive Role-Track Signal Pipeline | `src/features/public/LandingPage/components/HeroSection.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Replaced tabbed Hero preview with a 3-layer connected Role-Track Signal Pipeline (`Full-Stack Engineer`, `AI / ML Engineer`, `Data Analyst`) linking ATS Parser + Timed Drills -> CareerScore™ Engine Hub -> Rose AI Mentor tip. |
| 2026-12-04 | Upgrade public/marketing gradient system, 90% chrome / 85% content proportions, and gradient highlight cards/CTAs | `src/features/marketing/data/site.ts`, `src/features/marketing/components/**`, `src/features/public/**`, `src/app/(marketing)/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Replaced flat white canvas/sections with Ice-Blue-to-Pearl gradient + Cobalt/Amethyst/Cyan radial washes + 16px dot-grid, added `BENTO_CHROME_SHELL` (90% desktop Navbar/Footer) and 85% desktop `BENTO_SHELL`, and applied Cobalt-to-Amethyst gradient CTAs and tinted highlight surfaces (`BENTO_GRADIENT_CARD_CLASS`). Zero `(app)`, schema, or API changes. |
| 2026-12-04 | Complete Cobalt/Amethyst Light-Theme redesign + Technical SEO/AEO/GEO architecture across all public/marketing pages | `src/app/page.tsx`, `src/app/robots.ts`, `src/app/(marketing)/**`, `src/features/marketing/**`, `src/features/public/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Enforced `#F0F4F8` dot-grid + Cobalt/Cyan radial canvas, `w-full lg:w-[80%] mx-auto` `BENTO_SHELL`, `auto-rows-fr` equal-height Bento cards, 6-module GridFeatures, 3-step How It Works, Traditional vs CareerSphere AI `ComparisonSection`, `FeaturesExplorer`, `SearchableFAQ`, INR/USD pricing clarity, Rose (`rose@careersphereai.codenxte.com`) attribution, `SoftwareApplication`/`Organization`/`FAQPage`/`BreadcrumbList` JSON-LD, and AEO/GEO summaries. Zero `(app)`, schema, or API changes. |
| 2026-12-04 | Redesign HeroSection with interactive tabbed workbench preview and replace dot background with smooth ambient mesh gradient | `src/features/marketing/data/site.ts`, `src/features/public/LandingPage/components/HeroSection.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Replaced dot-pattern `BENTO_CANVAS_CLASS` with smooth radial/linear Cobalt/Amethyst/Emerald gradient over `#F8FAFC`/`#F0F4F8`; rebuilt `HeroSection` with 4-tab interactive preview (`CareerScore™`, `ATS Scanner`, `Skill Roadmap`, `Rose Mentor`) and 4-card bottom module dock. |
| 2026-12-04 | Redesign all public and marketing pages with full-width Cobalt/Amethyst Pro-SaaS Bento design system | `src/app/(marketing)/**`, `src/features/marketing/**`, `src/features/public/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Migrated to `#F0F4F8` blueprint canvas (`BENTO_CANVAS_CLASS`), full-width `BENTO_SHELL` (`w-full px-4 sm:px-6 lg:px-10 xl:px-14`), `#1D4ED8` Cobalt, `#6B21A8` Amethyst, `#10B981` Green, `#EF4444`/`#FEF2F2` alerts, 5-compartment Hero Bento showcase, 4 Spotlight blocks, 4-stage Connected Pipeline, and Rose attribution. Zero `(app)`, schema, or API changes. |
| 2026-12-04 | Swap dot-grid background for smooth ambient mesh gradient on public/marketing pages | `src/features/marketing/data/site.ts`, `src/features/public/LandingPage/components/HeroSection.tsx`, `src/features/public/PublicProfile/index.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Replaced dot-pattern backgrounds with `#F3F4F6` soft violet/pink/green radial mesh gradient and `bg-gradient-to-br` inside Hero Spatial Node Canvas. |
| 2026-12-04 | Redesign all public/marketing pages with full-width Spatial Roadmap Canvas design system | `src/app/(marketing)/**`, `src/features/marketing/**`, `src/features/public/**`, `AGENTS.md`, `PROJECT_MEMORY.md` | Applied `#F3F4F6` dot-grid canvas, `#FFFFFF`/`#E5E7EB` node cards, `#7C3AED` / `#10B981` / `#EC4899` palette, curved SVG node connectors, and `w-full` edge-to-edge fluid grids (`SPATIAL_SHELL`). Zero `(app)` workspace, schema, or API changes. |
| 2026-12-04 | Upgrade LegalPage TOC layout and author production Privacy Policy and Terms & Conditions | `src/features/marketing/components/LegalPage.tsx`, `src/features/marketing/data/site.ts`, `src/app/(marketing)/privacy-policy/page.tsx`, `src/app/(marketing)/terms/page.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Added `max-w-4xl` sticky Table of Contents + H3 subsections in `LegalPage`; documented AI processing, Razorpay, Google AdSense, Tamil Nadu governing law, and `4 December 2026` dates. Zero schema/API changes. |
| 2026-12-04 | Audit and replace fake metrics, Coming Soon/Portfolio placeholders, and trial/cancellation inaccuracies with authentic product-led content | `src/app/layout.tsx`, `src/app/sitemap.ts`, `src/app/(app)/resume/page.tsx`, `src/app/(marketing)/**`, `src/features/marketing/**`, `src/features/public/LandingPage/**`, `src/features/public/PricingPage/**`, `src/features/workspace/ReferralPage/index.tsx`, `src/lib/constants.ts`, `AGENTS.md`, `PROJECT_MEMORY.md` | Removed `/features/portfolio-builder`, fixed `careersphereai.codenxte.com` URLs/JSON-LD, aligned Razorpay billing/cancellation/refund copy with backend routes, documented all 7 live core modules and 4-step workflow, fixed mobile `PricingCard` scale overflow. No schema or API contract changes. |
| 2026-11-30 | Remove profile-completion lock; add Skill Engine Target Role prompt; add first-run Skill Test roadmap builder with profile skill sync | `src/lib/profile-gate.ts`, `src/components/layout/AppShell.tsx`, `src/components/layout/Sidebar.tsx`, `src/features/workspace/Dashboard/components/DashboardOverview.tsx`, `src/features/workspace/SkillEngine/index.tsx`, `src/features/workspace/SkillEngine/components/TestSection.tsx`, `src/features/workspace/SkillEngine/components/CurriculumAndFinalTest.tsx`, `AGENTS.md`, `PROJECT_MEMORY.md` | Gate now returns `null`; UI lock/modal removed. Target-role modal writes via `PATCH /api/auth/profile`. First-run builder syncs selected skills to profile so Stage 1 syncs. No schema/API contract changes. |
| 2026-11-29 | Wire the Elephant/Goldfish protocol into every agent entry point | `AGENTS.md`, `CLAUDE.md`, `.cursorrules`, `.antigraviterules` | Docs only. Thin pointers added; `PROJECT_MEMORY.md` stays canonical. No app code/schema/config changed. |
| 2026-11-29 | Initialize Elephant/Goldfish workflow; document architecture + profile/settings data flow | `PROJECT_MEMORY.md` | Documentation only. No application code, schema, or config changed. |

---

## 14. Open Questions / Watch List

These are observations, not instructions. Resolve only with an explicit task.

- `NotificationsTab` and `PrivacyTab` toggles are client-local (simulated persistence).
  If real persistence is requested, it needs a schema/API decision first.
- `target_role` / `careerTarget.targetRole` and `user_skills` / `careerTarget.skills`
  are dual-written. A future consolidation would be a cross-cutting migration.
- `PrivacyTab` account deletion UI is not wired to an API route.
- `AccountTab` email change is not fully wired: it sends OTP type `change_email`, which
  `schemas.otpRequest` rejects, and the confirm step is a toast only.
- The `version = 1` Track 1 roadmap sync inside the profile PATCH is tightly coupled
  to profile saves; changing skill-replacement semantics affects it.
