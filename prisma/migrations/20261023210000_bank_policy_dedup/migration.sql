-- Question-bank policy + canonical deduplication. Additive only — no column
-- is dropped or rewritten; no assessment history is touched.
--
-- 1. skill_questions.explanation — generated explanations are now persisted
--    with the question (aptitude_questions already stores one).
-- 2. Canonical active-row quarantine: the refill service deduplicates on the
--    semantic key (bank, topic, difficulty, question text). Historical rows
--    that violate that key are marked status='invalid' (quarantined, kept for
--    audit) instead of deleted, before the unique index that enforces the key.
-- 3. Partial unique indexes enforce the canonical dedup key on active rows so
--    two concurrent refills can never insert the same question twice.

ALTER TABLE "skill_questions" ADD COLUMN IF NOT EXISTS "explanation" TEXT;

-- Quarantine skill-question duplicates (later ids of each canonical group).
UPDATE "skill_questions" AS q
SET "status" = 'invalid'
WHERE q."status" = 'active'
  AND EXISTS (
    SELECT 1
    FROM "skill_questions" AS d
    WHERE d."status" = 'active'
      AND lower(d."skill_name") = lower(q."skill_name")
      AND coalesce(d."topic", '') = coalesce(q."topic", '')
      AND d."difficulty" = q."difficulty"
      AND lower(d."question") = lower(q."question")
      AND d."id" < q."id"
  );

-- Quarantine aptitude-question duplicates on (category, topic, difficulty, text).
UPDATE "aptitude_questions" AS q
SET "status" = 'invalid'
WHERE q."status" = 'active'
  AND EXISTS (
    SELECT 1
    FROM "aptitude_questions" AS d
    WHERE d."status" = 'active'
      AND coalesce(d."category", '') = coalesce(q."category", '')
      AND coalesce(d."topic", '') = coalesce(q."topic", '')
      AND d."difficulty" = q."difficulty"
      AND lower(d."question") = lower(q."question")
      AND d."id" < q."id"
  );

-- Enforce the dedup key on active rows (expression index: case-insensitive
-- question text, null-safe topic). Partial: inactive rows are exempt so the
-- index only guards rows the refill service counts.
CREATE UNIQUE INDEX IF NOT EXISTS "skill_questions_canonical_active_idx"
  ON "skill_questions" ("skill_name", coalesce("topic", ''), "difficulty", lower("question"))
  WHERE "status" = 'active';

CREATE UNIQUE INDEX IF NOT EXISTS "aptitude_questions_canonical_active_idx"
  ON "aptitude_questions" (coalesce("category", ''), coalesce("topic", ''), "difficulty", lower("question"))
  WHERE "status" = 'active';
