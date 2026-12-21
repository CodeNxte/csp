import { prisma } from "@/server/db";
import { ensureDefaultNotificationTemplates, renderNotificationTemplate } from "./notification-templates";
import { getEffectivePrompt } from "./ai-prompts";
import { generateContent, puterConfigured } from "./ai/puter";
import { WHITELIST_MODELS } from "@/lib/puter-ai-router";

export interface ReportingDayWindow {
  start: Date;
  end: Date;
  dateStr: string;
}

/**
 * Calculates the UTC previous-day boundary:
 * Yesterday 00:00:00.000 to 23:59:59.999 UTC.
 */
export function getPreviousDayReportingWindow(referenceDate: Date = new Date()): ReportingDayWindow {
  const d = new Date(referenceDate);
  // Step back 1 full day
  d.setUTCDate(d.getUTCDate() - 1);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const dateStr = `${year}-${month}-${day}`;

  const start = new Date(Date.UTC(year, d.getUTCMonth(), d.getUTCDate(), 0, 0, 0, 0));
  const end = new Date(Date.UTC(year, d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999));

  return { start, end, dateStr };
}

export interface DailyNotificationMetrics {
  processedUsers: number;
  summariesCreated: number;
  mentorProgressCreated: number;
  skippedDuplicates: number;
  errors: number;
}

/**
 * Generate daily activity summary and AI mentor daily progress for a single user.
 * Idempotent: checks for existing notifications matching type and date string.
 */
export async function processDailyNotificationsForUser(
  userId: number,
  reportingWindow: ReportingDayWindow,
): Promise<{ summaryCreated: boolean; mentorCreated: boolean; duplicateSkipped: boolean }> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, suspended: true },
  });

  if (!user || user.suspended) {
    return { summaryCreated: false, mentorCreated: false, duplicateSkipped: true };
  }

  const { start, end, dateStr } = reportingWindow;
  const userName = user.name || "Student";
  let summaryCreated = false;
  let mentorCreated = false;
  let duplicateSkipped = false;

  // ── 1. Check idempotency for DAILY_ACTIVITY_SUMMARY ──────────────────────
  const existingSummary = await prisma.notification.findFirst({
    where: {
      userId,
      type: "DAILY_ACTIVITY_SUMMARY",
      title: { contains: dateStr },
    },
    select: { id: true },
  });

  // Query user activity & XP for the previous day window
  const [activities, xpEvents] = await Promise.all([
    prisma.userActivity.findMany({
      where: {
        userId,
        created_at: { gte: start, lte: end },
      },
      select: { module: true, duration: true, score: true, type: true },
    }),
    prisma.xpEvent.findMany({
      where: {
        userId,
        created_at: { gte: start, lte: end },
      },
      select: { amount: true },
    }),
  ]);

  const activitiesCompleted = activities.length;
  const totalSeconds = activities.reduce((sum, a) => sum + (Number(a.duration) || 0), 0);
  const practiceDuration = Math.round(totalSeconds / 60);
  const xpEarned = xpEvents.reduce((sum, x) => sum + (Number(x.amount) || 0), 0);

  const modules = Array.from(new Set(activities.map((a) => a.module).filter(Boolean)));
  const progressSummary =
    activitiesCompleted > 0
      ? `You focused on ${modules.slice(0, 2).join(" and ") || "key career skills"}. Keep up the great pace!`
      : "No practice sessions were recorded yesterday. Today is an ideal day to build momentum!";

  if (!existingSummary) {
    const rendered = await renderNotificationTemplate("DAILY_ACTIVITY_SUMMARY", {
      name: userName,
      date: dateStr,
      activitiesCompleted,
      practiceDuration,
      xpEarned,
      progressSummary,
    });

    if (rendered) {
      await prisma.notification.create({
        data: {
          userId,
          type: "DAILY_ACTIVITY_SUMMARY",
          title: rendered.title || `Your Daily Activity Summary - ${dateStr}`,
          message: rendered.message,
          read: false,
        },
      });
      summaryCreated = true;
    }
  } else {
    duplicateSkipped = true;
  }

  // ── 2. Check idempotency for AI_MENTOR_DAILY_PROGRESS ───────────────────
  const existingMentor = await prisma.notification.findFirst({
    where: {
      userId,
      type: "AI_MENTOR_DAILY_PROGRESS",
      title: { contains: dateStr },
    },
    select: { id: true },
  });

  if (!existingMentor) {
    let mentorInsight = "";
    let nextRecommendation = "";

    if (activitiesCompleted > 0) {
      if (puterConfigured()) {
        try {
          const mentorPrompt = await getEffectivePrompt("AI_MENTOR_PROGRESS", {
            name: userName,
            date: dateStr,
            activitiesCompleted,
            practiceDuration,
            xpEarned,
          });
          const raw = await generateContent([{ text: mentorPrompt }], {
            model: WHITELIST_MODELS.GPT_5_4_NANO,
          });
          if (raw && raw.trim().length > 10) {
            mentorInsight = raw.trim().slice(0, 500);
          }
        } catch {
          // Fall back to deterministic mentor insight
        }
      }

      if (!mentorInsight) {
        mentorInsight = `You completed ${activitiesCompleted} practice activities yesterday across ${practiceDuration} minutes. Consistent daily practice is the highest-probability path to technical mastery.`;
      }
      nextRecommendation = "Review any missed concepts from your recent tests or take a 10-minute speed drill today.";
    } else {
      mentorInsight = `Yesterday was a quiet day. A quick 5-minute practice session today will reactivate your momentum and learning curve.`;
      nextRecommendation = "Take a short Skill Test in your core target role or try one speaking scenario.";
    }

    const renderedMentor = await renderNotificationTemplate("AI_MENTOR_DAILY_PROGRESS", {
      name: userName,
      date: dateStr,
      progressSummary: mentorInsight,
      nextRecommendation,
    });

    if (renderedMentor) {
      await prisma.notification.create({
        data: {
          userId,
          type: "AI_MENTOR_DAILY_PROGRESS",
          title: `Daily Mentor Insight for ${userName} - ${dateStr}`,
          message: renderedMentor.message,
          read: false,
        },
      });
      mentorCreated = true;
    }
  } else {
    duplicateSkipped = true;
  }

  return { summaryCreated, mentorCreated, duplicateSkipped };
}

