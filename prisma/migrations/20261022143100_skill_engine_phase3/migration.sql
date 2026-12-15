-- Skill Engine phase 3 — provenance, adaptive regeneration, and mastery tracking.
-- Additive only: new nullable/defaulted columns on existing tables. No data is
-- rewritten and no historical results are touched.

-- Roadmap regeneration provenance (10) and idempotency (10):
--   source_analysis_id  → SkillGapAnalysis version the roadmap was derived from
--   evidence_hash       → hash of the evidence used; identical evidence must not
--                         regenerate a duplicate version
--   generation_status   → ready | generating | failed (adaptive regeneration status)
ALTER TABLE "initial_skill_roadmaps" ADD COLUMN IF NOT EXISTS "source_analysis_id" INTEGER;
ALTER TABLE "initial_skill_roadmaps" ADD COLUMN IF NOT EXISTS "evidence_hash" TEXT;
ALTER TABLE "initial_skill_roadmaps" ADD COLUMN IF NOT EXISTS "generation_status" TEXT NOT NULL DEFAULT 'ready';

-- Gap analysis classification (5/7):
--   type           → 'per_test' (individual skill test) | 'comprehensive' (final assessment)
--   mastery_status → 'not_reached' | 'achieved' | 'blocked' (null = legacy rows)
ALTER TABLE "skill_gap_analyses" ADD COLUMN IF NOT EXISTS "type" TEXT NOT NULL DEFAULT 'per_test';
ALTER TABLE "skill_gap_analyses" ADD COLUMN IF NOT EXISTS "mastery_status" TEXT;

-- Cross-user data isolation: the analytics-heavy gap-analysis reads are indexed
-- per user, matching the other per-user tables.
CREATE INDEX IF NOT EXISTS "skill_gap_analyses_user_type_idx" ON "skill_gap_analyses" ("user_id", "type");
CREATE INDEX IF NOT EXISTS "initial_skill_roadmaps_user_status_idx" ON "initial_skill_roadmaps" ("user_id", "status");
