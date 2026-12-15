# CareerSphereAI — Agent Entry Point

**Read [`PROJECT_MEMORY.md`](./PROJECT_MEMORY.md) before doing anything else.**

`PROJECT_MEMORY.md` is the canonical long-term ("Elephant") architecture memory. It
documents the stack, folder structure, routing, auth/session model, Prisma schema, the
Profile/Settings data flow, and the strict guardrails.

## Goldfish Protocol (mandatory)

1. Read `PROJECT_MEMORY.md` first for context.
2. State the scope, then touch **only** the files required for the current task.
3. Never modify, delete, or refactor unrelated features unless explicitly instructed.
4. Verify with `npm run typecheck` and `npm run lint`.
5. Update `PROJECT_MEMORY.md` (Task Log + affected sections) and end the session cleanly.

Framework-specific rules live in `AGENTS.md`. Domain constraints live in
`.antigraviterules`. If they conflict with `PROJECT_MEMORY.md` on project behavior,
`PROJECT_MEMORY.md` is authoritative.

Do not write application code until you have read `PROJECT_MEMORY.md`.
