import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { awardKeyedXp } from "@/lib/awards";
import { normalizeOptions, resolveCorrectAnswer, gradeAnswer } from "@/lib/aptitude-pool";
import { getChallengeDayFromDate } from "@/modules/daily-challenge/schedule";

async function findTodayChallenge() {
  // Same resolve as /api/gamify/today: dated challenge first, then the
  // December 1–30 cohort schedule fallback (Day N = Dec N) so the pair
  // route pair can never disagree by one day.
  const today = new Date();
  const dateKey = today.toISOString().slice(0, 10);
  const dated = await prisma.dailyChallenge.findFirst({ where: { challengeDate: new Date(dateKey), status: "active" } });
  if (dated) return dated;
  const schedule = getChallengeDayFromDate(today);
  const cycleDay = schedule.day ?? ((today.getDate() - 1) % 30) + 1;
  return prisma.dailyChallenge.findFirst({ where: { day: cycleDay, status: "active" } });
}

/**
 * POST /api/gamify/submit - submit a daily challenge attempt.
 *
 * Answers are graded server-side against the answer key of the submitted
 * question ids (the same authoritative grading the aptitude tests use), so a
 * count-only challenge definition can no longer award a fabricated 100%.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const answers = body.answers as Record<string, unknown> | null | undefined;
  const isRetake = Boolean(body.isRetake);
  const timeSpentSec = Number(body.timeSpentSec ?? 0);
  if (body.day == null || !answers || typeof answers !== "object") {
    return fail("day and answers object are required", 400);
  }
  try {
    const challenge = await findTodayChallenge();
    if (!challenge) return notFound("No active daily challenge for today");
    const attemptDay = challenge.day;
    const existing = await prisma.challengeAttempt.findFirst({
      where: { userId: session.id, day: attemptDay, status: "completed" },
      orderBy: { completedAt: "desc" },
    });
    if (existing && !isRetake) {
      return ok({
        alreadySubmitted: true,
        score: existing.score,
        correct: existing.correct,
        total: existing.total,
        attemptId: existing.id,
        completedAt: existing.completedAt,
      });
    }
    const numericIds = Object.keys(answers).filter((k) => /^\d+$/.test(k)).map((k) => Number(k));
    const questions = numericIds.length
      ? await prisma.aptitudeQuestion.findMany({ where: { id: { in: numericIds } } })
      : [];
    const byId = new Map(questions.map((q) => [String(q.id), q]));
    let correctCount = 0;
    for (const [key, submitted] of Object.entries(answers)) {
      const row = byId.get(key);
      if (!row) continue;
      const optionsMap = normalizeOptions(row.options).map;
      const { letter, text } = resolveCorrectAnswer(row.correctAnswer, optionsMap);
      if (gradeAnswer(submitted, optionsMap, letter, text)) correctCount += 1;
    }
    const totalQuestions = Object.keys(answers).length;
    const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const existingCount = await prisma.challengeAttempt.count({ where: { userId: session.id, day: attemptDay } });
    const attemptIndex = Math.max(1, existingCount + 1);
    const cleanAnswers: Record<string, string> = {};
    for (const [k, v] of Object.entries(answers)) cleanAnswers[k] = String(v);
    const attempt = await prisma.challengeAttempt.create({
      data: {
        userId: session.id,
        dailyChallengeId: challenge.id,
        day: attemptDay,
        attemptIndex,
        questionIds: numericIds,
        answers: cleanAnswers,
        score,
        correct: correctCount,
        total: totalQuestions,
        durationSec: Math.max(0, Math.min(timeSpentSec || 0, 3600)),
        status: "completed",
        isRetake,
        completedAt: new Date(),
      },
    });
    // XP comes from the challenge row (single source), guarded by the ledger key
    // so a replay can never award twice.
    const computedXp = Math.max(0, challenge.xpReward || 0);
    const idempotencyKey = `challenge:${session.id}:${attempt.id}`;
    const xpResult = await awardKeyedXp({
      userId: session.id,
      type: "daily_challenge",
      amount: computedXp,
      idempotencyKey,
    });
    const isDuplicate = "error" in xpResult || xpResult.duplicate;
    const xpAwarded = !isDuplicate && !("error" in xpResult) ? computedXp : 0;
    const newStreak = "error" in xpResult ? 0 : (xpResult.progress.streak ?? 0);
    try {
      await prisma.notification.create({
        data: {
          userId: session.id,
          type: "challenge",
          title: `\u26A1 Day ${attemptDay} Challenge Completed!`,
          message: `You earned +${xpAwarded} XP with a score of ${score}% (${correctCount}/${totalQuestions}). Current daily streak: ${newStreak} day${newStreak > 1 ? "s" : ""}!`,
        },
      });
    } catch { /* best-effort */ }
    return ok({
      attemptId: attempt.id,
      score,
      correct: correctCount,
      total: totalQuestions,
      percentage: score,
      xpEarned: xpAwarded,
      ...(isDuplicate ? { xpDuplicate: true } : {}),
      ...("error" in xpResult ? {} : { progress: xpResult.progress }),
      streak: newStreak,
      date: challenge.challengeDate,
      message: `Challenge complete! +${xpAwarded} XP. Streak: ${newStreak} days.`,
    });
  } catch (e) {
    return prismaError(e);
  }
}
