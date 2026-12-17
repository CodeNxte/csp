import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";

export type WeeklyJobKind = "digest" | "career-card" | "all";

export async function runWeeklyNotificationsJob(opts: {
  job?: WeeklyJobKind;
  batchSize?: number;
  targetUserId?: number;
} = {}) {
  const users = opts.targetUserId
    ? await prisma.user.findMany({ where: { id: opts.targetUserId }, select: { id: true, name: true, email: true, xp: true, streak: true } })
    : await prisma.user.findMany({ where: { banned: false }, take: opts.batchSize ?? 50, select: { id: true, name: true, email: true, xp: true, streak: true } });

  let sent = 0;
  for (const u of users) {
    const res = await sendEmail({
      to: u.email,
      userId: u.id,
      templateKey: opts.job === "career-card" ? "weekly_career_card" : "weekly_digest",
      subject: `Your CareerSphereAI Weekly Progress Summary (${Number(u.xp ?? 0)} XP)`,
      text: `Hi ${u.name}, you currently have ${Number(u.xp ?? 0)} XP and a ${u.streak || 0}-day streak. Keep advancing your CareerScore!`,
    });
    if (res.sent) sent += 1;
  }

  return { job: opts.job ?? "all", processed: users.length, sent };
}
