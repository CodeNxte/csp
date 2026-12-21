import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { BADGES } from "@/lib/game";

/**
 * GET /api/content/achievements - active achievements with user progress.
 *
 * The `Achievement` table (seeded from the static BADGES catalog) is the
 * source; the static list is the fallback when the table is empty.
 *
 * Authenticated: the only consumer is `contentService.getAchievements()`
 * (`features/workspace/AchievementsPage/components/badgesData.ts:59`), which renders on
 * /achievements - a prefix `src/proxy.ts` already gates.
 *
 * Returns: badge catalog with user-specific `earned` and `progress` fields.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    // Get active badge catalog from DB or fallback to static list
    const rows = await prisma.achievement.findMany({ where: { status: "active" }, orderBy: { name: "asc" } });
    const badgeIds = rows.length ? rows.map((a) => a.badgeId) : BADGES.map((b) => b.id);

    // Get user's earned badges
    const earnedBadges = await prisma.badgeUnlock.findMany({
      where: { userId: session.id, badgeId: { in: badgeIds } },
      select: { badgeId: true },
    });
    const earnedSet = new Set(earnedBadges.map((b) => b.badgeId));

    // Get user's progress for in-progress badges
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { streak: true },
    });

    const attempts = await prisma.assessmentAttempt.findMany({
      where: { userId: session.id },
      select: { type: true, score: true, questions: true },
    });

    const aptitudeAttempts = attempts.filter((a) => a.type === "aptitude");
    const aptitudeQuestions = aptitudeAttempts.reduce((s, a) => s + (a.questions || 0), 0);
    const bestAptitudeScore = aptitudeAttempts.reduce((m, a) => Math.max(m, a.score || 0), 0);
    const resumes = await prisma.resume.findMany({ where: { userId: session.id }, select: { atsScore: true } });
    const maxAts = resumes.length > 0 ? Math.max(...resumes.map((r) => r.atsScore || 0)) : 0;
    const activities = await prisma.userActivity.findMany({
      where: { userId: session.id, created_at: { gte: new Date(Date.now() - 86400000) } },
      select: { type: true },
    });

    type BadgeCatalogItem = { id: string; name: string; description: string; category: string; icon: string | null; xpReward: number };
    const sourceRows: BadgeCatalogItem[] = rows.length
      ? rows.map((r) => ({ id: r.badgeId, name: r.name, description: r.description, category: r.category, icon: r.icon, xpReward: r.xpReward }))
      : BADGES;
    return ok(
      sourceRows.map((a): {
        id: string;
        title: string;
        description: string;
        category: string;
        icon: string | null;
        xpReward: number;
        earned: boolean;
        progress: number;
      } => {
        const badgeId = a.id;
        const earned = earnedSet.has(badgeId);

        // Compute progress for specific badges
        let progress = 0;
        if (!earned) {
          if (badgeId === "streak_3") progress = Math.min(100, Math.round(((user?.streak ?? 0) / 3) * 100));
          else if (badgeId === "streak_7") progress = Math.min(100, Math.round(((user?.streak ?? 0) / 7) * 100));
          else if (badgeId === "streak_30") progress = Math.min(100, Math.round(((user?.streak ?? 0) / 30) * 100));
          else if (badgeId === "aptitude_10") progress = Math.min(100, Math.round((aptitudeQuestions / 10) * 100));
          else if (badgeId === "aptitude_100") progress = Math.min(100, Math.round((aptitudeQuestions / 100) * 100));
          else if (badgeId === "aptitude_ace") progress = Math.min(100, bestAptitudeScore);
          else if (badgeId === "resume_score_90") progress = Math.min(100, maxAts);
          else if (badgeId === "fast_learner") progress = Math.min(100, Math.round((activities.length / 3) * 100));
          else if (badgeId === "first_quiz" || badgeId === "first_aptitude" || badgeId === "first_skill_test" || badgeId === "first_interview" || badgeId === "first_resume" || badgeId === "perfect_score") {
            progress = earned ? 100 : 0;
          }
        } else {
          progress = 100;
        }

        return {
          id: badgeId,
          title: a.name,
          description: a.description,
          category: a.category,
          icon: a.icon,
          xpReward: a.xpReward,
          earned,
          progress,
        };
      }),
    );
  } catch {
    // Fallback to static list with no progress/earned
    return ok(
      BADGES.map((b) => ({
        id: b.id,
        title: b.name,
        description: b.description,
        category: b.category,
        icon: b.icon,
        xpReward: b.xpReward,
        earned: false,
        progress: 0,
      })),
    );
  }
}