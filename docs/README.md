# CareerSphereAI - Architecture & System Blueprint Index

Welcome to the centralized architecture repository for **CareerSphereAI** (`careersphereai.codenxte.com`). All technical blueprints, system design diagrams, engineering standards, and audit logs are documented here.

---

## Architecture Blueprints & Documents

| Document | Description | Scope |
| :--- | :--- | :--- |
| **[`AI_SYSTEM_DESIGN.md`](./AI_SYSTEM_DESIGN.md)** | **Core System Design & Production Architecture**: Next.js 16 App Router architecture, Puter.js 3-provider AI whitelist + Gemini API fallbacks, Prisma transaction pooling (`@prisma/adapter-pg`), multi-stage skill engine, voice practice, face-to-face AI interview, and access controls. | Technical Architecture |
| **[`AI-SYSTEM-DESIGN-MASTER-MERN-SaaS.md`](./AI-SYSTEM-DESIGN-MASTER-MERN-SaaS.md)** | **Full Application Specifications**: Complete domain models, route maps, business logic rules, database schemas, and data pipelines. | Specification & Blueprint |
| **[`AGENTS.md`](./AGENTS.md)** | **Engineering Rules & Quality Gates**: Code standards, strict data isolation (`userId` checks), zero-mock rule, build verification commands (`typecheck`, `lint`, `validate`). | Engineering Guidelines |
| **[`CLAUDE.md`](./CLAUDE.md)** | **Workspace Directives & Design Constraints**: Luxury Editorial UI Theme (`#2563EB`, `#FFFFFF`, `#8B5CF6`, `#F8FAFC`), ad monetization restrictions, domain guardrails. | Workspace Directives |
| **[`15-refactoring-log.md`](./15-refactoring-log.md)** | **Audit & Refactoring History**: Append-only log recording codebase cleanups, component modularization, schema migrations, and pre-deployment verification. | Audit Trail |

---

## Architectural Principles

1. **Strict Data Isolation**: Every user-owned database query enforces `userId: session.id` in `where` clauses to prevent IDOR vulnerabilities.
2. **Resilient Connection Pooling**: Utilizes `@prisma/adapter-pg` with connection pooling to guarantee zero socket drops and prevent TLS handshake issues across serverless and edge runtimes.
3. **Editorial Luxury Design System**: Strict color tokens with primary `#2563EB`, surface `#FFFFFF`, secondary `#8B5CF6`, and canvas `#F8FAFC`, responsive with `100dvh` viewport handling.
4. **Non-Intrusive Monetization**: Zero advertising inside active tests, aptitude assessments, or live AI interview sessions; ads are restricted to analytics, dashboard, and history views.
5. **Multi-Stage Skill Engine**: Strict sequential assessment progression (`Stage 1: Core Fundamentals` -> `Stage 2: Advanced Applied` -> `Stage 3: 50-Mark Final Exam`) with automated gap analysis and role-targeted tracks.
