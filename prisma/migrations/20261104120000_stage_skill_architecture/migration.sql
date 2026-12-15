-- Skill Test Roadmap Stage architecture (Stage 1 -> Stage N)
-- Additive only: no existing column is dropped or rewritten; all backfills
-- derive values from data already stored in the row.

-- ── 1. Stage container columns (initial_skill_roadmaps) ──────────────────
ALTER TABLE "initial_skill_roadmaps" ADD COLUMN "stage_code" TEXT;
ALTER TABLE "initial_skill_roadmaps" ADD COLUMN "stage_number" INTEGER NOT NULL DEFAULT 1;
ALTER TABLE "initial_skill_roadmaps" ADD COLUMN "stage_type" TEXT NOT NULL DEFAULT 'BASELINE_PROFILE';
ALTER TABLE "initial_skill_roadmaps" ADD COLUMN "selected_skills" TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE "initial_skill_roadmaps" ADD COLUMN "stage_status" TEXT NOT NULL DEFAULT 'IN_PROGRESS';
ALTER TABLE "initial_skill_roadmaps" ADD COLUMN "is_final_exam_unlocked" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "initial_skill_roadmaps" ADD COLUMN "is_final_exam_completed" BOOLEAN NOT NULL DEFAULT false;

-- Backfill stage codes + stage numbers: STG-01, STG-02, ... ordered per user
-- by (version, id). Only stage-like rows receive a code; internal artifacts
-- ("mastery" adaptive focus, "target-role" phase-2 curriculum) stay NULL.
WITH ordered AS (
  SELECT
    id,
    'STG-' || LPAD((ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY version ASC, id ASC))::text, 2, '0') AS stage_code,
    ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY version ASC, id ASC) AS stage_number
  FROM "initial_skill_roadmaps"
  WHERE generation_source NOT IN ('mastery', 'target-role')
)
UPDATE "initial_skill_roadmaps" r
SET "stage_code" = o.stage_code,
    "stage_number" = o.stage_number,
    "stage_type" = CASE WHEN r.generation_source = 'custom-track' THEN 'CUSTOM_AI_ORDERED' ELSE 'BASELINE_PROFILE' END
FROM ordered o
WHERE r.id = o.id;

-- selectedSkills: string-array `items` copy over directly; object arrays
-- (createInitialRoadmap's ordered skill objects) extract `skillName`.
UPDATE "initial_skill_roadmaps"
SET "selected_skills" = ARRAY(
  SELECT jsonb_array_elements_text("items"::jsonb)
  WHERE jsonb_typeof("items"::jsonb) = 'array'
)
WHERE jsonb_typeof("items"::jsonb) = 'array'
  AND NOT EXISTS (
    SELECT 1 FROM jsonb_array_elements("items"::jsonb) e WHERE jsonb_typeof(e) = 'object'
  );

UPDATE "initial_skill_roadmaps"
SET "selected_skills" = ARRAY(
  SELECT e->>'skillName'
  FROM jsonb_array_elements("items"::jsonb) e
  WHERE jsonb_typeof(e) = 'object' AND e->>'skillName' IS NOT NULL
)
WHERE jsonb_typeof("items"::jsonb) = 'array'
  AND EXISTS (
    SELECT 1 FROM jsonb_array_elements("items"::jsonb) e WHERE jsonb_typeof(e) = 'object'
  );

CREATE UNIQUE INDEX "initial_skill_roadmaps_user_id_stage_code_key"
  ON "initial_skill_roadmaps"("user_id", "stage_code");
CREATE INDEX "initial_skill_roadmaps_user_id_stage_status_idx"
  ON "initial_skill_roadmaps"("user_id", "stage_status");

-- ── 2. Skill test item columns (roadmap_items) ───────────────────────────
ALTER TABLE "roadmap_items" ADD COLUMN "category" TEXT NOT NULL DEFAULT 'coreTopics';
ALTER TABLE "roadmap_items" ADD COLUMN "total_marks" INTEGER NOT NULL DEFAULT 30;

-- Legacy rows stored the category in `description`; promote it where valid.
UPDATE "roadmap_items"
SET "category" = "description"
WHERE "description" IN ('mustHave', 'goodToHave', 'coreTopics');

-- ── 3. Session stage link + structured report (skill_test_sessions) ──────
ALTER TABLE "skill_test_sessions" ADD COLUMN "roadmap_id" INTEGER;
ALTER TABLE "skill_test_sessions" ADD COLUMN "report_data" JSONB;

-- Backfill the stage link from the legacy answers.roadmapId JSON pointer.
UPDATE "skill_test_sessions"
SET "roadmap_id" = ("answers"->>'roadmapId')::integer
WHERE "answers" IS NOT NULL
  AND jsonb_typeof("answers") = 'object'
  AND "answers" ? 'roadmapId'
  AND ("answers"->>'roadmapId') ~ '^[0-9]+$';

-- Drop dangling references before adding the foreign key.
UPDATE "skill_test_sessions" s
SET "roadmap_id" = NULL
WHERE s."roadmap_id" IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM "initial_skill_roadmaps" r WHERE r.id = s."roadmap_id");

CREATE INDEX "skill_test_sessions_roadmap_id_idx" ON "skill_test_sessions"("roadmap_id");
ALTER TABLE "skill_test_sessions"
  ADD CONSTRAINT "skill_test_sessions_roadmap_id_fkey"
  FOREIGN KEY ("roadmap_id") REFERENCES "initial_skill_roadmaps"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
