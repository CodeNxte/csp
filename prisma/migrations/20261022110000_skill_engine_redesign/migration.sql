-- Skill Engine Redesign: versioned roadmaps, gap analyses, learning roadmaps,
-- time-extension state, and roadmap item completion tracking.
-- All statements are idempotent (IF NOT EXISTS / IF NOT EXISTS columns).

-- ── Extend skill_test_sessions with timer enforcement and extension state ──
ALTER TABLE "skill_test_sessions" ADD COLUMN IF NOT EXISTS "deadline" TIMESTAMPTZ(6);
ALTER TABLE "skill_test_sessions" ADD COLUMN IF NOT EXISTS "extension_used" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "skill_test_sessions" ADD COLUMN IF NOT EXISTS "extension_seconds" INTEGER NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS "skill_test_sessions_deadline_idx" ON "skill_test_sessions"("deadline");
CREATE INDEX IF NOT EXISTS "skill_test_sessions_status_idx" ON "skill_test_sessions"("status");

-- ── Versioned initial skill roadmap (assessment roadmap) ──
CREATE TABLE IF NOT EXISTS "initial_skill_roadmaps" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "target_role" TEXT NOT NULL,
  "target_role_id" INTEGER,
  "role_version" INTEGER,
  "title" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "status" TEXT NOT NULL DEFAULT 'active',
  "generation_source" TEXT NOT NULL DEFAULT 'profile',
  "items" JSON NOT NULL DEFAULT '[]',
  "total_items" INTEGER NOT NULL DEFAULT 0,
  "completed_items" INTEGER NOT NULL DEFAULT 0,
  "generated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "initial_skill_roadmaps_user_id_idx" ON "initial_skill_roadmaps"("user_id");
CREATE INDEX IF NOT EXISTS "initial_skill_roadmaps_target_role_idx" ON "initial_skill_roadmaps"("target_role");
CREATE INDEX IF NOT EXISTS "initial_skill_roadmaps_status_idx" ON "initial_skill_roadmaps"("status");
CREATE INDEX IF NOT EXISTS "initial_skill_roadmaps_version_idx" ON "initial_skill_roadmaps"("version");

