import { prisma } from "@/lib/db";
import { sendNotification } from "@/lib/notifications";

export async function runDailyNotificationsJob(opts: { batchSize?: number; targetUserId?: number } = {}) {
  const users = opts.targetUserId
    ? await prisma.user.findMany({ where: { id: opts.targetUserId }, select: { id: true, name: true, streak: true } })
    : await prisma.user.findMany({ where: { banned: false }, take: opts.batchSize ?? 50, select: { id: true, name: true, streak: true } });

  let sent = 0;
  for (const u of users) {
    await sendNotification({
      userId: u.id,
      type: "daily_challenge",
      title: "Today's CareerSphereAI Sprint is Ready",
      message: `Keep your ${u.streak || 1}-day streak alive with a quick Daily Challenge or Aptitude drill.`,
    });
    sent += 1;
  }
  return { processed: users.length, sent };
}
