import { prisma } from "@/server/db";
import { BADGES } from "@/lib/game";
import { unlockBadges, badgeXpKey } from "@/lib/badges";
import { awardKeyedXp } from "@/lib/awards";
import { triggerAchievementUnlockEmails } from "@/lib/notification-triggers";

/**
 * CareerSphereAI - Achievements engine.
 *
 * Single source of truth for "which badge-catalog items has the user earned".
 * Every unlock condition lives here; the manual check endpoint
 * (POST /api/gamify/achievements/check) and the automatic post-award hook in
 * src/lib/awards.ts both evaluate through this module, so completing any task
 * (aptitude test/practice, skill test, interview, daily challenge, resume…)
 * unlocks badges immediately - the client never has to poll.
 *
 * Badge ids are the stable foreign keys `badge_unlocks` rows point at and must
 * match the ids in BADGES (src/lib/game.ts). The `Achievement` table (the
 * admin-managed catalog) is seeded from that same list.
 */

export interface AchievementCheckResult {
  /** Badge ids newly unlocked by this run (empty when nothing was due). */
  unlocked: string[];
  /** Total distinct badges the user now holds. */
  totalBadgeCount: number;
}

/** One `assessmentAttempt` row as the conditions consume it. */
interface AttemptRow {
  type: string;
  score: number;
  questions: number;
}

/**
 * Evaluate the full catalog against live user data and unlock everything due.
 * Idempotent: already-held badges are skipped, and each fresh unlock awards
 * its catalog XP reward exactly once (ledger-guarded) plus one Achievement
 * notification (toasted by the Topbar feed).
 */