-- ── Ordered assessment items within an initial skill roadmap ──
CREATE TABLE IF NOT EXISTS "roadmap_items" (
  "id" SERIAL PRIMARY KEY,
  "initial_roadmap_id" INTEGER NOT NULL REFERENCES "initial_skill_roadmaps"("id") ON DELETE CASCADE,
  "item_order" INTEGER NOT NULL DEFAULT 0,
  "skill_id" INTEGER REFERENCES "skills"("id") ON DELETE SET NULL,
  "skill_name" TEXT NOT NULL,
  "topic_id" INTEGER,
  "topic_name" TEXT,
  "description" TEXT,
  "required_level" INTEGER NOT NULL DEFAULT 50,
  "current_score" INTEGER NOT NULL DEFAULT 0,
  "gap" INTEGER NOT NULL DEFAULT 0,
  "priority" TEXT NOT NULL DEFAULT 'medium',
  "recommended_difficulty" TEXT NOT NULL DEFAULT 'Medium',
  "estimated_hours" INTEGER NOT NULL DEFAULT 0,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "prerequisite_ids" INTEGER[] NOT NULL DEFAULT '{}',
  "assessment_session_id" INTEGER REFERENCES "skill_test_sessions"("id") ON DELETE SET NULL,
  "completed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "roadmap_items_initial_roadmap_id_idx" ON "roadmap_items"("initial_roadmap_id");
CREATE INDEX IF NOT EXISTS "roadmap_items_item_order_idx" ON "roadmap_items"("item_order");
CREATE INDEX IF NOT EXISTS "roadmap_items_status_idx" ON "roadmap_items"("status");
CREATE INDEX IF NOT EXISTS "roadmap_items_skill_name_idx" ON "roadmap_items"("skill_name");

-- ── Persisted AI skill-gap analysis (after final 50-question assessment) ──
CREATE TABLE IF NOT EXISTS "skill_gap_analyses" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "target_role" TEXT NOT NULL,
  "target_role_id" INTEGER,
  "version" INTEGER NOT NULL DEFAULT 1,
  "assessment_ref" INTEGER REFERENCES "skill_test_sessions"("id") ON DELETE SET NULL,
  "status" TEXT NOT NULL DEFAULT 'completed',
  "source" TEXT NOT NULL DEFAULT 'ai',
  "overall_readiness" INTEGER NOT NULL DEFAULT 0,
  "result" JSON NOT NULL DEFAULT '{}',
  "error_message" TEXT,
  "generated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "skill_gap_analyses_user_id_idx" ON "skill_gap_analyses"("user_id");
CREATE INDEX IF NOT EXISTS "skill_gap_analyses_target_role_idx" ON "skill_gap_analyses"("target_role");
CREATE INDEX IF NOT EXISTS "skill_gap_analyses_version_idx" ON "skill_gap_analyses"("version");
CREATE INDEX IF NOT EXISTS "skill_gap_analyses_status_idx" ON "skill_gap_analyses"("status");

-- ── Versioned personalized learning roadmap (separate from assessment roadmap) ──
CREATE TABLE IF NOT EXISTS "learning_roadmaps" (
  "id" SERIAL PRIMARY KEY,
  "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "target_role" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "status" TEXT NOT NULL DEFAULT 'active',
  "source" TEXT NOT NULL DEFAULT 'ai',
  "based_on_gap_analysis_id" INTEGER REFERENCES "skill_gap_analyses"("id") ON DELETE SET NULL,
  "title" TEXT NOT NULL,
  "items" JSON NOT NULL DEFAULT '[]',
  "total_items" INTEGER NOT NULL DEFAULT 0,
  "completed_items" INTEGER NOT NULL DEFAULT 0,
  "generated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "learning_roadmaps_user_id_idx" ON "learning_roadmaps"("user_id");
CREATE INDEX IF NOT EXISTS "learning_roadmaps_target_role_idx" ON "learning_roadmaps"("target_role");
CREATE INDEX IF NOT EXISTS "learning_roadmaps_status_idx" ON "learning_roadmaps"("status");
CREATE INDEX IF NOT EXISTS "learning_roadmaps_version_idx" ON "learning_roadmaps"("version");

-- ── Ordered learning items within a personalized learning roadmap ──
CREATE TABLE IF NOT EXISTS "learning_roadmap_items" (
  "id" SERIAL PRIMARY KEY,
  "learning_roadmap_id" INTEGER NOT NULL REFERENCES "learning_roadmaps"("id") ON DELETE CASCADE,
  "item_order" INTEGER NOT NULL DEFAULT 0,
  "topic" TEXT NOT NULL,
  "skill" TEXT,
  "target_role" TEXT,
  "priority" TEXT NOT NULL DEFAULT 'medium',
  "prerequisite" TEXT,
  "learning_objective" TEXT,
  "suggested_content" TEXT,
  "practice_exercise" TEXT,
  "expected_outcome" TEXT,
  "completion_criteria" TEXT,
  "recommended_sequence" INTEGER NOT NULL DEFAULT 1,
  "related_assessment_id" INTEGER REFERENCES "skill_test_sessions"("id") ON DELETE SET NULL,
  "reason" TEXT,
  "status" TEXT NOT NULL DEFAULT 'pending',
  "completed_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "learning_roadmap_items_learning_roadmap_id_idx" ON "learning_roadmap_items"("learning_roadmap_id");
CREATE INDEX IF NOT EXISTS "learning_roadmap_items_item_order_idx" ON "learning_roadmap_items"("item_order");
CREATE INDEX IF NOT EXISTS "learning_roadmap_items_status_idx" ON "learning_roadmap_items"("status");
