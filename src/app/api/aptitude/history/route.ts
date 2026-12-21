import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** GET /api/aptitude/history - user's aptitude test history + summary. */
interface AttemptRow {
  status: string;
  questions: number;
  correct: number;
  wrong: number;
  score: number;
  created_at: Date;
}

function historySummary(attempts: AttemptRow[]) {
  const completed = attempts.filter((a) => a.status === "completed");
  const totalQuestions = attempts.reduce((sum, a) => sum + (a.questions || 0), 0);
  const correctAnswers = attempts.reduce((sum, a) => sum + (a.correct || 0), 0);
  const wrongAnswers = attempts.reduce((sum, a) => sum + (a.wrong || 0), 0);
  const scoreOf = (a: AttemptRow) => Number(a.score) || 0;
  return {
    totalAttempts: attempts.length,
    completedAttempts: completed.length,
    totalQuestions,
    attemptedQuestions: correctAnswers + wrongAnswers,
    correctAnswers,
    wrongAnswers,
    unansweredQuestions: Math.max(0, totalQuestions - correctAnswers - wrongAnswers),
    averageScore:
      completed.length > 0
        ? Math.round(completed.reduce((sum, a) => sum + scoreOf(a), 0) / completed.length)
        : 0,
    bestScore: completed.length > 0 ? Math.max(...completed.map(scoreOf)) : 0,
    lastAttempt: attempts[0]?.created_at || null,
  };
}

function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const url = new URL(req.url);
  const parsedLimit = parseInt(url.searchParams.get("limit") ?? "20", 10);
  const limit = Math.min(Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 20, 1), 100);
  try {
    const attempts = await prisma.assessmentAttempt.findMany({
      where: { userId: session.id, type: "aptitude" },
      orderBy: { created_at: "desc" },
      take: limit,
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
        meta: true,
      },
    });
    return ok({
      history: attempts.map((a) => {
        const meta = asRecord(a.meta);
        const total = a.questions || 0;
        const correct = a.correct || 0;
        const wrong = a.wrong || 0;
        const attempted = correct + wrong;
        const results = Array.isArray(meta["questionResults"]) ? meta["questionResults"] : [];
        return {
          id: a.id,
          name: a.name,
          topic: a.topic,
          difficulty: a.difficulty || "Medium",
          date: typeof meta["completedAt"] === "string" ? meta["completedAt"] : a.created_at,
          createdAt: a.created_at,
          totalQuestions: total,
          questions: total,
          attemptedQuestions: attempted,
          unansweredQuestions: Math.max(0, total - attempted),
          correctAnswers: correct,
          correct,
          wrongAnswers: wrong,
          wrong,
          score: a.score || 0,
          percentage: a.score || 0,
          accuracy: a.accuracy || 0,
          duration: a.duration || 0,
          timeTaken: typeof meta["timeTakenSec"] === "number" ? meta["timeTakenSec"] : 0,
          status: a.status,
          passed: (a.score || 0) >= 60,
          canReview: results.length > 0,
          // Practice metadata: "MIXED" | "INDIVIDUAL", the category for
          // INDIVIDUAL attempts, and the exact topics that were sampled.
          mode: typeof meta["mode"] === "string" ? meta["mode"] : null,
          category: typeof meta["category"] === "string" ? meta["category"] : null,
          topics: Array.isArray(meta["topics"]) ? (meta["topics"] as unknown[]).map(String) : [],
        };
      }),
      summary: historySummary(attempts),
    });
  } catch (e) {
    return prismaError(e);
  }
}