/**
 * Execute the automated daily notification batch job across all eligible users.
 * Bounded batch processing to prevent memory starvation and timeouts.
 */
export async function runDailyNotificationsJob(options?: {
  batchSize?: number;
  targetUserId?: number;
}): Promise<DailyNotificationMetrics> {
  await ensureDefaultNotificationTemplates();

  const reportingWindow = getPreviousDayReportingWindow();
  const batchSize = Math.max(1, Math.min(200, options?.batchSize || 50));

  const metrics: DailyNotificationMetrics = {
    processedUsers: 0,
    summariesCreated: 0,
    mentorProgressCreated: 0,
    skippedDuplicates: 0,
    errors: 0,
  };

  if (options?.targetUserId) {
    try {
      const res = await processDailyNotificationsForUser(options.targetUserId, reportingWindow);
      metrics.processedUsers++;
      if (res.summaryCreated) metrics.summariesCreated++;
      if (res.mentorCreated) metrics.mentorProgressCreated++;
      if (res.duplicateSkipped) metrics.skippedDuplicates++;
    } catch {
      metrics.errors++;
    }
    return metrics;
  }

  let cursor: number | undefined = undefined;
  let hasMore = true;

  while (hasMore) {
    const users: Array<{ id: number }> = await prisma.user.findMany({
      where: { suspended: false },
      select: { id: true },
      take: batchSize,
      ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
      orderBy: { id: "asc" },
    });

    if (!users.length) {
      hasMore = false;
      break;
    }

    for (const u of users) {
      try {
        const res = await processDailyNotificationsForUser(u.id, reportingWindow);
        metrics.processedUsers++;
        if (res.summaryCreated) metrics.summariesCreated++;
        if (res.mentorCreated) metrics.mentorProgressCreated++;
        if (res.duplicateSkipped) metrics.skippedDuplicates++;
      } catch (err) {
        console.warn(`[daily-notifications] Error processing user ${u.id}:`, err);
        metrics.errors++;
      }
    }

    cursor = users[users.length - 1].id;
    if (users.length < batchSize) {
      hasMore = false;
    }
  }

  return metrics;
}