export async function checkAndUnlockAchievements(userId: number): Promise<AchievementCheckResult> {
  const [user, attempts, resumes, activities, existing, achievedMastery] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, streak: true } }),
    prisma.assessmentAttempt.findMany({
      where: { userId },
      select: { type: true, score: true, questions: true },
    }),
    prisma.resume.findMany({ where: { userId }, select: { atsScore: true } }),
    prisma.userActivity.findMany({
      where: { userId, created_at: { gte: new Date(Date.now() - 86400000) } },
      select: { type: true },
    }),
    prisma.badgeUnlock.findMany({ where: { userId }, select: { badgeId: true } }),
    // The mastery loop's persisted fact: the comprehensive gap-analysis stores
    // `masteryStatus: "achieved"` when the 50-question final cleared the 80%
    // threshold with qualifying essential evidence. Deriving the badge from
    // this record keeps the unlock evaluation-order-independent (works even
    // when the evaluator runs before the score was persisted).
    prisma.skillGapAnalysis
      .findFirst({
        where: { userId, type: "comprehensive", masteryStatus: "achieved" },
        select: { id: true },
      })
      .then((row) => row !== null)
      .catch(() => false),
  ]);
  if (!user) return { unlocked: [], totalBadgeCount: 0 };

  const alreadyUnlocked = new Set(existing.map((b) => b.badgeId));
  const candidates: string[] = [];
  const checkAndUnlock = (id: string, condition: boolean): void => {
    if (condition && !alreadyUnlocked.has(id)) candidates.push(id);
  };

  const aptitudeAttempts = attempts.filter((a) => a.type === "aptitude");
  const skillAttempts = attempts.filter((a) => a.type === "skill");
  const interviewAttempts = attempts.filter((a) => a.type === "interview");
  // The "Answer N aptitude questions" badges count aptitude attempts only -
  // the previous evaluator summed questions across every attempt type,
  // inflating the totals with interview sessions.
  const aptitudeQuestions = aptitudeAttempts.reduce((s: number, a: AttemptRow) => s + (a.questions || 0), 0);
  const perfectTests = attempts.filter((a) => a.score === 100);
  const maxAts = resumes.length > 0 ? Math.max(...resumes.map((r) => r.atsScore || 0)) : 0;
  const bestAptitudeScore = aptitudeAttempts.reduce(
    (m: number, a: AttemptRow) => Math.max(m, a.score || 0),
    0,
  );

  checkAndUnlock("first_quiz", attempts.length >= 1);
  checkAndUnlock("first_aptitude", aptitudeAttempts.length >= 1);
  checkAndUnlock("first_skill_test", skillAttempts.length >= 1);
  checkAndUnlock("first_interview", interviewAttempts.length >= 1);
  checkAndUnlock("first_resume", resumes.length >= 1);
  checkAndUnlock("perfect_score", perfectTests.length >= 1);
  checkAndUnlock("streak_3", (user.streak ?? 0) >= 3);
  checkAndUnlock("streak_7", (user.streak ?? 0) >= 7);
  checkAndUnlock("streak_30", (user.streak ?? 0) >= 30);
  checkAndUnlock("aptitude_10", aptitudeQuestions >= 10);
  checkAndUnlock("aptitude_100", aptitudeQuestions >= 100);
  // Catalog badge that had no evaluation in the old check route
  // ("Scored 90%+ on an aptitude test") - previously unobtainable.
  checkAndUnlock("aptitude_ace", bestAptitudeScore >= 90);
  checkAndUnlock("resume_score_90", maxAts >= 90);
  checkAndUnlock("fast_learner", activities.length >= 3);
  // 80%-Mastery-Loop completion (final assessment cleared with all essentials).
  checkAndUnlock("skill_mastery", achievedMastery);

  if (candidates.length === 0) {
    const totalBadgeCount = await prisma.badgeUnlock.count({ where: { userId } });
    return { unlocked: [], totalBadgeCount };
  }

  const unlocked = await unlockBadges(prisma, userId, candidates);
  if (unlocked.length === 0) {
    // Lost a race against a concurrent evaluation; count as-is.
    const totalBadgeCount = await prisma.badgeUnlock.count({ where: { userId } });
    return { unlocked: [], totalBadgeCount };
  }

  // Award each fresh badge's XP reward exactly once. The admin-managed
  // `Achievement` table is the amount source; the static catalog is the
  // fallback so a missing seed row can never zero a reward.
  const catalogXp = new Map(BADGES.map((b) => [b.id, b.xpReward]));
  const rewardRows = await prisma.achievement.findMany({
    where: { badgeId: { in: unlocked } },
    select: { badgeId: true, xpReward: true },
  });
  const rewards = new Map(rewardRows.map((r) => [r.badgeId, r.xpReward]));
  for (const badgeId of unlocked) {
    const xpReward = rewards.get(badgeId) ?? catalogXp.get(badgeId) ?? 0;
    if (xpReward > 0) {
      await awardKeyedXp({
        userId,
        type: "badge_unlock",
        amount: xpReward,
        idempotencyKey: badgeXpKey(userId, badgeId),
        streak: false,
      });
    }
  }

  // Best-effort notification; the Topbar feed toasts `achievement` entries.
  try {
    const earnedNames = unlocked
      .map((id) => BADGES.find((b) => b.id === id)?.name ?? id)
      .join(", ");
    await prisma.notification.create({
      data: {
        userId,
        type: "achievement",
        title: "🏆 New Achievement Unlocked!",
        message: `Congratulations! You unlocked ${unlocked.length} new achievement badge${unlocked.length > 1 ? "s" : ""}: ${earnedNames}. Keep up the great work!`,
      },
    });
  } catch { /* best-effort */ }

  // Instant event trigger: one congratulation email per newly unlocked badge.
  // Fire-and-forget AFTER the unlock + XP reward have committed - a mail
  // hiccup must never affect the achievement flow itself.
  void triggerAchievementUnlockEmails(userId, unlocked);

  const totalBadgeCount = await prisma.badgeUnlock.count({ where: { userId } });
  return { unlocked, totalBadgeCount };
}
