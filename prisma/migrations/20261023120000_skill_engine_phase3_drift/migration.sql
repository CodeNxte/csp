-- Skill Engine phase 3: schema drift repair. Additive only — no column is
-- dropped or rewritten, no existing row data is touched.
--
-- 1. roadmap_items."assessed" is declared in schema.prisma but was never
--    added by any earlier migration, so the live database lacks it. The
--    Skill Engine writes it on every test submission (and on reconcile
--    repair) and the workspace UI counts it.
-- 2. Two query-path indexes the roadmap/session reads use are missing.

ALTER TABLE "roadmap_items" ADD COLUMN IF NOT EXISTS "assessed" BOOLEAN NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS "skill_test_sessions_deadline_idx" ON "skill_test_sessions"("deadline");
CREATE INDEX IF NOT EXISTS "initial_skill_roadmaps_user_status_idx" ON "initial_skill_roadmaps"("user_id", "status");
