import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { advanceStreakInTx } from "@/lib/awards";
import { rateLimit } from "@/lib/rate-limit";
import { getProgress } from "@/modules/daily-challenge/lib";
import { evaluateAnswer } from "@/lib/challenge-evaluator";
import { scoreMcqAnswers } from "@/lib/mcq";

export const runtime = "nodejs";

/**
 * POST /api/daily-challenge/submit
 * Open-Search IQ Puzzle & Riddle submission engine.
 * Evaluates answer against questionSpec.expectedAnswerPattern, records exact speed/timestamp,
 * and awards XP immediately upon correct submission using an idempotent ledger key.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as {
    day?: number;
    solutionText?: string;
    timeTakenSeconds?: number;
    // Backward compatibility for legacy MCQ answers object
    answers?: Record<string, number> | Array<{ questionId: number; selectedIndex: number }>;
    durationSec?: number;
  };

  const day = Number(body.day);
  if (!Number.isSafeInteger(day) || day < 1 || day > 30) {
    return fail("Day (1-30) is required", 400);
  }

  const solutionText = typeof body.solutionText === "string"
    ? body.solutionText.trim()
    : "";

  if (!solutionText && !body.answers) {
    return fail("Please provide your answer or solution text.", 400);
  }

  // Normalize legacy MCQ answer shapes (object {questionId: selectedIndex} or array).
  const answerEntries: Array<{ questionId: number; selectedIndex: number }> = Array.isArray(body.answers)
    ? body.answers
        .filter((a) => a && Number.isSafeInteger(Number(a.questionId)))
        .map((a) => ({ questionId: Number(a.questionId), selectedIndex: Number(a.selectedIndex) }))
    : Object.entries(body.answers ?? {})
        .filter(([k, v]) => /^\d+$/.test(k) && Number.isSafeInteger(Number(v)))
        .map(([k, v]) => ({ questionId: Number(k), selectedIndex: Number(v) }));

  try {
    // Independent pre-checks run in parallel (latency: 3 roundtrips -> 1).
    const [progress, challenge, existingCorrect] = await Promise.all([
      getProgress(session.id),
      prisma.dailyChallenge.findUnique({ where: { day } }).catch(() => null),
      prisma.challengeSubmission.findFirst({
        where: { userId: session.id, day, isCorrect: true },
        select: { id: true },
      }),
    ]);

    if (day > progress.currentDay) {
      return fail(`Day ${day} is locked. Complete Day ${progress.currentDay} first.`, 403);
    }

    if (!challenge) {
      return fail(
        `Day ${day} challenge content is not published yet. Try again shortly or check the Analytics tab.`,
        404,
      );
    }

    const spec = (challenge.questionSpec && typeof challenge.questionSpec === "object")
      ? (challenge.questionSpec as { expectedAnswerPattern?: string; promptText?: string })
      : null;

    // Evaluation: MCQ/aptitude answers are graded server-side field-by-field
    // against the authoritative option key; open-search answers are pattern
    // evaluated. Both fail closed (no fabricated correctness).
    let mcqResult: Awaited<ReturnType<typeof scoreMcqAnswers>> | null = null;
    let isCorrect = false;
    let score = 0;

    if (!solutionText && answerEntries.length > 0) {
      mcqResult = await scoreMcqAnswers(
        answerEntries.map((a) => ({ id: a.questionId })),
        answerEntries,
      );
      isCorrect = mcqResult.totalQuestions > 0 && mcqResult.correct === mcqResult.totalQuestions;
      score = mcqResult.score;
    } else {
      const expectedPattern = spec?.expectedAnswerPattern || "";
      isCorrect = evaluateAnswer(solutionText, expectedPattern);
    }
    const submittedAt = new Date();
    const timeTakenSeconds = Math.max(
      1,
      Math.min(Number(body.timeTakenSeconds ?? body.durationSec) || 30, 86400),
    );
    if (isCorrect && !mcqResult) score = 100;
    if (!isCorrect) score = 0;

    // Record submission attempt in ChallengeSubmission model
    const submission = await prisma.challengeSubmission.create({
      data: {
        userId: session.id,
        challengeId: challenge.id,
        day,
        solutionText: solutionText || "attempt",
        isCorrect,
        score,
        timeTakenSeconds,
        submittedAt,
        feedback: isCorrect
          ? "Correct! You cracked today's technical puzzle."
          : "Incorrect answer. Re-investigate the clues and try again!",
      },
    });

    let xpEarned = 0;
    let streak = 0;

    if (isCorrect && !existingCorrect) {
      xpEarned = challenge.xpReward || 100;
      const ledgerKey = `daily-challenge:${session.id}:${day}:${submission.id}`;

      try {
        await prisma.$transaction(async (tx) => {
          const seen = await tx.xpEvent.findUnique({ where: { idempotencyKey: ledgerKey } });
          if (!seen && xpEarned > 0) {
            try {
              await tx.xpEvent.create({
                data: {
                  userId: session.id,
                  type: "daily_challenge",
                  amount: xpEarned,
                  idempotencyKey: ledgerKey,
                },
              });
              await tx.user.update({
                where: { id: session.id },
                data: { xp: { increment: xpEarned } },
              });
            } catch (e) {
              const err = e as { code?: string; message?: string };
              if (err?.code === "P2002" || /unique/i.test(err?.message ?? "")) {
                xpEarned = 0;
              } else {
                throw e;
              }
            }
          } else {
            xpEarned = 0;
          }

          // Default Asia/Kolkata day key — consistent with every other
          // streak-writing feature (a midnight submission cannot straddle two
          // different calendar boundaries).
          streak = await advanceStreakInTx(tx, session.id);
        });
      } catch {
        /* XP / streak best-effort */
      }

      // Sync with ChallengeAttempt to keep historical reporting working smoothly
      const attemptCorrect = mcqResult?.correct ?? 1;
      const attemptTotal = mcqResult?.totalQuestions ?? 1;
      try {
        await prisma.challengeAttempt.upsert({
          where: { userId_day_attemptIndex: { userId: session.id, day, attemptIndex: 1 } },
          update: {
            score,
            correct: attemptCorrect,
            total: attemptTotal,
            durationSec: timeTakenSeconds,
            status: "completed",
            completedAt: submittedAt,
            answers: mcqResult
              ? { mcq: { correct: mcqResult.correct, wrong: mcqResult.wrong, unanswered: mcqResult.unanswered }, submissionId: submission.id }
              : { solutionText, submittedAt: submittedAt.toISOString(), submissionId: submission.id },
          },
          create: {
            userId: session.id,
            dailyChallengeId: challenge.id,
            day,
            attemptIndex: 1,
            score,
            correct: attemptCorrect,
            total: attemptTotal,
            durationSec: timeTakenSeconds,
            status: "completed",
            completedAt: submittedAt,
            answers: mcqResult
              ? { mcq: { correct: mcqResult.correct, wrong: mcqResult.wrong, unanswered: mcqResult.unanswered }, submissionId: submission.id }
              : { solutionText, submittedAt: submittedAt.toISOString(), submissionId: submission.id },
          },
        });
      } catch {
        /* attempt sync best-effort */
      }

      // History mirror for user activity logs
      try {
        await prisma.assessmentAttempt.create({
          data: {
            userId: session.id,
            type: "daily-challenge",
            name: challenge.title,
            topic: challenge.topic || challenge.type,
            difficulty: challenge.difficulty,
            score,
            accuracy: score,
            questions: attemptTotal,
            correct: attemptCorrect,
            wrong: attemptTotal - attemptCorrect,
            duration: timeTakenSeconds,
            status: "completed",
            meta: { day, submissionId: submission.id, solutionText: solutionText || "mcq" },
          },
        });
      } catch {
        /* assessment mirror best-effort */
      }

      // Achievements: this flow awards XP manually above (not through the
      // central awards hook), so badge evaluation runs explicitly on the
      // completed daily-challenge task.
      try {
        const { checkAndUnlockAchievements } = await import("@/lib/achievements");
        await checkAndUnlockAchievements(session.id);
      } catch { /* best-effort */ }
    }

    return ok({
      isCorrect,
      score,
      xpEarned,
      streak,
      timeTakenSeconds,
      submission: {
        id: submission.id,
        day: submission.day,
        solutionText: submission.solutionText,
        isCorrect: submission.isCorrect,
        timeTakenSeconds: submission.timeTakenSeconds,
        submittedAt: submission.submittedAt.toISOString(),
        score: submission.score,
      },
      message: isCorrect
        ? "Spectacular! You cracked today's open-search challenge!"
        : "Not quite right. Review the clues, search open docs, and try again!",
    });
  } catch (e) {
    return prismaError(e);
  }
}
