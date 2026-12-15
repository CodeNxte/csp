-- Unique stage/attempt identity for the Skill Engine stage architecture.
-- Adds durable per-attempt identifiers and DB-level duplicate prevention:
--   * skill_test_sessions.attempt_no  - per (user, skill, stage) attempt counter
--   * skill_test_sessions.test_code   - immutable human-readable test ID
--   * UNIQUE (user_id, skill, roadmap_id, attempt_no) - a stage-linked test
--     entry can never be created twice; retests increment attempt_no instead.
--   * UNIQUE (user_id, target_role, version) on initial_skill_roadmaps -
--     duplicate roadmap generation for the same user+role is rejected by the DB.

-- 1. New columns ------------------------------------------------------------
ALTER TABLE "skill_test_sessions" ADD COLUMN "attempt_no" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "skill_test_sessions" ADD COLUMN "test_code" TEXT;

-- 2. Backfill durable identities for existing rows --------------------------
-- Every session receives a stable, unique test code derived from its id.
UPDATE "skill_test_sessions"
SET "test_code" = 'TST-' || LPAD("id"::TEXT, 6, '0')
WHERE "test_code" IS NULL;

-- Stage-linked sessions already have no (user, skill, stage) duplicate groups
-- (verified before migration); existing rows start at attempt 1.
UPDATE "skill_test_sessions" SET "attempt_no" = sub.rn
FROM (
  SELECT "id",
         ROW_NUMBER() OVER (
           PARTITION BY "user_id", "skill", "roadmap_id"
           ORDER BY "started_at" ASC, "id" ASC
         ) AS rn
  FROM "skill_test_sessions"
  WHERE "roadmap_id" IS NOT NULL
) sub
WHERE "skill_test_sessions"."id" = sub."id";

-- 3. Unique identities -------------------------------------------------------
CREATE UNIQUE INDEX "skill_test_sessions_test_code_key" ON "skill_test_sessions"("test_code");
CREATE UNIQUE INDEX "skill_test_sessions_user_id_skill_roadmap_id_attempt_no_key" ON "skill_test_sessions"("user_id", "skill", "roadmap_id", "attempt_no");
CREATE UNIQUE INDEX "initial_skill_roadmaps_user_id_target_role_version_key" ON "initial_skill_roadmaps"("user_id", "target_role", "version");
