import "server-only";

import { prisma } from "./db";

/** Rows written per createMany call during a broadcast. */
const BROADCAST_CHUNK = 500;

type NotificationInput = {
  userId: number | string;
  type?: string;
  title: string;
  message: string;
};

/** Create one notification, matching the legacy service's validation and failure behavior. */
export async function sendNotification(input: NotificationInput) {
  const userId = Number(input.userId);
  if (!Number.isSafeInteger(userId) || userId <= 0 || !input.title || !input.message) return null;
  try {
    return await prisma.notification.create({
      data: {
        userId,
        type: input.type || "system",
        title: String(input.title).slice(0, 300),
        message: String(input.message).slice(0, 2000),
        read: false,
      },
    });
  } catch {
    return null;
  }
}

/** Broadcast to every non-suspended user, matching the legacy behavior. */
export async function broadcastSystemNotification(input: {
  title: string;
  message: string;
  type?: string;
}): Promise<number> {
  if (!input.title || !input.message) return 0;
  const users = await prisma.user.findMany({ where: { suspended: false }, select: { id: true } });
  if (!users.length) return 0;
  for (let start = 0; start < users.length; start += BROADCAST_CHUNK) {
    const chunk = users.slice(start, start + BROADCAST_CHUNK);
    await prisma.notification.createMany({
      data: chunk.map((user) => ({
        userId: user.id,
        type: input.type || "system",
        title: String(input.title).slice(0, 300),
        message: String(input.message).slice(0, 2000),
        read: false,
      })),
    });
  }
  return users.length;
}

/** Automated Trigger: Welcome notification on registration */
export async function notifyWelcome(userId: number, name?: string | null) {
  const greeting = name ? `Welcome aboard, ${name}!` : "Welcome to CareerSphereAI!";
  return sendNotification({
    userId,
    type: "system",
    title: greeting,
    message: "Your AI-powered career growth workspace is ready. Practice aptitude, master vocabulary, and run mock interviews to unlock your dream career.",
  });
}

/** Automated Trigger: Referral success for referrer */
export async function notifyReferralSuccess(referrerId: number, friendName: string, xpEarned: number) {
  return sendNotification({
    userId: referrerId,
    type: "success",
    title: "Referral Reward Earned! 🎉",
    message: `Great news! Your friend ${friendName} just joined CareerSphereAI using your referral code. You earned +${xpEarned} XP!`,
  });
}

/** Automated Trigger: Referral bonus for claimant (referee) */
export async function notifyReferralClaimed(refereeId: number, referrerName: string, xpEarned: number) {
  return sendNotification({
    userId: refereeId,
    type: "success",
    title: "Welcome Referral Bonus! 🎁",
    message: `You successfully claimed ${referrerName}'s invite code and received +${xpEarned} XP welcome bonus!`,
  });
}

/** Automated Trigger: Aptitude test completion milestone */
export async function notifyAptitudeMilestone(
  userId: number,
  data: { testName: string; score: number; accuracy: number; xpEarned: number }
) {
  const emoji = data.score >= 80 ? "🏆" : data.score >= 60 ? "🎯" : "📈";
  return sendNotification({
    userId,
    type: "achievement",
    title: `${emoji} Aptitude Test Completed`,
    message: `You scored ${data.score}% with ${data.accuracy}% accuracy on "${data.testName}". +${data.xpEarned} XP added to your profile.`,
  });
}

/** Automated Trigger: Vocabulary level completion milestone */
export async function notifyVocabularyMilestone(
  userId: number,
  data: { level: number; xpEarned: number }
) {
  return sendNotification({
    userId,
    type: "achievement",
    title: "✨ Vocabulary Level Mastered",
    message: `Outstanding! You conquered all words in Vocabulary Level ${data.level} and earned +${data.xpEarned} XP.`,
  });
}

/** Automated Trigger: Speed Drill level completion milestone */
export async function notifySpeedDrillMilestone(
  userId: number,
  data: { level: number; accuracy: number; xpEarned: number }
) {
  return sendNotification({
    userId,
    type: "achievement",
    title: "⚡ Speed Drill Level Mastered",
    message: `Blazing speed! You mastered Speed Drill Level ${data.level} with ${data.accuracy}% accuracy and earned +${data.xpEarned} XP.`,
  });
}

