-- Performance indexes for hot read/write paths (all additive, non-destructive).
-- Verified against the live schema with `prisma migrate diff
-- --from-schema-datasource ... --to-schema-datamodel`: this migration's SQL is
-- exactly this script — no other drift-correcting statements.

-- Leaderboard filter (banned/suspended) + XP ordering.
-- CreateIndex
CREATE INDEX "users_banned_suspended_xp_idx" ON "users"("banned", "suspended", "xp");

-- Skill-test draws: active questions of one skill at one difficulty tier.
-- CreateIndex
CREATE INDEX "skill_questions_skill_name_status_difficulty_idx" ON "skill_questions"("skill_name", "status", "difficulty");

-- Submission claim + stale-session expiry + evidence collection.
-- CreateIndex
CREATE INDEX "skill_test_sessions_user_id_status_idx" ON "skill_test_sessions"("user_id", "status");

-- Interview bank listing filters and session-question isolation.
-- CreateIndex
CREATE INDEX "interview_questions_kind_status_idx" ON "interview_questions"("kind", "status");

-- CreateIndex
CREATE INDEX "interview_questions_category_idx" ON "interview_questions"("category");

-- Notification list poll: unread page per user, newest first.
-- CreateIndex
CREATE INDEX "notifications_user_id_read_created_at_idx" ON "notifications"("user_id", "read", "created_at");

-- Voice history: per-user timeline, newest first.
-- CreateIndex
CREATE INDEX "voice_sessions_user_id_created_at_idx" ON "voice_sessions"("user_id", "created_at");

-- Consistency scans by activity window (created_at >= since).
-- CreateIndex
CREATE INDEX "xp_events_created_at_idx" ON "xp_events"("created_at");

-- Consistency scans cover per-user windows: {userId} + created_at range.
-- CreateIndex
CREATE INDEX "user_activities_user_id_created_at_idx" ON "user_activities"("user_id", "created_at");

-- Evidence + grading queries always read {userId, type, status}.
-- CreateIndex
CREATE INDEX "assessment_attempts_user_id_type_status_idx" ON "assessment_attempts"("user_id", "type", "status");

-- "Today's challenge" reads by calendar date.
-- CreateIndex
CREATE INDEX "daily_challenges_challenge_date_idx" ON "daily_challenges"("challenge_date");

-- Gate-item selection reads {roadmap, status} ordered by itemOrder.
-- CreateIndex
CREATE INDEX "roadmap_items_initial_roadmap_id_status_item_order_idx" ON "roadmap_items"("initial_roadmap_id", "status", "item_order");
