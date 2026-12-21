import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { TOTAL_DAYS, getDayDefinition, getProgress } from "@/modules/daily-challenge/lib";
import { getChallengeDayFromDate } from "@/modules/daily-challenge/schedule";

export const runtime = "nodejs";

/**
 * GET /api/daily-challenge/status?day=N - sequential unlock, open-search puzzle details, user submission.
 *
 * Official cycle: fixed December 1–30 calendar schedule, dynamically anchored to
 * the active December 1st (Day 1 = Dec 1, ..., Day 30 = Dec 30).
 * Before December 1st the route falls back to a clean pre-start practice mode
 * (the user's next sequential day), so Day 1+ challenges stay loadable and
 * verifiable without crashing. After December 30th the same unlock-mode path
 * keeps the Analytics feed functional.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const now = new Date();
    const schedule = getChallengeDayFromDate(now);

    // Outside the active December window: instead of hard-locking, serve the
    // user's next sequential day as an unlock/practice mode so the engine can
    // be verified pre-start (and revisited post-cycle) without crashing.
    if (schedule.state !== "active") {
      const progress = await getProgress(session.id);
      const practiceDay = Math.min(Math.max(1, progress.currentDay), TOTAL_DAYS);
      const def = await getDayDefinition(practiceDay);

      const [attempt, submission] = await Promise.all([
        prisma.challengeAttempt.findFirst({
          where: { userId: session.id, day: practiceDay },
          orderBy: { startedAt: "desc" },
          select: { id: true, status: true, score: true, correct: true, total: true, completedAt: true, attemptIndex: true },
        }),
        prisma.challengeSubmission.findFirst({
          where: { userId: session.id, day: practiceDay },
          orderBy: [{ isCorrect: "desc" }, { submittedAt: "desc" }],
          select: {
            id: true,
            day: true,
            solutionText: true,
            isCorrect: true,
            timeTakenSeconds: true,
            submittedAt: true,
            score: true,
            rank: true,
            feedback: true,
          },
        }),
      ]);

      const alreadyCompleted = progress.completedDays.includes(practiceDay) || submission?.isCorrect === true;

      return ok({
        day: practiceDay,
        currentDay: progress.currentDay,
        completedDays: progress.completedDays,
        unlocked: true,
        locked: false,
        alreadyCompleted,
        completedToday: progress.completedToday,
        scheduleState: schedule.state,
        isPreStart: schedule.state === "not-started",
        challenge: def,
        submission: submission
          ? {
              ...submission,
              submittedAt: submission.submittedAt.toISOString(),
            }
          : null,
        attempt,
        startOfDay: progress.startOfDay,
        serverNow: now.toISOString(),
        nextDay: practiceDay < TOTAL_DAYS ? practiceDay + 1 : null,
      });
    }

    const day = schedule.day!;
    const progress = await getProgress(session.id);
    const def = await getDayDefinition(day);

    const [attempt, submission] = await Promise.all([
      prisma.challengeAttempt.findFirst({
        where: { userId: session.id, day },
        orderBy: { startedAt: "desc" },
        select: { id: true, status: true, score: true, correct: true, total: true, completedAt: true, attemptIndex: true },
      }),
      prisma.challengeSubmission.findFirst({
        where: { userId: session.id, day },
        orderBy: [{ isCorrect: "desc" }, { submittedAt: "desc" }],
        select: {
          id: true,
          day: true,
          solutionText: true,
          isCorrect: true,
          timeTakenSeconds: true,
          submittedAt: true,
          score: true,
          rank: true,
          feedback: true,
        },
      }),
    ]);

    const alreadyCompleted = progress.completedDays.includes(day) || submission?.isCorrect === true;
    const unlocked = day <= progress.currentDay;

    return ok({
      day,
      currentDay: progress.currentDay,
      completedDays: progress.completedDays,
      unlocked,
      locked: !unlocked,
      alreadyCompleted,
      completedToday: progress.completedToday,
      scheduleState: "active",
      challenge: def,
      submission: submission
        ? {
            ...submission,
            submittedAt: submission.submittedAt.toISOString(),
          }
        : null,
      attempt,
      startOfDay: progress.startOfDay,
      serverNow: now.toISOString(),
      nextDay: day < TOTAL_DAYS ? day + 1 : null,
    });
  } catch (e) {
    return prismaError(e);
  }
}
