import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import type { AssessmentAttempt } from "@prisma/client";

export const runtime = "nodejs";

/** GET /api/aptitude/attempts/:id - full result report for a stored attempt (owner-scoped). */
function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

export function buildAttemptReview(attempt: AssessmentAttempt) {
  const meta = asRecord(attempt.meta);
  const questionResults = Array.isArray(meta["questionResults"]) ? meta["questionResults"] : [];
  const total = attempt.questions || 0;
  const correct = attempt.correct || 0;
  const wrong = attempt.wrong || 0;
  return {
    attempt: {
      id: attempt.id,
      name: attempt.name,
      topic: attempt.topic,
      difficulty: attempt.difficulty || "Medium",
      status: attempt.status,
      createdAt: attempt.created_at,
      completedAt: typeof meta["completedAt"] === "string" ? meta["completedAt"] : null,
    },
    summary: {
      totalQuestions: total,
      attemptedQuestions: correct + wrong,
      correctAnswers: correct,
      wrongAnswers: wrong,
      unansweredQuestions: Number.isFinite(meta["unansweredCount"])
        ? (meta["unansweredCount"] as number)
        : Math.max(0, total - correct - wrong),
      score: attempt.score || 0,
      percentage: attempt.score || 0,
      accuracy: attempt.accuracy || 0,
      timeTakenSec: typeof meta["timeTakenSec"] === "number" ? meta["timeTakenSec"] : 0,
      durationMinutes: attempt.duration || 0,
      passed: (attempt.score || 0) >= 60,
    },
    questionResults,
    wrongAnswers: Array.isArray(meta["wrongAnswers"]) ? meta["wrongAnswers"] : [],
    canReview: questionResults.length > 0,
  };
}

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Attempt not found");
  try {
    const attempt = await prisma.assessmentAttempt.findFirst({
      where: { id, userId: session.id, type: "aptitude" },
    });
    if (!attempt) return notFound("Attempt not found");
    return ok(buildAttemptReview(attempt));
  } catch (e) {
    return prismaError(e);
  }
}
