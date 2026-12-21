import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import type { Prisma } from "@prisma/client";
import { selectIndividualQuestions } from "@/lib/aptitude-pool.server";
import { dbDifficultyAliases, toClientQuestion, toStoredQuestion } from "@/lib/aptitude-pool";

export const runtime = "nodejs";

/** GET /api/aptitude/tests/:categorySlug - questions for a category (DB-driven).
 *  The folder param is named `id` to match the sibling `/submit` route, but
 *  this endpoint receives a CATEGORY SLUG (quant, logical, sql, ...). */
const CATEGORY_MAP: Record<string, { topic: string; category: string }> = {
  quant: { topic: "Quantitative", category: "Quantitative Aptitude" },
  logical: { topic: "Logical", category: "Logical Reasoning" },
  verbal: { topic: "Verbal", category: "Verbal Ability" },
  di: { topic: "Data Interpretation", category: "Data Interpretation" },
  sql: { topic: "SQL", category: "SQL & Databases" },
};

export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const rl = rateLimit.general(req);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const { id: categorySlug } = await ctx.params;
  const url = new URL(req.url);
  const difficulty = url.searchParams.get("difficulty");
  const topic = url.searchParams.get("topic");
  const parsedLimit = parseInt(url.searchParams.get("limit") ?? "10", 10);
  const maxQuestions = Math.min(Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 10, 1), 100);
  const categoryInfo = CATEGORY_MAP[categorySlug] ?? { topic: categorySlug, category: categorySlug };
  const session = await getSessionUser(req).catch(() => null);
  // Per-question timing mode for this flow: 1 minute per question (the
  // category quick-start UI). The client reads `timeLimitSec`.
  const timeMode = "s60" as const;
  const perQuestionSec = 60;

  try {
    // The question pool is the source of truth; the CATEGORY_MAP below supplies
    // the display name (the retired aptitude_tests catalog added nothing else).
    const categoryName = categoryInfo.category;

    // Server-side random selection instead of loading the whole pool and
    // shuffling in Node.
    const aliases = difficulty ? dbDifficultyAliases(difficulty) : [];
    const selected = await selectIndividualQuestions({
      category: categoryInfo.category,
      topics: topic ? [topic] : undefined,
      dbDifficultyAliases: aliases,
      limit: maxQuestions,
    });

    if (!selected.ok) {
      return notFound(`No questions found for category "${categorySlug}"`);
    }

    const rows = selected.rows;
    const stored = rows.map(toStoredQuestion);
    const questions = rows.map(toClientQuestion);

    let testId: number | null = null;
    if (session) {
      const attempt = await prisma.assessmentAttempt.create({
        data: {
          userId: session.id,
          type: "aptitude",
          name: categoryName,
          topic: topic ?? "General",
          difficulty: difficulty ?? "Medium",
          score: 0,
          accuracy: 0,
          questions: stored.length,
          correct: 0,
          wrong: 0,
          status: "in_progress",
          meta: {
            mode: "category",
            category: categorySlug,
            categoryName,
            timeMode,
            timeLimitSec: stored.length * perQuestionSec,
            questionIds: stored.map((q) => q.id),
            questions: stored,
          } as unknown as Prisma.InputJsonValue,
        },
      });
      testId = attempt.id;
    }

    const totalQuestions = questions.length;
    const timeLimitSec = totalQuestions * perQuestionSec;

    return ok({
      testId,
      category: categorySlug,
      categoryName,
      totalQuestions,
      availableInPool: selected.available,
      timeLimitSec,
      // Legacy key kept so older clients that read `timeLimit` stay timed.
      timeLimit: timeLimitSec,
      timeMode,
      questions,
    });
  } catch (e) {
    return prismaError(e);
  }
}
