import { prisma } from "@/lib/db";
import { BADGES } from "@/lib/game";

export async function checkAndUnlockAchievements(userId: number): Promise<{
  unlocked: Array<{ badgeId: string; name: string; xpReward: number }>;
  totalBadgeCount: number;
}> {
  const [user, existingUnlocks, aptitudeCount, skillPassCount, resumeHighCount, voiceCount, referralCount, perf] =
    await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { id: true, xp: true, streak: true } }),
      prisma.badgeUnlock.findMany({ where: { userId }, select: { badgeId: true } }),
      prisma.assessmentAttempt.count({ where: { userId, type: "aptitude", accuracy: { gte: 80 } } }).catch(() => 0),
      prisma.skillTestSession.count({ where: { userId, status: "completed", score: { gte: 75 } } }).catch(() => 0),
      prisma.resume.count({ where: { userId, atsScore: { gte: 75 } } }).catch(() => 0),
      prisma.voiceSession.count({ where: { userId } }).catch(() => 0),
      prisma.referral.count({ where: { referrerId: userId, status: "completed" } }).catch(() => 0),
      prisma.userPerformance.findUnique({ where: { userId }, select: { overallScore: true } }).catch(() => null),
    ]);

  if (!user) return { unlocked: [], totalBadgeCount: 0 };

  const owned = new Set(existingUnlocks.map((b) => b.badgeId));
  const qualifies: Record<string, boolean> = {
    first_steps: Number(user.xp ?? 0) > 0,
    aptitude_ace: aptitudeCount > 0,
    skill_builder: skillPassCount > 0,
    ats_ready: resumeHighCount > 0,
    voice_confident: voiceCount >= 3,
    streak_7: (user.streak ?? 0) >= 7,
    referral_champion: referralCount >= 1,
    career_ready_80: (perf?.overallScore ?? 0) >= 80,
  };

  const newlyUnlocked: Array<{ badgeId: string; name: string; xpReward: number }> = [];

  for (const badge of BADGES) {
    if (owned.has(badge.badgeId) || !qualifies[badge.badgeId]) continue;

    try {
      await prisma.achievement.upsert({
        where: { badgeId: badge.badgeId },
        create: {
          badgeId: badge.badgeId,
          name: badge.name,
          description: badge.description,
          category: badge.category,
          icon: badge.icon,
          xpReward: badge.xpReward,
          status: "active",
        },
        update: {},
      });

      await prisma.badgeUnlock.create({
        data: { userId, badgeId: badge.badgeId, source: "automatic" },
      });

      const key = `badge:${userId}:${badge.badgeId}`;
      const existingXp = await prisma.xpEvent.findUnique({ where: { idempotencyKey: key } });
      if (!existingXp) {
        await prisma.xpEvent.create({
          data: { userId, type: "achievement", amount: badge.xpReward, idempotencyKey: key },
        });
        await prisma.user.update({
          where: { id: userId },
          data: { xp: BigInt(Number(user.xp ?? 0) + badge.xpReward) },
        });
      }

      newlyUnlocked.push({
        badgeId: badge.badgeId,
        name: badge.name,
        xpReward: badge.xpReward,
      });
    } catch {
      /* ignore duplicate race */
    }
  }

  return {
    unlocked: newlyUnlocked,
    totalBadgeCount: owned.size + newlyUnlocked.length,
  };
}
