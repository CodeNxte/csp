import "server-only";

import { prisma } from "@/server/db";
import { istDayKey } from "@/lib/day-key";
import {
  sendWeeklyCareerCardEmail,
  sendWeeklyProgressDigestEmail,
} from "@/services/notification-mailer";

/**
 * CareerSphereAI - Weekly Notification Engine (Friday digest + Career Card).
 *
 * Scheduled counterpart of `src/lib/daily-notifications.ts`. Executes through
 * the authenticated cron endpoint `/api/cron/weekly-digest` (Bearer CRON_SECRET),
 * which an external scheduler (VPS crontab / PM2 / Vercel Cron) hits every
 * Friday. See the route file for scheduling instructions.
 *
 * Eligibility: users with recorded XP in the past 7 days (the xp_events ledger
 * is append-only, so any XP in the window proves activity - tests, interviews,
 * challenges and drills all award through it).
 *
 * Idempotency: per-template `EmailDelivery` lookup (`status: "sent"` within the
 * reporting window) so a scheduler retry or double-fire never double-sends.
 */

export interface WeeklyReportingWindow {
  start: Date;
  end: Date;
  /** IST day key of the window start - stable idempotency key for the week. */
  weekKey: string;
  /** Human-readable range for the email header, e.g. "30 Oct - 05 Nov 2026". */
  weekRange: string;
}

/**
 * Past-7-days reporting window aligned to IST calendar days:
 * from 6 days ago 00:00 IST through now (IST has no DST, so fixed +05:30 is exact).
 */
export function getWeeklyReportingWindow(referenceDate: Date = new Date()): WeeklyReportingWindow {
  const now = new Date(referenceDate.getTime() + 5.5 * 60 * 60 * 1000); // shift to IST
  const startIst = new Date(Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate() - 6,
    0, 0, 0, 0,
  ));
  const start = new Date(startIst.getTime() - 5.5 * 60 * 60 * 1000); // back to UTC instant

  const fmt = (d: Date) => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "Asia/Kolkata" });
  const year = startIst.getUTCFullYear();
  const weekRange = `${fmt(start)} - ${fmt(referenceDate)} ${year}`;

  return { start, end: referenceDate, weekKey: istDayKey(start), weekRange };
}

export interface WeeklyUserMetrics {
  daysActive: number;
  xpEarned: number;
  skillTests: number;
  aptitudeTests: number;
  voiceSessions: number;
  interviewSessions: number;
  streak: number;
  summary: string;
}

/** Deterministic motivational line derived from the week's totals. */
function buildSummary(m: Omit<WeeklyUserMetrics, "summary">): string {
  if (m.xpEarned >= 300) return "Outstanding week - your consistency is compounding into real career readiness.";
  if (m.daysActive >= 5) return "Excellent consistency this week - this is exactly the cadence that wins placements.";
  if (m.xpEarned > 0) return "Solid progress - one more session next week pushes you into the top consistency band.";
  return "A fresh week is a fresh start - even one 10-minute session restarts your momentum.";
}

/** Gather the past-7-day metrics for one user (single parallel wave). */
export async function collectWeeklyMetricsForUser(
  userId: number,
  window: WeeklyReportingWindow,
): Promise<WeeklyUserMetrics | null> {
  const { start, end } = window;

  const [user, activities, xpEvents, skillTests, aptitudeTests, voiceSessions, mockInterviews, resumeInterviews] =
    await Promise.all([
      prisma.user.findUnique({ where: { id: userId }, select: { streak: true } }),
      prisma.userActivity.findMany({
        where: { userId, created_at: { gte: start, lte: end } },
        select: { created_at: true },
      }),
      prisma.xpEvent.aggregate({
        where: { userId, created_at: { gte: start, lte: end } },
        _sum: { amount: true },
      }),
      prisma.assessmentAttempt.count({
        where: { userId, type: { in: ["skill", "skill_final"] }, created_at: { gte: start, lte: end } },
      }),
      prisma.assessmentAttempt.count({
        where: { userId, type: "aptitude", created_at: { gte: start, lte: end } },
      }),
      prisma.voiceSession.count({
        where: { userId, createdAt: { gte: start, lte: end } },
      }),
      prisma.mockInterview.count({
        where: { userId, createdAt: { gte: start, lte: end } },
      }),
      prisma.resumeInterview.count({
        where: { userId, created_at: { gte: start, lte: end } },
      }),
    ]);

  if (!user) return null;

  const daysActive = new Set(activities.map((a) => istDayKey(a.created_at))).size;
  const xpEarned = Number(xpEvents._sum.amount ?? 0);

  return {
    daysActive,
    xpEarned,
    skillTests,
    aptitudeTests,
    voiceSessions,
    interviewSessions: mockInterviews + resumeInterviews,
    streak: user.streak ?? 0,
    summary: buildSummary({ daysActive, xpEarned, skillTests, aptitudeTests, voiceSessions, interviewSessions: mockInterviews + resumeInterviews, streak: user.streak ?? 0 }),
  };
}

