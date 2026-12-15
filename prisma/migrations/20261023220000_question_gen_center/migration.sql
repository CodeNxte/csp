-- Question Generation Center models and tracking tables.
-- Additive only - safe for existing data.

-- 1. Skill Catalog columns for generation priority and target
ALTER TABLE "skill_catalog" ADD COLUMN IF NOT EXISTS "question_target" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "skill_catalog" ADD COLUMN IF NOT EXISTS "generation_priority" INTEGER NOT NULL DEFAULT 50;
CREATE INDEX IF NOT EXISTS "skill_catalog_generation_priority_idx" ON "skill_catalog"("generation_priority");

-- 2. Question Generation Jobs table
CREATE TABLE IF NOT EXISTS "question_gen_jobs" (
    "id" SERIAL NOT NULL,
    "skill_catalog_id" INTEGER NOT NULL,
    "skill_name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "target_count" INTEGER NOT NULL DEFAULT 0,
    "priority" INTEGER NOT NULL DEFAULT 50,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "last_run_at" TIMESTAMPTZ(6),
    "last_run_by" TEXT,
    "last_model" TEXT,
    "last_inserted" INTEGER NOT NULL DEFAULT 0,
    "last_error" TEXT,
    "total_inserted" INTEGER NOT NULL DEFAULT 0,
    "scheduler_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "question_gen_jobs_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "question_gen_jobs_skill_catalog_id_fkey" FOREIGN KEY ("skill_catalog_id") REFERENCES "skill_catalog"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX IF NOT EXISTS "question_gen_jobs_skill_catalog_id_key" ON "question_gen_jobs"("skill_catalog_id");
CREATE INDEX IF NOT EXISTS "question_gen_jobs_status_idx" ON "question_gen_jobs"("status");
CREATE INDEX IF NOT EXISTS "question_gen_jobs_priority_idx" ON "question_gen_jobs"("priority");
CREATE INDEX IF NOT EXISTS "question_gen_jobs_scheduler_enabled_idx" ON "question_gen_jobs"("scheduler_enabled");
CREATE INDEX IF NOT EXISTS "question_gen_jobs_skill_name_idx" ON "question_gen_jobs"("skill_name");

-- 3. Scheduler Runs table
CREATE TABLE IF NOT EXISTS "scheduler_runs" (
    "id" SERIAL NOT NULL,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finished_at" TIMESTAMPTZ(6),
    "status" TEXT NOT NULL DEFAULT 'running',
    "skills_processed" INTEGER NOT NULL DEFAULT 0,
    "questions_added" INTEGER NOT NULL DEFAULT 0,
    "jobs_attempted" INTEGER NOT NULL DEFAULT 0,
    "jobs_failed" INTEGER NOT NULL DEFAULT 0,
    "triggered_by" TEXT NOT NULL DEFAULT 'scheduler',
    "error_summary" TEXT,
    "meta" JSONB,

    CONSTRAINT "scheduler_runs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "scheduler_runs_started_at_idx" ON "scheduler_runs"("started_at");
CREATE INDEX IF NOT EXISTS "scheduler_runs_status_idx" ON "scheduler_runs"("status");
