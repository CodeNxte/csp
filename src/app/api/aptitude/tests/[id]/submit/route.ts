import { after } from "next/server";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { normalizeOptions, resolveCorrectAnswer, gradeAnswer } from "@/lib/aptitude-pool";
import { recalculateAndPersistCareerScore } from "@/lib/career-score";
import { safeRevalidatePaths } from "@/lib/cache-revalidate";
import type { Prisma } from "@prisma/client";

export const runtime = "nodejs";

/** POST /api/aptitude/tests/:attemptId/submit - server-side grading (never trusts the client). */
interface StoredQuestion {
  id: number;
  question: string;
  options: unknown;
  correctAnswer: unknown;
  explanation: unknown;
  topic: unknown;
  subtopic?: unknown;
  difficulty: unknown;
  category: unknown;
}

function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const attemptId = toIntId((await ctx.params).id);
  if (attemptId === null) return notFound("Test not found or already submitted.");
  const body = (await req.json().catch(() => null)) as { answers?: unknown; timeTakenSec?: unknown } | null;
  const answers = asArray(body?.answers);
  if (answers.length === 0) return fail("Answers array is required", 400);
  try {
    const attempt = await prisma.assessmentAttempt.findFirst({
      where: { id: attemptId, userId: session.id, status: "in_progress" },
    });
    if (!attempt) return notFound("Test not found or already submitted.");

    const attemptMeta = asRecord(attempt.meta);
    let authoritative = asArray(attemptMeta["questions"]) as StoredQuestion[];
    if (authoritative.length === 0) {
      const ids = asArray(attemptMeta["questionIds"]).filter(
        (v): v is number => typeof v === "number" && Number.isSafeInteger(v),
      );
      if (ids.length > 0) {
        const rows = await prisma.aptitudeQuestion.findMany({ where: { id: { in: ids } } });
        const byId = new Map(rows.map((q) => [q.id, q]));
        authoritative = ids.flatMap((id) => {
          const q = byId.get(id);
          return q
            ? [
                {
                  id: q.id,
                  question: q.question,
                  options: q.options,
                  correctAnswer: q.correctAnswer,
                  explanation: q.explanation,
                  topic: q.topic,
                  subtopic: q.subtopic,
                  difficulty: q.difficulty,
                  category: q.category,
                },
              ]
            : [];
        });
      }
    }
    if (authoritative.length === 0) {
      return fail("This test session has expired. Please start a new test.", 409);
    }

    const submitted = new Map<string, unknown>();
    for (const a of answers) {
      const rec = asRecord(a);
      const key = rec["id"] ?? rec["questionId"];
      if (key === null || key === undefined || key === "") continue;
      submitted.set(String(key), rec["selectedAnswer"] ?? rec["selected"] ?? rec["answer"] ?? null);
    }

    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    const questionResults: Record<string, unknown>[] = [];
    const wrongAnswers: Record<string, unknown>[] = [];
    const topicStats = new Map<string, { attempted: number; correct: number }>();
    const isBlank = (v: unknown) =>
      v === null ||
      v === undefined ||
      ["", "null", "undefined", "skipped"].includes(String(v).trim().toLowerCase());

    for (const q of authoritative) {
      const optionsMap = normalizeOptions(q.options).map;
      const { letter: correctLetter, text: correctText } = resolveCorrectAnswer(q.correctAnswer, optionsMap);
      const raw = submitted.has(String(q.id)) ? submitted.get(String(q.id)) : null;
      const hasAnswer = !isBlank(raw);
      const isCorrect = hasAnswer ? gradeAnswer(raw, optionsMap, correctLetter, correctText) : false;
      if (!hasAnswer) unansweredCount += 1;
      else if (isCorrect) correctCount += 1;
      else {
        wrongCount += 1;
        wrongAnswers.push({
          questionId: q.id,
          question: q.question,
          selectedAnswer: String(raw),
          correctAnswer: correctLetter ?? correctText,
          correctAnswerText: correctText,
          explanation: typeof q.explanation === "string" ? q.explanation : null,
          topic: typeof q.topic === "string" ? q.topic : null,
        });
      }
      const topicKey = typeof q.topic === "string" && q.topic ? q.topic : "General";
      const stat = topicStats.get(topicKey) ?? { attempted: 0, correct: 0 };
      stat.attempted += 1;
      if (isCorrect) stat.correct += 1;
      topicStats.set(topicKey, stat);
      questionResults.push({
        questionId: q.id,
        index: questionResults.length,
        question: q.question,
        options: Object.values(optionsMap),
        userAnswer: hasAnswer ? String(raw) : null,
        userAnswerKey: hasAnswer ? resolveCorrectAnswer(String(raw), optionsMap).letter : null,
        correctAnswer: correctLetter ?? correctText,
        correctAnswerText: correctText,
        isCorrect,
        explanation: typeof q.explanation === "string" ? q.explanation : null,
        topic: typeof q.topic === "string" ? q.topic : null,
        subtopic: typeof q.subtopic === "string" ? q.subtopic : null,
        difficulty: typeof q.difficulty === "string" ? q.difficulty : null,
        category: typeof q.category === "string" ? q.category : null,
        wasUnanswered: !hasAnswer,
      });
    }

    const totalQuestions = authoritative.length;
    const attemptedQuestions = correctCount + wrongCount;
    const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const accuracy = attemptedQuestions > 0 ? Math.round((correctCount / attemptedQuestions) * 100) : 0;

    // Authoritative timing: the attempt records the time budget it was created
    // with, so a client cannot claim an arbitrary duration. `timeTakenSec` is
    // accepted but clamped to the recorded budget for timed attempts.
    const timeMode = typeof attemptMeta["timeMode"] === "string" ? (attemptMeta["timeMode"] as string) : null;
    const storedLimit = Number(attemptMeta["timeLimitSec"] ?? 0);
    const timeLimitSec = Number.isFinite(storedLimit) && storedLimit > 0 ? storedLimit : 0;
    const reportedSec = Math.max(0, typeof body?.timeTakenSec === "number" ? body.timeTakenSec : 0);
    const durationSec = timeLimitSec > 0 ? Math.min(reportedSec, timeLimitSec) : reportedSec;
    const outOfTime = timeLimitSec > 0 && reportedSec >= timeLimitSec;
    const durationMinutes = durationSec > 0 ? Math.max(1, Math.round(durationSec / 60)) : 0;
    const avgSecondsPerQuestion =
      totalQuestions > 0 ? Number((durationSec / totalQuestions).toFixed(1)) : 0;
    const paceRating =
      durationSec <= 0
        ? "Untimed"
        : avgSecondsPerQuestion < 35
          ? "Fast"
          : avgSecondsPerQuestion <= 85
            ? "Optimal"
            : "Deliberate";
    const xpEarned = correctCount * 10;
    const completedAt = new Date().toISOString();

    // Per-topic breakdown for the result screen (requirement: topic performance).
    const topicPerformance = Array.from(topicStats.entries())
      .map(([topic, stat]) => ({
        topic,
        totalQuestions: stat.attempted,
        correct: stat.correct,
        incorrect: stat.attempted - stat.correct,
        percentage: stat.attempted > 0 ? Math.round((stat.correct / stat.attempted) * 100) : 0,
      }))
      .sort((a, b) => b.percentage - a.percentage);

    await prisma.assessmentAttempt.updateMany({
      where: { id: attempt.id, userId: session.id },
      data: {
        score,
        accuracy,
        questions: totalQuestions,
        correct: correctCount,
        wrong: wrongCount,
        duration: durationMinutes,
        status: "completed",
        meta: {
          ...attemptMeta,
          mode: attemptMeta["mode"] ?? "mixed",
          subtopic: attemptMeta["subtopic"] ?? null,
          avgSecondsPerQuestion,
          paceRating,
          questionResults,
          wrongAnswers,
          topicPerformance,
          unansweredCount,
          timeTakenSec: durationSec,
          outOfTime,
          completedAt,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    let dashboard = { aptitudeScore: 0, testsCompleted: 0, consistencyScore: 0 };
    try {
      // ── Side-effect wave 1: XP ledger + balance, activity log, and the two
      //    reads that feed per-topic progress and the dashboard aggregates -
      //    all independent, one parallel wave (previously six+ strictly
      //    sequential round-trips).
      const [,, , progressRows, completedRead] = await Promise.all([
        xpEarned > 0
          ? prisma.xpEvent.create({
              data: {
                userId: session.id,
                type: "aptitude_test",
                amount: xpEarned,
                idempotencyKey: `aptitude:${attempt.id}`,
              },
            })
          : null,
        xpEarned > 0
          ? prisma.user.update({ where: { id: session.id }, data: { xp: { increment: xpEarned } } })
          : null,
        prisma.userActivity.create({
          data: {
            userId: session.id,
            type: "aptitude_test",
            detail: `Completed ${attempt.name} - ${correctCount}/${totalQuestions} correct`,
            module: "Aptitude",
            score,
            duration: durationMinutes > 0 ? `${durationMinutes} min` : null,
            status: "success",
          },
        }),
        prisma.aptitudeProgress.findMany({
          where: { userId: session.id, topic: { in: [...topicStats.keys()] } },
          select: { topic: true, questionsAttempted: true, questionsCorrect: true, bestScore: true },
        }),
        prisma.assessmentAttempt.findMany({
          where: { userId: session.id, type: "aptitude", status: "completed" },
          select: { score: true, accuracy: true },
          orderBy: { created_at: "desc" },
          take: 200,
        }),
      ]);
      // ── Wave 2: per-topic progress upserts in ONE parallel wave. The old
      //    loop made a findUnique + upsert round-trip PER TOPIC (N+1); the
      //    state each upsert needs was batch-read once above.
      await Promise.all(
        [...topicStats.entries()].map(([topicName, stat]) => {
          const existing = progressRows.find((r) => r.topic === topicName);
          return prisma.aptitudeProgress.upsert({
            where: { userId_topic: { userId: session.id, topic: topicName } },
            create: {
              userId: session.id,
              topic: topicName,
              category: attempt.topic ?? "overall",
              questionsAttempted: stat.attempted,
              questionsCorrect: stat.correct,
              bestScore: score,
              lastAttempt: new Date(),
            },
            update: {
              questionsAttempted: (existing?.questionsAttempted ?? 0) + stat.attempted,
              questionsCorrect: (existing?.questionsCorrect ?? 0) + stat.correct,
              bestScore: Math.max(existing?.bestScore ?? 0, score),
              lastAttempt: new Date(),
            },
          });
        }),
      );

      // ── Wave 3: performance aggregate (depends on the completed-read wave).
      const n = completedRead.length;
      const avgScore =
        n > 0 ? Math.round(completedRead.reduce((s, a) => s + (a.score ?? 0), 0) / n) : 0;
      const avgAccuracy =
        n > 0 ? Math.round(completedRead.reduce((s, a) => s + (a.accuracy ?? 0), 0) / n) : 0;
      await prisma.userPerformance.upsert({
        where: { userId: session.id },
        create: { userId: session.id, aptitudeScore: avgScore, consistencyScore: avgAccuracy },
        update: { aptitudeScore: avgScore, consistencyScore: avgAccuracy },
      });

      dashboard = { aptitudeScore: avgScore, testsCompleted: n, consistencyScore: avgAccuracy };

      // ── After the response: dashboard values above already come from the
      //    live reads, so the remaining syncs leave the critical path. The
      //    persisted performance row they consume is final by this point.
      after(async () => {
        try {
          // Synchronize career readiness score and purge caches for instant
          // UI update on the next navigation.
          await recalculateAndPersistCareerScore(session.id);
          safeRevalidatePaths(["/dashboard", "/aptitude", "/history"]);
        } catch { /* best-effort */ }

        // Achievements: this flow awards XP manually above (not through the
        // central awards hook), so badge evaluation runs explicitly here -
        // covering both test mode and practice mode completions.
        try {
          const { checkAndUnlockAchievements } = await import("@/lib/achievements");
          await checkAndUnlockAchievements(session.id);
        } catch { /* best-effort */ }

        // Automated milestone notification (fire-and-forget by design).
        try {
          const { notifyAptitudeMilestone } = await import("@/lib/notifications");
          void notifyAptitudeMilestone(session.id, {
            testName: attempt.name,
            score,
            accuracy,
            xpEarned,
          });
        } catch { /* best-effort notification */ }
      });
    } catch {
      /* stats/XP side-effects are best-effort; grading result is already persisted */
    }


    return ok({
      attemptId: attempt.id,
      userId: session.id,
      testName: attempt.name,
      mode: attemptMeta["mode"] ?? "mixed",
      topic: attempt.topic,
      subtopic: attemptMeta["subtopic"] ?? null,
      difficulty: attempt.difficulty,
      score,
      percentage: score,
      accuracy,
      totalQuestions,
      attemptedQuestions,
      correctCount,
      wrongCount,
      unansweredCount,
      xpEarned,
      wrongAnswers,
      questionResults,
      topicPerformance,
      passed: score >= 60,
      timeMode,
      timeLimitSec,
      outOfTime,
      timeTaken: durationSec,
      durationMinutes,
      avgSecondsPerQuestion,
      paceRating,
      completedAt,
      dashboard,
    });
  } catch (e) {
    return prismaError(e);
  }
}
