-- Add provenance + metadata columns for AI-generated question tracking
-- Both tables use ADD COLUMN IF NOT EXISTS for safe idempotency

ALTER TABLE "skill_questions" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE "skill_questions" ADD COLUMN IF NOT EXISTS "generation_prompt" TEXT;
ALTER TABLE "skill_questions" ADD COLUMN IF NOT EXISTS "generation_model" TEXT;
CREATE INDEX IF NOT EXISTS "skill_questions_source_idx" ON "skill_questions"("source");

ALTER TABLE "aptitude_questions" ADD COLUMN IF NOT EXISTS "source" TEXT NOT NULL DEFAULT 'manual';
ALTER TABLE "aptitude_questions" ADD COLUMN IF NOT EXISTS "generation_prompt" TEXT;
ALTER TABLE "aptitude_questions" ADD COLUMN IF NOT EXISTS "generation_model" TEXT;
ALTER TABLE "aptitude_questions" ADD COLUMN IF NOT EXISTS "subtopic" TEXT;
CREATE INDEX IF NOT EXISTS "aptitude_questions_source_idx" ON "aptitude_questions"("source");
