import "server-only";

import { prisma } from "@/server/db";

/**
 * CareerSphereAI - Email Event Triggers.
 *
 * Thin, non-blocking bridges between domain events and the notification
 * mailer (`src/services/notification-mailer.ts`). Every trigger:
 *   - is fired fire-and-forget (`void trigger(...)`) right AFTER the primary
 *     write commits, so a mail hiccup can never block or roll back user flows;
 *   - swallows and logs its own errors (best-effort, same posture as the
 *     in-app notification writes in `src/lib/achievements.ts`);
 *   - carries its own anti-spam guard so repeat events never repeat emails.
 *
 * Guards use `Notification` rows as durable bookkeeping state (type-prefixed,
 * `read: true` so they never surface as unread toasts):
 *   - `LEADERBOARD_RANK_1`      : exists  = user currently holds #1.
 *   - `CAREER_SCORE_90_MILESTONE`: title  = "Career Score Milestone: <score>".
 */

/** Achievement unlock → one congratulation email per newly unlocked badge. */
export async function triggerAchievementUnlockEmails(userId: number, badgeIds: string[]): Promise<void> {
  if (!Array.isArray(badgeIds) || badgeIds.length === 0) return;
  try {
    const { sendAchievementUnlockedEmail } = await import("@/services/notification-mailer");
    // Sequential (not Promise.all) to keep SMTP pressure flat when a
    // backfill evaluation unlocks several badges at once.
    for (const badgeId of badgeIds) {
      await sendAchievementUnlockedEmail(userId, badgeId);
    }
  } catch (e) {
    console.error("[notification-triggers] achievement emails failed:", e);
  }
}

/**
 * XP change → Leaderboard #1 email, sent only when the user NEWLY claims #1.
 *
 * Ranking matches the authoritative leaderboard ordering exactly
 * (XP desc → streak desc → earliest account first, banned/suspended excluded),
 * so "rank #1" here is identical to what GET /api/gamify/leaderboard renders.
 *
 * Guard semantics:
 *   - becomes #1  and no flag row  → send email + create flag row.
 *   - already #1 and flag row      → silent (no duplicate spam on point changes).
 *   - drops off #1 and flag row    → delete flag row (re-claiming re-sends).
 *   - xp === 0                     → never eligible (empty-cohort noise guard).
 */
export async function triggerLeaderboardRank1Email(userId: number): Promise<void> {
  try {
    const self = await prisma.user.findUnique({
      where: { id: userId },
      select: { xp: true, streak: true, created_at: true },
    });
    if (!self) return;

    const xp = Number(self.xp ?? 0);
    const isRank1 =
      xp > 0 &&
      !(await prisma.user.count({
        where: {
          banned: false,
          suspended: false,
          OR: [
            { xp: { gt: self.xp } },
            { xp: self.xp, streak: { gt: self.streak } },
            { xp: self.xp, streak: self.streak, created_at: { lt: self.created_at } },
          ],
        },
      }));

    const flag = await prisma.notification.findFirst({
      where: { userId, type: "LEADERBOARD_RANK_1" },
      select: { id: true },
    });

    if (!isRank1) {
      // Lost the top spot - reset the guard so a future re-claim notifies again.
      if (flag) {
        await prisma.notification.delete({ where: { id: flag.id } }).catch(() => null);
      }
      return;
    }

    if (flag) return; // already #1 and already notified - stay silent

    const { sendLeaderboardRank1Email } = await import("@/services/notification-mailer");
    const sent = await sendLeaderboardRank1Email(userId, xp);
    if (sent) {
      await prisma.notification
        .create({
          data: {
            userId,
            type: "LEADERBOARD_RANK_1",
            title: "Leaderboard #1 notification sent",
            message: `Rank #1 email delivered at ${new Date().toISOString()} (XP: ${xp}).`,
            read: true, // guard bookkeeping only - never surfaced as an unread toast
          },
        })
        .catch(() => null);
    }
  } catch (e) {
    console.error("[notification-triggers] leaderboard #1 check failed:", e);
  }
}

/**
 * Career Score recalculation → 90+ milestone email.
 *
 * Guard semantics (per the milestone spec):
 *   - first crossing above 90            → send.
 *   - still above 90, no new high        → silent.
 *   - new all-time high above 90         → send again (strictly greater only).
 * The last emailed high is stored in the guard row's title and parsed back.
 */
export async function triggerCareerScoreMilestoneEmail(userId: number, score: number): Promise<void> {
  try {
    if (!Number.isFinite(score) || score <= 90) return;

    const guard = await prisma.notification.findFirst({
      where: { userId, type: "CAREER_SCORE_90_MILESTONE" },
      orderBy: { id: "desc" },
      select: { id: true, title: true },
    });

    const previousMilestone = guard
      ? Number((guard.title?.match(/Career Score Milestone:\s*(\d+)/) ?? [])[1] ?? NaN)
      : NaN;

    // Send only on the first crossing or a strictly higher milestone.
    if (guard && Number.isFinite(previousMilestone) && score <= previousMilestone) return;

    const { getOrInitializePerformance } = await import("@/lib/career-score");
    const { sendCareerScoreMilestoneEmail } = await import("@/services/notification-mailer");
    const perf = await getOrInitializePerformance(userId);

    await sendCareerScoreMilestoneEmail(
      userId,
      score,
      {
        skillScore: perf.skillScore ?? 0,
        resumeScore: perf.resumeScore ?? 0,
        communicationScore: perf.voiceScore ?? perf.grammarScore ?? 0,
        aptitudeScore: perf.aptitudeScore ?? 0,
      },
      Number.isFinite(previousMilestone) ? previousMilestone : null,
    );
  } catch (e) {
    console.error("[notification-triggers] career score milestone check failed:", e);
  }
}
