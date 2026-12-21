import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** The three headline categories every aptitude question rolls up into. */
const APTITUDE_CATEGORIES = ["Quantitative Aptitude", "Logical Reasoning", "Verbal Ability"] as const;

/**
 * Normalize a raw category/topic label ("Quantitative", "verbal_ability",
 * "Logical Reasoning", …) to one of the three headline categories. Returns
 * null for anything that cannot be attributed (filtered out downstream).
 */
function normalizeAptitudeCategory(raw: unknown): string | null {
  const value = typeof raw === "string" ? raw.trim() : "";
  if (!value) return null;
  const lower = value.toLowerCase();
  if (lower.includes("quant")) return "Quantitative Aptitude";
  if (lower.includes("logic")) return "Logical Reasoning";
  if (lower.includes("verbal")) return "Verbal Ability";
  return null;
}

function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

/** GET /api/aptitude/analytics - aggregate aptitude analytics for the user. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    // Concurrently fetch attempt records, accumulated per-topic progress and
    // the bounded meta reads used for category aggregation. Bounded and
    // explicitly projected: `meta` holds the stored answer key for each
    // attempt, so it must never reach the client. Only scalar summary columns
    // (plus the two meta consumers below) are selected.
    const [attempts, progress, metaRows] = await Promise.all([
      prisma.assessmentAttempt.findMany({
        where: { userId: session.id, type: "aptitude" },
        orderBy: { created_at: "desc" },
        take: 200,
        select: {
          id: true,
          name: true,
          topic: true,
          difficulty: true,
          score: true,
          accuracy: true,
          questions: true,
          correct: true,
          wrong: true,
          duration: true,
          status: true,
          created_at: true,
        },
      }),
      prisma.aptitudeProgress.findMany({
        where: { userId: session.id },
        orderBy: { questionsAttempted: "desc" },
        take: 12,
        select: {
          topic: true,
          category: true,
          questionsAttempted: true,
          questionsCorrect: true,
          bestScore: true,
          lastAttempt: true,
        },
      }),
      prisma.assessmentAttempt.findMany({
        where: { userId: session.id, type: "aptitude", status: "completed" },
        orderBy: { created_at: "desc" },
        take: 50,
        select: { id: true, topic: true, meta: true },
      }),
    ]);
    const totalTests = attempts.length;
    const completed = attempts.filter((a) => a.status === "completed");
    const completedTests = completed.length;
    const averageScore =
      completedTests > 0 ? Math.round(completed.reduce((sum, a) => sum + (a.score || 0), 0) / completedTests) : 0;
    const bestScore = completedTests > 0 ? Math.max(...completed.map((a) => a.score || 0)) : 0;
    const totalQuestions = completed.reduce((sum, a) => sum + (a.questions || 0), 0);
    const correctAnswers = completed.reduce((sum, a) => sum + (a.correct || 0), 0);
    const wrongAnswers = completed.reduce((sum, a) => sum + (a.wrong || 0), 0);
    const attemptedQuestions = correctAnswers + wrongAnswers;
    const accuracy =
      completedTests > 0 ? Math.round(completed.reduce((sum, a) => sum + (a.accuracy || 0), 0) / completedTests) : 0;
    const lastAttempt = attempts[0]?.created_at || null;
    const topicPerformance = progress
      .filter((p) => p.questionsAttempted > 0)
      .map((p) => ({
        topic: p.topic,
        category: p.category,
        questionsAttempted: p.questionsAttempted,
        correct: p.questionsCorrect,
        incorrect: Math.max(0, p.questionsAttempted - p.questionsCorrect),
        accuracy: p.questionsAttempted > 0 ? Math.round((p.questionsCorrect / p.questionsAttempted) * 100) : 0,
        bestScore: p.bestScore,
        lastAttempt: p.lastAttempt,
      }));

    // ── Category Test Breakdown ─────────────────────────────────────────
    // Aggregated from the authoritative per-question results the submit route
    // wrote to `meta.questionResults[].category`. Questions without a
    // mappable category fall back to the attempt-level category, and anything
    // still unmappable is skipped rather than guessed.
    interface CategoryTally {
      testIds: Set<number>;
      questions: number;
      correct: number;
      wrong: number;
      unanswered: number;
    }
    const tally = new Map<string, CategoryTally>(
      APTITUDE_CATEGORIES.map((c) => [c, { testIds: new Set<number>(), questions: 0, correct: 0, wrong: 0, unanswered: 0 }]),
    );
    for (const row of metaRows ?? []) {
      const meta = asRecord(row.meta);
      const attemptCategory = normalizeAptitudeCategory(meta.category ?? row.topic);
      for (const qr of asArray(meta.questionResults)) {
        const rec = asRecord(qr);
        const category = normalizeAptitudeCategory(rec.category) ?? attemptCategory;
        if (!category) continue;
        const t = tally.get(category);
        if (!t) continue;
        t.questions += 1;
        t.testIds.add(row.id);
        if (rec.wasUnanswered === true) t.unanswered += 1;
        else if (rec.isCorrect === true) t.correct += 1;
        else t.wrong += 1;
      }
    }
    const categoryBreakdown = APTITUDE_CATEGORIES.map((category) => {
      const t: CategoryTally = tally.get(category) ?? {
        testIds: new Set<number>(),
        questions: 0,
        correct: 0,
        wrong: 0,
        unanswered: 0,
      };
      const attempted = t.correct + t.wrong;
      return {
        category,
        testsCompleted: t.testIds.size,
        questions: t.questions,
        correct: t.correct,
        wrong: t.wrong,
        unanswered: t.unanswered,
        accuracy: attempted > 0 ? Math.round((t.correct / attempted) * 100) : 0,
      };
    });

    const totalDurationMinutes = completed.reduce((sum, a) => sum + (a.duration || 0), 0);
    const avgDurationMinutes = completedTests > 0 ? Math.round(totalDurationMinutes / completedTests) : 0;
    const avgSecondsPerQuestion =
      attemptedQuestions > 0 ? Math.round((totalDurationMinutes * 60) / attemptedQuestions) : 0;
    const paceRating =
      avgSecondsPerQuestion <= 0
        ? "Untimed"
        : avgSecondsPerQuestion < 35
          ? "Fast"
          : avgSecondsPerQuestion <= 85
            ? "Optimal"
            : "Deliberate";

    // ── Performance Trend: sequential marks out of 30 ────────────────────
    // One entry per completed 30-question (Individual Topic) attempt, in
    // chronological order. Marks are the absolute correct count (the `score`
    // column stores a percentage and must not be reused as marks).
    const trendAttempts = completed
      .filter((a) => (a.questions || 0) === 30)
      .slice(0, 12)
      .reverse();
    const performanceTrend = trendAttempts.map((a, i) => ({
      test: `Test ${i + 1}`,
      value: Math.max(0, Math.min(30, a.correct || 0)),
    }));

    return ok({
      totalTests,
      completedTests,
      averageScore,
      bestScore,
      totalQuestions,
      attemptedQuestions,
      correctAnswers,
      wrongAnswers,
      unansweredQuestions: Math.max(0, totalQuestions - attemptedQuestions),
      accuracy,
      lastAttempt,
      topicPerformance,
      speedMetrics: {
        totalDurationMinutes,
        avgDurationMinutes,
        avgSecondsPerQuestion,
        paceRating,
      },
      categoryBreakdown,
      performanceTrend,
      recentTests: attempts.slice(0, 10),
    });
  } catch (e) {
    return prismaError(e);
  }
}
