import { prisma } from "@/server/db";

export async function sendNotification(input: {
  userId: number;
  type?: string;
  title: string;
  message: string;
}) {
  try {
    return await prisma.notification.create({
      data: {
        userId: input.userId,
        type: input.type ?? "system",
        title: input.title,
        message: input.message,
        read: false,
      },
    });
  } catch {
    return null;
  }
}

export async function notifyReferralSuccess(referrerId: number, refereeName: string, rewardXp: number) {
  return sendNotification({
    userId: referrerId,
    type: "referral",
    title: "Referral Bonus Unlocked!",
    message: `${refereeName} joined with your referral code. You earned +${rewardXp} XP!`,
  });
}

export async function notifyReferralClaimed(refereeId: number, referrerName: string, rewardXp: number) {
  return sendNotification({
    userId: refereeId,
    type: "referral",
    title: "Referral Code Applied",
    message: `Welcome! You redeemed ${referrerName}'s referral code and earned +${rewardXp} XP.`,
  });
}

export async function notifyAchievementUnlocked(userId: number, badgeName: string, xpReward: number) {
  return sendNotification({
    userId,
    type: "achievement",
    title: `Badge Unlocked: ${badgeName}`,
    message: `Great work! You earned the ${badgeName} badge and +${xpReward} XP.`,
  });
}

export async function notifyAptitudeMilestone(
  userId: number,
  info: { score?: number; accuracy?: number; topic?: string; testName?: string; xpEarned?: number },
) {
  return sendNotification({
    userId,
    type: "achievement",
    title: "Aptitude Milestone Reached!",
    message: `You scored ${info.score ?? info.accuracy ?? 0}% in ${info.topic || info.testName || "Aptitude Practice"}${info.xpEarned ? ` (+${info.xpEarned} XP)` : ""}.`,
  });
}

export async function notifySpeedDrillMilestone(
  userId: number,
  info: { level: number; accuracy: number; xpEarned?: number },
) {
  return sendNotification({
    userId,
    type: "achievement",
    title: `Speed Drill Level ${info.level} Complete`,
    message: `Mastered Level ${info.level} with ${info.accuracy}% avg accuracy${info.xpEarned ? ` (+${info.xpEarned} XP)` : ""}.`,
  });
}

export async function notifyWelcome(userId: number, name: string) {
  const firstName = String(name || "there").trim().split(/\s+/)[0] || "there";
  return sendNotification({
    userId,
    type: "system",
    title: "Welcome to CareerSphereAI!",
    message: `Hi ${firstName}, your workspace is ready. Start by setting your target role and taking a quick Skill Engine assessment.`,
  });
}

export async function notifyVocabularyMilestone(
  userId: number,
  info: { level: number; xpEarned?: number; wordsCount?: number },
) {
  return sendNotification({
    userId,
    type: "achievement",
    title: `Vocabulary Level ${info.level} Unlocked`,
    message: `Completed Vocabulary Level ${info.level}${info.xpEarned ? ` (+${info.xpEarned} XP)` : ""}.`,
  });
}