/** True when this template was already successfully sent to the user this week. */
async function wasSentThisWeek(userId: number, templateKey: string, since: Date): Promise<boolean> {
  const row = await prisma.emailDelivery.findFirst({
    where: { userId, templateKey, status: "sent", sentAt: { gte: since } },
    select: { id: true },
  });
  return row !== null;
}

/** Outcome of a per-user weekly send attempt. */
export type WeeklySendOutcome = "sent" | "duplicate" | "inactive" | "no-user";

/** 4) Friday Weekly Progress & Consistency Digest for one user. */
export async function sendWeeklyDigestForUser(userId: number, window: WeeklyReportingWindow): Promise<WeeklySendOutcome> {
  if (await wasSentThisWeek(userId, "weekly_friday_digest", window.start)) return "duplicate";

  const metrics = await collectWeeklyMetricsForUser(userId, window);
  if (!metrics) return "no-user";
  // Eligibility: "active user for the past 7 days" - no XP in the window = skip.
  if (metrics.xpEarned <= 0 && metrics.daysActive === 0) return "inactive";

  const weekRange = `${window.start.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${window.end.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
  const sent = await sendWeeklyProgressDigestEmail(userId, { ...metrics, weekRange });
  return sent ? "sent" : "inactive";
}

/** 5) Weekly Career Score + Shared Career Card for one user. */
export async function sendWeeklyCareerCardForUser(userId: number, window: WeeklyReportingWindow): Promise<WeeklySendOutcome> {
  if (await wasSentThisWeek(userId, "weekly_career_card", window.start)) return "duplicate";

  // Same eligibility as the digest: the weekly card accompanies active users.
  const metrics = await collectWeeklyMetricsForUser(userId, window);
  if (!metrics) return "no-user";
  if (metrics.xpEarned <= 0 && metrics.daysActive === 0) return "inactive";

  const band =
    (await prisma.userPerformance.findUnique({
      where: { userId },
      select: { overallScore: true },
    }))?.overallScore ?? 0;

  const scoreMovement =
    band >= 90
      ? "You are holding the elite 90+ band - outstanding."
      : band >= 65
        ? "You are in the Career Ready band - keep pushing for the elite 90+ club."
        : band >= 50
          ? "You are in the Rising Talent band - consistent practice lifts this score fastest."
          : "Foundation tier today - every completed test moves this number up.";

  const sent = await sendWeeklyCareerCardEmail(userId, window.weekRange, scoreMovement);
  return sent ? "sent" : "inactive";
}

export interface WeeklyNotificationMetrics {
  processedUsers: number;
  digestsSent: number;
  careerCardsSent: number;
  skippedDuplicates: number;
  skippedInactive: number;
  errors: number;
}

export type WeeklyJobKind = "digest" | "career-card" | "all";

/**
 * Execute the weekly batch across all eligible (active) users.
 * Bounded cursor pagination mirrors `runDailyNotificationsJob` so a growing
 * user base can never blow the cron memory/time budget.
 */
export async function runWeeklyNotificationsJob(options?: {
  job?: WeeklyJobKind;
  batchSize?: number;
  targetUserId?: number;
}): Promise<WeeklyNotificationMetrics> {
  const job: WeeklyJobKind = options?.job ?? "all";
  const window = getWeeklyReportingWindow();
  const batchSize = Math.max(1, Math.min(200, options?.batchSize || 50));

  const metrics: WeeklyNotificationMetrics = {
    processedUsers: 0,
    digestsSent: 0,
    careerCardsSent: 0,
    skippedDuplicates: 0,
    skippedInactive: 0,
    errors: 0,
  };

  const runForUser = async (userId: number): Promise<void> => {
    if (job === "digest" || job === "all") {
      const outcome = await sendWeeklyDigestForUser(userId, window);
      if (outcome === "sent") metrics.digestsSent++;
      else if (outcome === "duplicate") metrics.skippedDuplicates++;
      else if (outcome === "inactive") metrics.skippedInactive++;
    }
    if (job === "career-card" || job === "all") {
      const outcome = await sendWeeklyCareerCardForUser(userId, window);
      if (outcome === "sent") metrics.careerCardsSent++;
      else if (outcome === "duplicate") metrics.skippedDuplicates++;
      else if (outcome === "inactive") metrics.skippedInactive++;
    }
  };

  // Single-user path (admin smoke test / manual retry).
  if (options?.targetUserId) {
    try {
      await runForUser(options.targetUserId);
      metrics.processedUsers++;
    } catch {
      metrics.errors++;
    }
    return metrics;
  }

  let cursor: number | undefined = undefined;
  let hasMore = true;

  while (hasMore) {
    const users: Array<{ id: number }> = await prisma.user.findMany({
      where: { suspended: false, banned: false },
      select: { id: true },
      take: batchSize,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: "asc" },
    });

    if (!users.length) break;

    for (const u of users) {
      try {
        await runForUser(u.id);
        metrics.processedUsers++;
      } catch (err) {
        console.warn(`[weekly-digest] Error processing user ${u.id}:`, err);
        metrics.errors++;
      }
    }

    cursor = users[users.length - 1].id;
    if (users.length < batchSize) hasMore = false;
  }

  return metrics;
}
