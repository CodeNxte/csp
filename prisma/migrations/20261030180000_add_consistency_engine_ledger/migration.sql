-- AddConsistencyEngineLedger
-- Deterministic consistency engine state + stats history ledger.
--
-- Engine rules (src/lib/consistency.ts):
--   baseline 100%, -5 per missed calendar day, +1 per completed 7-day streak.
-- The engine is the single writer of `consistency_score` from this migration
-- on, so existing rows are reset to the 100% baseline (they were computed by
-- ad-hoc formulas that no longer exist: streak*12+20, aptitude accuracy).

-- Baseline: default 100 for all new rows, and reset existing rows to the base
-- value the new engine starts from.
ALTER TABLE "user_performances" ALTER COLUMN "consistency_score" SET DEFAULT 100;
UPDATE "user_performances" SET "consistency_score" = 100;

ALTER TABLE "user_performances" ADD COLUMN "consecutive_active_days" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "user_performances" ADD COLUMN "highest_consistency_rate" INTEGER NOT NULL DEFAULT 100;

-- Append-only stats history: old/new consistency + old/new XP per update.
CREATE TABLE "user_stats_history" (
    "id" SERIAL PRIMARY KEY,
    "user_id" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "old_consistency" INTEGER NOT NULL,
    "new_consistency" INTEGER NOT NULL,
    "old_xp" BIGINT NOT NULL,
    "new_xp" BIGINT NOT NULL,
    "highest_consistency_rate" INTEGER NOT NULL,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Composite (user, recency) index for leaderboard snapshots and audit scans.
CREATE INDEX "user_stats_history_user_id_updated_at_idx"
  ON "user_stats_history"("user_id", "updated_at" DESC);
