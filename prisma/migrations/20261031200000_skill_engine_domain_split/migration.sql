-- Skill Engine domain split (Main Target Role Roadmap vs Skill Test Area):
-- 1) SkillTestSession.mode separates official Skill Test Area scoring paths
--    from main-roadmap practice tests. Legacy rows are official (default).
ALTER TABLE "skill_test_sessions" ADD COLUMN "mode" TEXT NOT NULL DEFAULT 'official';

-- 2) Practice-benchmark progress for the permanent Target Role Roadmap
--    topics (50% benchmark; per user/role/topic; additive state only).
CREATE TABLE "target_role_topic_progress" (
    "id" SERIAL NOT NULL,
    "user_id" INTEGER NOT NULL,
    "target_role" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "best_score" INTEGER NOT NULL DEFAULT 0,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "passed" BOOLEAN NOT NULL DEFAULT false,
    "passed_at" TIMESTAMPTZ(6),
    "last_score" INTEGER,
    "last_attempt_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "target_role_topic_progress_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "target_role_topic_progress" ADD CONSTRAINT "target_role_topic_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "target_role_topic_progress_user_id_target_role_topic_key" ON "target_role_topic_progress"("user_id", "target_role", "topic");
CREATE INDEX "target_role_topic_progress_user_id_target_role_idx" ON "target_role_topic_progress"("user_id", "target_role");
