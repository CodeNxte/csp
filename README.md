# CareerSphereAI

<div align="center">

![CareerSphereAI Banner](https://careersphereai.codenxte.com/Logo.png)

### The Autonomous, Multi-Engine AI Career Acceleration Ecosystem

[![Production Platform](https://img.shields.io/badge/Production-careersphereai.codenxte.com-2563EB?style=for-the-badge&logo=vercel&logoColor=white)](https://careersphereai.codenxte.com)
[![Next.js](https://img.shields.io/badge/Next.js%2016-App%20Router-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React%2019-Turbopack-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript%205-Strict%20Mode-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma%20ORM-6.19%20Pooled-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/Supabase-PostgreSQL%2015-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Gemini Live](https://img.shields.io/badge/Google%20Gemini%20Live-Bidi%20WebSocket-8E75C4?style=for-the-badge&logo=google&logoColor=white)](https://deepmind.google/technologies/gemini/)

<p align="center">
  <b>CareerSphereAI</b> is an enterprise-grade AI career preparation, skill validation, and interview intelligence platform. Designed with an <b>Editorial Luxury</b> aesthetic and engineered for ultra-low latency, it guides candidates end-to-end: from profile-grounded competency gap analysis to multi-stage adaptive skill testing, quantitative aptitude sprints, real-time Gemini Live voice coaching, virtual face-to-face AI interview simulations, and holistic career readiness evaluation.
</p>

</div>

---

## Table of Contents

- [Architectural Overview](#architectural-overview)
- [Key Features & Core Modules](#key-features--core-modules)
  - [1. AI Resume Builder & Public Share Engine](#1-ai-resume-builder--public-share-engine)
  - [2. ATS Resume Checker & Optimizer](#2-ats-resume-checker--optimizer)
  - [3. Multi-Stage Skill Engine & 50-Mark Final Exams](#3-multi-stage-skill-engine--50-mark-final-exams)
  - [4. AI Voice Practice & Communication Studio (Gemini Live)](#4-ai-voice-practice--communication-studio-gemini-live)
  - [5. Virtual Face-to-Face AI Interview Studio](#5-virtual-face-to-face-ai-interview-studio)
  - [6. Aptitude Sprints & Topic Drills](#6-aptitude-sprints--topic-drills)
  - [7. 360° Career Readiness Score & Share Cards](#7-360-career-readiness-score--share-cards)
  - [8. 24/7 AI Career Mentor](#8-247-ai-career-mentor)
  - [9. Daily Challenges, Streaks & Gamification](#9-daily-challenges-streaks--gamification)
  - [10. Enterprise Admin Management Portal](#10-enterprise-admin-management-portal)
  - [11. Subscriptions & Payment Infrastructure](#11-subscriptions--payment-infrastructure)
- [System Architecture & Engineering Design](#system-architecture--engineering-design)
  - [Unified Backend & Live Relay Architecture](#unified-backend--live-relay-architecture)
  - [Strict English-Only Speech & Half-Duplex Audio Pipeline](#strict-english-only-speech--half-duplex-audio-pipeline)
  - [Database & Connection Pooling](#database--connection-pooling)
  - [Security, Cryptography & Access Control](#security-cryptography--access-control)
- [Tech Stack](#tech-stack)
- [Project Directory Layout](#project-directory-layout)
- [Getting Started & Local Setup](#getting-started--local-setup)
- [Environment Variables](#environment-variables)
- [Quality Gates & Production Verification](#quality-gates--production-verification)
- [Production Deployment](#production-deployment)
- [Architecture & Documentation Index](#architecture--documentation-index)
- [License](#license)

---

## Architectural Overview

```
                                      +---------------------------------------------+
                                      |         Candidate / Browser Client          |
                                      +---------------------------------------------+
                                             |                              |
                             HTTP / HTTPS    |                              | WebSocket (WSS)
                                             v                              v
                      +----------------------------------+    +----------------------------+
                      | Next.js 16 App Router Backend    |    | Gemini Live Voice Relay    |
                      | - RSC & Dynamic Server Actions   |    | - Embedded or Standalone   |
                      | - Optimistic Navigation Proxy    |    | - 24 kHz PCM Bi-di Stream  |
                      | - Cryptographic JWT + Anti-IDOR  |    | - Ticket-Gated Auth        |
                      +----------------------------------+    +----------------------------+
                                 |              |                            |
                 Prisma ORM 6.19 |              | AI API Request             | Google AI Studio
                (Transaction     |              | (Fallback Mesh)            | (BidiGenerateContent)
                 Pooler)         v              v                            v
                      +-------------------+   +--------------------+   +-------------------+
                      | Supabase Postgres |   | Multi-Tier LLM Mesh|   | Google Gemini     |
                      | - 50+ Core Models |   | - Gemini 2.5 Flash |   | Live v1beta Voice |
                      | - Hashed Tokens   |   | - GPT-4o-mini      |   | (Puck, Charon...) |
                      | - Activity Logs   |   | - Puter.js Engine  |   +-------------------+
                      +-------------------+   +--------------------+
```

---

## Key Features & Core Modules

### 1. AI Resume Builder & Public Share Engine
- **Structured Interactive Builder**: Build high-impact resumes tailored to target tech, product, and business roles with guided section forms (Executive Summary, Work Experience, Technical Skills, Education, Projects, and Certifications).
- **Snapshot Versioning & Safe Restore**: Save unlimited checkpoint snapshots of resumes; preview historical revisions and restore any snapshot with zero data loss.
- **Multi-Format Export**: Generate pixel-perfect downloadable PDFs, formatted Microsoft Word documents (`.docx`), and structured JSON schemas for automated portfolio imports.
- **Public Share Links (`/resume/shared/[token]`)**: Share read-only, beautifully formatted portfolio views with recruiters via token-gated public URLs that open seamlessly without requiring login.

### 2. ATS Resume Checker & Optimizer
- **Applicant Tracking System (ATS) Simulation**: Proprietary scoring engine parses uploaded resumes and evaluates them against target Job Descriptions (JD).
- **Granular Score Breakdowns**: Delivers a transparent 0–100% score decomposed into hard skill keyword density, soft skill alignment, formatting compliance, and section completeness.
- **One-Click AI Optimization**: Suggests exact bullet-point rewrites incorporating quantified metrics, action verbs, and missing high-priority keywords to bypass automated ATS filters.

### 3. Multi-Stage Skill Engine & 50-Mark Final Exams
- **Stage 1 (Profile Baseline)**: Dynamically generated from **every skill** recorded in the candidate's profile. Generates focused 30-question assessments strictly scoped to `mustHave`, `goodToHave`, and `coreTopics`.
- **Dynamic Stage Builder (Stage 2 → Stage N)**: Candidates can search and select advanced technologies; the AI algorithm prioritizes, tracks prerequisites, and bundles them into milestone stages (`STG-01`, `STG-02`, ...).
- **High-Stakes 50-Mark Final Exams**: High-difficulty comprehensive final exams unlock exclusively after all child skill assessments in that stage are mastered. Passing the final exam marks the stage `COMPLETED` and unlocks the subsequent stage.
- **Automated Gap Analysis & Post-Assessment Reports**: Instant report generation (`View Report`) identifying candidate weak spots and automatically generating focused learning roadmaps.

### 4. AI Voice Practice & Communication Studio (Gemini Live)
- **Bidirectional WebSocket Voice Streaming**: Powered by Google Gemini Live v1beta (`server/live-relay.mjs`) operating with low-latency 24 kHz PCM audio and server-side API key isolation.
- **Strict English-Only Audio Pipeline**: Complete STT and TTS lock to English (`en-IN` / `en-US`). Automatically transliterates Indian and regional accents phonetically into Latin script, preventing incorrect language switching.
- **8 Neural Sphere Voices**: Candidates select from 8 distinctive voices in Settings: **Aoede, Kore, Puck, Charon, Fenrir, Leda, Orus, and Zephyr**.
- **Speed Drill Roadmaps**: High-intensity fluency drills updated to **5 phrases per level** with an **80% accuracy auto-pass threshold**, half-duplex echo prevention, and reserve-pool phrase replacements.
- **Daily Vocabulary**: Multi-speed audio playback featuring **Listen Slow (0.68x)** for phonetic articulation and **Listen Fast (1.1x)** for natural rhythm, coordinated via a strict sequential flow: `AI Spoken Prompt -> "3… 2… 1… Start!" Countdown -> Active Microphone Capture`.

### 5. Virtual Face-to-Face AI Interview Studio
- **Immersive Video & Audio Mock Interviews**: Full video feed, microphone visualizer, and conversational turns simulating real technical and HR interviews.
- **Resume-Grounded Question Generation**: Questions adapt dynamically based on the candidate's uploaded resume, target role, and past answers.
- **STAR-Method Evaluation**: Comprehensive post-interview report analyzing answers using the **STAR methodology** (Situation, Task, Action, Result), rating technical depth, communication clarity, eye contact, and confidence.

### 6. Aptitude Sprints & Topic Drills
- **Triple-Domain Practice**: Full coverage of **Quantitative Aptitude**, **Logical Reasoning**, and **Verbal Ability**.
- **Mixed Practice Mode**: 50-question mock tests simulating corporate campus recruitment exams and national competitive benchmarks with customizable difficulty (Easy, Medium, Hard).
- **Subtopic Sprints**: 30-question focused drills covering Number Systems, Data Interpretation, Syllogisms, Critical Reasoning, Reading Comprehension, and Probability.
- **Detailed Instant Explanations**: Refresh-safe exam sessions with question palettes, countdown timers, and immediate formula-level step-by-step solutions.

### 7. 360° Career Readiness Score & Share Cards
- **Holistic Competency Metric**: An aggregate index (0–1000) synthesized from skill exam scores, interview performance, aptitude percentiles, and ATS resume ratings.
- **Interactive Radar Chart**: Visualizes balance across Technical Prowess, Problem Solving, Communication, System Architecture, and Practical Experience.
- **Viral Share Cards (`ShareCardModal`)**: One-click generation of branded milestone cards with dynamic origin resolution, ready to share on LinkedIn, X (Twitter), and WhatsApp.

### 8. 24/7 AI Career Mentor
- **Context-Aware Career Guidance**: Conversational assistant grounded in candidate profile history, assessment results, and current career objectives.
- **Career Roadmaps & Transition Plans**: Advises on salary negotiation, tech stack transitions, project recommendations, and certification paths.
- **Multi-Turn Memory & Escalations**: Maintains conversation continuity across sessions with structured escalation handling for complex inquiries.

### 9. Daily Challenges, Streaks & Gamification
- **Daily Skill Challenges**: Time-boxed problem-solving challenges refreshed every 24 hours to reinforce daily learning habits.
- **Streak & XP Rewards**: Candidates earn XP and maintain streak counts, leveling up through competitive milestone tiers.
- **Community Leaderboard**: Global, weekly, and domain-specific leaderboards celebrating top performers.

### 10. Enterprise Admin Management Portal
- **Mission Control Dashboard (`/admin`)**: Centralized administration for user management, role assignments, account suspension, and ban enforcement.
- **Automated Question Generation**: Scheduled cron worker generating fresh aptitude, technical, and interview questions.
- **Broadcast Campaigns & Email Deliveries**: Targeted broadcast campaigns, email delivery tracking via Gmail SMTP (Nodemailer), and delivery logs.
- **AI Tracing & Audit Logging**: Real-time observability over AI latency, provider costs, token usage, and system audit trails.

### 11. Subscriptions & Payment Infrastructure
- **Tiered Plans**: Free Starter, Pro Career Accelerator, and Enterprise Interview Mastery tiers.
- **Razorpay Checkout Integration**: Webhook-verified payment lifecycle management with tamper-proof signature validation and automated invoice receipts.
- **Distraction-Free Policy**: **Zero advertisements** during active skill assessments, aptitude exams, or live voice/video interviews.

---

## System Architecture & Engineering Design

### Unified Backend & Live Relay Architecture

CareerSphereAI runs on a **Unified Server (`server.mjs`)** combining Next.js 16 App Router HTTP request handling and the native Gemini Live WebSocket relay on a single port:

```
                          Port 3000 (Unified Server)
                                     |
               +---------------------+---------------------+
               |                                           |
        HTTP/REST Requests                          WebSocket Upgrades
               |                                           |
               v                                           v
     Next.js 16 App Router                     /api/voice/live-ws
   (Server Components & API)                   (Gemini Live Relay)
               |                                           |
               v                                           v
    PostgreSQL / Redis / LLMs                   Google Gemini Live API
```

- **Embedded Relay Mode**: On dedicated Node.js/VPS/Docker environments, the relay attaches directly to the HTTP server instance via `createLiveRelay({ server, ...loadLiveRelayConfig() })`.
- **Standalone Relay Mode**: For serverless deployments (Vercel, AWS Lambda, Netlify), `server/live-relay-server.mjs` runs independently on a persistent VPS. The client connects via `NEXT_PUBLIC_LIVE_RELAY_URL=wss://voice.example.com/api/voice/live-ws` with single-use 60-second tickets.
- **Resilient Fallback**: `server/live-relay-config.mjs` automatically falls back to `ALLOWED_ORIGINS` or `http://localhost:3000` if `LIVE_RELAY_ALLOWED_ORIGINS` is not explicitly declared.

### Strict English-Only Speech & Half-Duplex Audio Pipeline

To eliminate unwanted language switching when candidates speak with regional or Indian accents:

```
[User Mic] ---> [Live Audio Stream] ---> [Gemini Live Server Relay]
                                                    |
                                          (System Instruction:
                                           "Always interpret audio strictly as English;
                                            phonetically transliterate regional words;
                                            never switch languages.")
                                                    |
[UI Display] <--- [English-Only Transcript] <-------+
```

1. **Hardware & STT Lock**: `SpeechRecognition.lang` and Gemini Live audio configurations are strictly locked to `en-IN` / `en-US`. Automatic locale detection is permanently disabled.
2. **Strict Half-Duplex Execution**: The microphone is hardware-muted while AI prompts or TTS play, preventing speaker-to-mic acoustic feedback loops.
3. **Phonetic Transliteration**: Non-Latin scripts are rejected at the sanitizer boundary (`sanitizeEnglishText`), transliterating words phonetically into Latin letters (e.g., `"enna"`).

### Database & Connection Pooling

- **Prisma ORM 6.19 + `@prisma/adapter-pg`**: Directly integrates `@prisma/adapter-pg` backed by a tuned `pg.Pool` (`max: 15`, `idleTimeoutMillis: 30000`, `keepAlive: true`).
- **Transient Read Retry**: Database reads are wrapped with `withTransientReadRetry()`, surviving occasional Supabase transaction pooler resets without surfacing 500 errors to users.
- **Single Source of Truth (`src/lib/database-config.ts`)**: Centralizes database resolution for development, testing, and production modes. Throws closed immediately in production if `DATABASE_URL` is absent.

### Security, Cryptography & Access Control

- **Custom JWT + HTTP-Only Cookies**: Access tokens (15m expiry) and rotating SHA-256 hashed refresh tokens (7d expiry) stored in the Prisma `RefreshToken` model.
- **Anti-IDOR Protection**: Every data mutation and query strictly enforces `userId: session.id` in the `where` clause.
- **Constant-Time Cryptography**: All cron endpoints (`daily-cron`, `campaigns/due`, `question-gen/cron`) and payment webhooks use `crypto.timingSafeEqual` with length-guarding to prevent timing side-channel attacks.
- **Optimistic Proxy Boundary**: [src/proxy.ts](file:///c:/Users/ELCOT/GitHub/CareerSphereAI/src/proxy.ts) operates as a fast client-side redirect guard, while authoritative cryptographic verification (`jwt.verify` + DB account status checks) is enforced inside every Route Handler.

---

## Tech Stack

| Category | Technology | Purpose |
|:---|:---|:---|
| **Framework** | [Next.js 16](https://nextjs.org/) | App Router, Server Components, Turbopack, Standalone output |
| **UI Library** | [React 19](https://react.dev/) | React Server Components, Actions, Suspense, Concurrent Mode |
| **Language** | [TypeScript 5](https://www.typescriptlang.org/) | End-to-end strict type-checking across frontend and backend |
| **Styling** | [Tailwind CSS 3](https://tailwindcss.com/) | Luxury Editorial design tokens, glassmorphism, dynamic viewports (`100dvh`) |
| **Icons & Motion** | [Lucide React](https://lucide.dev/) / [Framer Motion](https://www.framer.com/motion/) | Scalable icons and physics-based UI transitions |
| **Database** | [PostgreSQL 15](https://www.postgresql.org/) ([Supabase](https://supabase.com/)) | Relational data persistence with transaction pooling |
| **ORM** | [Prisma ORM 6.19](https://www.prisma.io/) | Type-safe schema migrations, queries, and `@prisma/adapter-pg` |
| **Real-Time Voice** | [Google Gemini Live](https://ai.google.dev/) | Bidirectional low-latency audio via WebSocket PCM stream |
| **AI Inference** | Google Gemini 2.5 Flash / GPT-4o-mini / Puter.js | Multi-tiered routing for resume, aptitude, and interview evaluations |
| **Client State** | [TanStack React Query v5](https://tanstack.com/query) | Server-state caching, optimistic updates, and background invalidation |
| **Payments** | [Razorpay](https://razorpay.com/) | Secure checkout, subscription billing, and verified webhooks |
| **Emails** | [Nodemailer](https://nodemailer.com/) | Transactional emails and daily digest delivery via Gmail SMTP |

---

## Project Directory Layout

```
CareerSphereAI/
├── prisma/                          # Database configuration and migrations
│   ├── schema.prisma                # 50+ relational data models
│   ├── migrations/                  # Schema migration history
│   └── seed.ts                      # Database seeder script
├── public/                          # Static assets, branding, and icons
├── server/                          # Standalone & embedded Gemini Live relay
│   ├── live-relay.mjs               # WebSocket relay engine
│   ├── live-relay-config.mjs        # Zod environment validation for relay
│   └── live-relay-server.mjs        # Standalone relay server entry point
├── src/
│   ├── app/                         # Next.js 16 App Router
│   │   ├── (app)/                   # Protected application routes (workspace)
│   │   │   ├── aptitude/            # Aptitude drills and sprint exams
│   │   │   ├── ats-check/           # ATS resume checker & optimizer
│   │   │   ├── billing/             # Subscriptions & Razorpay portal
│   │   │   ├── career-score/        # 360° career score & share modal
│   │   │   ├── daily-challenge/     # Daily challenge streaks & leaderboards
│   │   │   ├── dashboard/           # Candidate command center
│   │   │   ├── explorers/           # Role explorer & market career paths
│   │   │   ├── leaderboard/         # Global candidate XP rankings
│   │   │   ├── mentor/              # 24/7 AI Career Mentor chat
│   │   │   ├── profile/             # Profile setup and target domain
│   │   │   ├── resume/              # Resume builder & snapshot management
│   │   │   ├── skills/              # Multi-stage skill engine & final exams
│   │   │   ├── studio/              # Virtual face-to-face AI interview studio
│   │   │   └── voice/               # Gemini Live voice practice & speed drill
│   │   ├── (marketing)/             # Public landing, pricing, and feature pages
│   │   ├── admin/                   # Admin portal & system tools
│   │   ├── api/                     # 100+ REST & Route Handlers
│   │   └── resume/shared/[token]/   # Token-gated public portfolio links
│   ├── components/                  # Shared atomic UI components (Button, Card, Modal...)
│   ├── features/                    # Domain-driven feature modules
│   │   ├── admin/                   # Admin campaigns, users, and audit views
│   │   ├── ats/                     # ATS scoring widgets & keyword analysis
│   │   ├── auth/                    # Login, Register, OTP, Reset Password
│   │   ├── billing/                 # Razorpay checkout & subscription cards
│   │   ├── builds/                  # Resume export & snapshot UI
│   │   ├── mentor/                  # AI mentor chat interface
│   │   └── workspace/               # Voice, Interview, SkillEngine, Aptitude components
│   ├── lib/                         # Core infrastructure utilities
│   │   ├── auth.ts                  # Cryptographic JWT signing & session recovery
│   │   ├── db.ts                    # PrismaClient instance with pg.Pool adapter
│   │   ├── database-config.ts       # Database URL resolution and pooling
│   │   ├── env.ts                   # Server-only Zod environment validation
│   │   ├── english-only.ts          # Accent normalization & script sanitization
│   │   ├── gemini-live/             # Audio engine, Web Speech dual-speed TTS
│   │   └── pdf-ocr.ts               # Worker thread PDF OCR parser
│   ├── services/                    # API client abstraction layer
│   └── proxy.ts                     # Next.js 16 Navigation Proxy (Middleware)
├── tests/                           # Integration and data validation test suites
├── data-management/                 # Central dataset registry & question banks
├── server.mjs                       # Unified server entry point (App Router + WSS)
├── prisma.config.ts                 # Prisma CLI configuration
└── next.config.ts                   # Next.js configuration, redirects, and headers
```

---

## Getting Started & Local Setup

### Prerequisites
- **Node.js**: `>= 20.9.0` (LTS recommended)
- **npm**: `>= 10.0.0`
- **PostgreSQL**: PostgreSQL 15+ or a free [Supabase](https://supabase.com/) instance

### 1. Clone the Repository
```bash
git clone https://github.com/Suresh-Master001/CareerSphereAI.git
cd CareerSphereAI
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Configure your local or Supabase credentials in `.env`:
```env
# Database Connection (Supabase Transaction Pooler + Direct URL)
DATABASE_URL="postgresql://postgres:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="postgresql://postgres:[PASSWORD]@aws-0-[REGION].pooler.supabase.com:5432/postgres"

# Authentication & Security (Server-only custom JWT, min 32 characters)
JWT_SECRET="generate_a_secure_random_string_of_at_least_32_characters"
JWT_EXPIRES_IN="15m"
JWT_REFRESH_EXPIRES_IN="7d"

# App & Client URLs
CLIENT_URL="http://localhost:3000"
NEXT_PUBLIC_API_URL="http://localhost:3000"

# AI Inference Keys
GEMINI_API_KEY="your-google-gemini-api-key"
GEMINI_MODEL="gemini-2.5-flash"

# Voice Relay Settings
LIVE_RELAY_ALLOWED_ORIGINS="http://localhost:3000"
```

### 4. Database Setup & Prisma Generation
```bash
# Push schema directly to your database
npm run prisma:push

# Generate Prisma Client
npm run prisma:generate
```

### 5. Start the Development Server
```bash
npm run dev
```

The unified server will start on **`http://localhost:3000`** with the embedded Gemini Live voice relay running on **`ws://localhost:3000/api/voice/live-ws`**.

---

## Environment Variables

| Variable | Required | Description | Example / Default |
|:---|:---:|:---|:---|
| `DATABASE_URL` | **Yes** | Connection string for Supabase or PostgreSQL with pooling | `postgresql://...:6543/postgres?pgbouncer=true` |
| `DIRECT_URL` | **Yes** | Direct connection string for Prisma migrations | `postgresql://...:5432/postgres` |
| `JWT_SECRET` | **Yes** | Minimum 32-character secret for signing access & refresh tokens | `min_32_characters_random_secret` |
| `CLIENT_URL` | **Yes** | Canonical origin for absolute links and metadata | `https://careersphereai.codenxte.com` |
| `ALLOWED_ORIGINS` | **Yes** | Comma-separated list of allowed browser origins | `http://localhost:3000,http://localhost:5173` |
| `GEMINI_API_KEY` | **Yes** | Google Gemini API key for text AI and live voice streaming | `AIzaSy...` |
| `NEXT_PUBLIC_LIVE_RELAY_URL` | Optional | Public WSS endpoint when using a standalone voice relay | `wss://voice.example.com/api/voice/live-ws` |
| `LIVE_RELAY_ALLOWED_ORIGINS`| Optional | Allowed WebSocket origins (must be HTTPS in production) | `https://careersphereai.codenxte.com` |
| `CRON_SECRET` | Optional | Bearer secret for automated cron job execution | `secure_cron_bearer_token` |
| `GMAIL_USER` | Optional | Gmail address for sending transactional emails via SMTP | `support@example.com` |
| `GMAIL_APP_PASSWORD` | Optional | 16-character Google App Password (requires 2FA enabled) | `abcd efgh ijkl mnop` |
| `RAZORPAY_KEY_ID` | Optional | Razorpay public Key ID for billing and checkout | `rzp_live_...` |
| `RAZORPAY_KEY_SECRET` | Optional | Razorpay Secret Key for backend order creation | `secret_...` |
| `RAZORPAY_WEBHOOK_SECRET`| Optional | Secret for validating Razorpay webhook signatures | `webhook_secret_...` |

---

## Quality Gates & Production Verification

All commits and deployment artifacts must satisfy CareerSphereAI's 5 quality gates:

```bash
# 1. Dataset Integrity & Schema Validation
npm run data:validate

# 2. Automated Data & Architecture Tests (9 of 9 suites)
npm run test:data

# 3. Static Type Checking (0 errors required)
npm run typecheck

# 4. ESLint Static Analysis (0 errors required)
npm run lint

# 5. Production Next.js Compilation & Route Verification (215/215 routes)
npm run build
```

---

## Production Deployment

### Option A: Full-Node / VPS / Docker (Unified Deployment)
In a single-instance or containerized deployment, run the unified server directly:

```bash
# Build the production bundle
npm run build

# Start the unified backend (App Router + Embedded Live Relay)
npm start
```
`server.mjs` binds to `PORT` (default `3000`) and serves both web traffic and WebSocket connections simultaneously.

### Option B: Serverless (Vercel) + Standalone VPS Relay
Serverless platforms (Vercel, AWS Lambda) cannot host long-lived WebSocket connections. Deploy in two parts:

1. **Next.js Web Application on Vercel**:
   - Set environment variables in Vercel: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `GEMINI_API_KEY`, `CLIENT_URL`.
   - Set `NEXT_PUBLIC_LIVE_RELAY_URL=wss://voice.yourdomain.com/api/voice/live-ws`.
2. **Standalone Voice Relay on a VPS (Node.js)**:
   - Deploy the repository to an Ubuntu/Debian VPS with Node.js 20+.
   - Run the dedicated relay service:
     ```bash
     npm ci
     npm run relay:start
     ```
   - Configure reverse proxy (Nginx or Caddy) with TLS termination and WebSocket upgrades pointing to port `3010`.

---

## Architecture & Documentation Index

For deep-dive architectural specifications, please refer to the documents in [`/docs`](./docs):

- **[`docs/README.md`](./docs/README.md)**: Architectural index and design principles.
- **[`docs/AI_SYSTEM_DESIGN.md`](./docs/AI_SYSTEM_DESIGN.md)**: Complete system design, API contract specifications, and component layout architecture.
- **[`docs/voice-gemini-live.md`](./docs/voice-gemini-live.md)**: Gemini Live audio engine, voice relay architecture, and model routing.
- **[`AGENTS.md`](./AGENTS.md)**: Engineering rules, Next.js conventions, security policies, and zero-mock constraints.

---

## License

Private & Confidential — Proprietary intellectual property of **CareerSphereAI**. All rights reserved.
