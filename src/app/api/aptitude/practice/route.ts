import { z } from "zod";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import type { Prisma } from "@prisma/client";
import {
  selectMixedQuestions,
  selectIndividualQuestions,
} from "@/lib/aptitude-pool.server";
import {
  dbDifficultyAliases,
  isUiDifficulty,
  toClientQuestion,
  toStoredQuestion,
  MIXED_QUESTIONS,
  INDIVIDUAL_QUESTIONS,
  type SelectResult,
} from "@/lib/aptitude-pool";
import { getOrLoad, CACHE_TTL } from "@/lib/cache";

/** Strict start-payload schema: Mixed or Individual mode, UI difficulty, topics.
 * Unknown keys are stripped (legacy clients may send auxiliary fields);
 * provided fields are strictly validated. Absent mode defaults to MIXED and
 * absent difficulty to "medium", matching the pre-validation contract. */
const PracticeStartSchema = z.object({
  mode: z.preprocess(
    (v) => (typeof v === "string" ? v.toUpperCase().trim() : v),
    z.enum(["MIXED", "INDIVIDUAL"]).optional(),
  ),
  category: z.string().trim().min(1).max(120).optional(),
  topics: z.array(z.string().trim().min(1).max(120)).max(100).optional().transform((v) => {
    const clean = v?.filter((t) => t !== "");
    return clean && clean.length > 0 ? clean : undefined;
  }),
  /** Selected subtopic names (Individual mode); matched against topic OR subtopic. */
  subtopics: z.array(z.string().trim().min(1).max(120)).max(100).optional().transform((v) => {
    const clean = v?.filter((t) => t !== "");
    return clean && clean.length > 0 ? clean : undefined;
  }),
  difficulty: z.string().refine((v) => isUiDifficulty(v), {
    message: "Difficulty must be one of: easy, medium, hard, mixed.",
  }).optional(),
  /** Per-question timing mode the UI chooses: 30s, 60s, or untimed. */
  timeMode: z.enum(["s30", "s60", "untimed"]).optional(),
});

/** Seconds per question implied by a time mode. */
const PER_QUESTION_SECONDS: Record<string, number> = { s30: 30, s60: 60, untimed: 0 };

export const runtime = "nodejs";

/**
 * POST /api/aptitude/practice - start an Aptitude Practice test.
 *
 * Two modes:
 *
 * 1) MIXED (mode="MIXED"):
 *    Body: { mode: "MIXED", difficulty: "easy"|"medium"|"hard"|"mixed" }
 *    Returns exactly 50 questions: 20 Quantitative + 15 Logical + 15 Verbal.
 *
 * 2) INDIVIDUAL (mode="INDIVIDUAL"):
 *    Body: {
 *      mode: "INDIVIDUAL",
 *      category: "Quantitative" | "Logical Reasoning" | "Verbal Ability",
 *      topics?: string[],          // selected topic names (omitted = all topics in category)
 *      difficulty: "easy"|"medium"|"hard"|"mixed"
 *    }
 *    Returns exactly 30 questions from the selected category + topics, evenly
 *    distributed across selected topics.
 *
 * The server picks questions at random from the database (ORDER BY random()),
 * creates the attempt, and returns the questions WITHOUT the answer key.
 * Grading happens in /submit against the stored set.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  const rawBody = (await req.json().catch(() => null)) as unknown;
  const parsed = PracticeStartSchema.safeParse(rawBody);
  if (!parsed.success) {
    return fail(`Invalid start payload: ${parsed.error.issues[0]?.message ?? "mode must be MIXED or INDIVIDUAL."}`, 400);
  }
  const mode = parsed.data.mode ?? "MIXED";
  const rawDifficulty = parsed.data.difficulty ?? "medium";
  const category = parsed.data.category;
  const topics = parsed.data.topics;
  const subtopics = parsed.data.subtopics;
  const timeMode = parsed.data.timeMode ?? "untimed";

  if (mode === "INDIVIDUAL" && !category) {
    return fail("Please select a category for Individual Topic mode.", 400);
  }

  const uiDifficulty = rawDifficulty.toLowerCase();
  const aliases = dbDifficultyAliases(uiDifficulty);

  // Topic + subtopic selections are one filter set: the pool matches every name
  // against BOTH the `topic` and `subtopic` columns, so a mixed individual
  // selection (topics, subtopics, or both) resolves against the real bank.
  const selectionTopics =
    [...(topics ?? []), ...(subtopics ?? [])].length > 0
      ? [...(topics ?? []), ...(subtopics ?? [])]
      : undefined;

  try {
    let result: SelectResult;
    let scopeLabel: string;
    let usedTopics: string[] | undefined;
    let testName: string;
    let attemptTopic: string;

    if (mode === "MIXED") {
      // ───── Mixed Practice Mode: 50 questions (20Q + 15L + 15V) ─────
      result = await selectMixedQuestions({
        total: MIXED_QUESTIONS,
        dbDifficultyAliases: aliases,
      });
      scopeLabel = `Mixed Practice (${uiDifficulty})`;
      usedTopics = undefined;
      testName = `Aptitude Practice: Mixed (50 Questions, ${uiDifficulty.charAt(0).toUpperCase() + uiDifficulty.slice(1)})`;
      attemptTopic = "General";
    } else {
      // ───── Individual Topic Mode: 30 questions ─────
      const limit = INDIVIDUAL_QUESTIONS;
      const resolvedCategory = category!.trim();

      // When no specific topics chosen, resolve all topics under the category
      // from the catalog so we can report which topics were used.
      let allCategoryTopics: string[] | null = null;
      if (!topics || topics.length === 0) {
        const catTopics = await prisma.aptitudeTopic.findMany({
          where: {
            category: { name: { equals: resolvedCategory, mode: "insensitive" } },
          },
          select: { name: true },
          orderBy: { name: "asc" },
        });
        allCategoryTopics = catTopics.map((t) => t.name);
      }
      usedTopics = allCategoryTopics ?? selectionTopics ?? [];

      result = await selectIndividualQuestions({
        category: resolvedCategory,
        topics: selectionTopics,
        dbDifficultyAliases: aliases,
        limit,
      });

      scopeLabel = `Individual: ${resolvedCategory} (${usedTopics.length} topics, ${uiDifficulty})`;
      testName = `Aptitude Practice: ${resolvedCategory} (30 Questions, ${uiDifficulty.charAt(0).toUpperCase() + uiDifficulty.slice(1)})`;
      attemptTopic = resolvedCategory;
    }

    if (!result.ok) {
      return fail(
        `Not enough questions are currently available for ${scopeLabel} ` +
          `(${result.available} available, ${result.requested} required). ` +
          "Ask an administrator to replenish the question bank.",
        409,
        { insufficientBank: true, difficulty: rawDifficulty, available: result.available, mode },
      );
    }

    const rows = result.rows;
    const stored = rows.map(toStoredQuestion);
    const questions = rows.map(toClientQuestion);

    // Authoritative time budget: per-question seconds x drawn question count.
    // Persisted on the attempt so the submit route can clamp the reported
    // duration server-side.
    const perQuestionSec = PER_QUESTION_SECONDS[timeMode] ?? 0;
    const timeLimitSec = perQuestionSec > 0 ? stored.length * perQuestionSec : 0;

    const attempt = await prisma.assessmentAttempt.create({
      data: {
        userId: session.id,
        type: "aptitude",
        name: testName,
        topic: attemptTopic,
        difficulty: uiDifficulty,
        score: 0,
        accuracy: 0,
        questions: stored.length,
        correct: 0,
        wrong: 0,
        status: "in_progress",
        meta: {
          mode,
          category,
          topics: usedTopics,
          difficulty: uiDifficulty,
          timeMode,
          timeLimitSec,
          availableInPool: result.available,
          questionIds: stored.map((q) => q.id),
          questions: stored,
          questionBank: {
            totalValid: result.available,
            source: "database",
          },
        } as unknown as Prisma.InputJsonValue,
      },
      select: { id: true },
    });

    return ok({
      testId: attempt.id,
      mode,
      difficulty: uiDifficulty,
      difficultyLabel: rawDifficulty.charAt(0).toUpperCase() + rawDifficulty.slice(1),
      category,
      topics: usedTopics,
      timeMode,
      timeLimitSec,
      timeLimit: timeLimitSec,
      totalQuestions: questions.length,
      availableInPool: result.available,
      questionBank: {
        totalValid: result.available,
        source: "database",
      },
      questions,
    });
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * GET /api/aptitude/practice - configuration metadata and topic catalog.
 *
 * Returns the 3 aptitude categories with their topics (for Individual mode
 * topic listing) and per-difficulty question availability.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    // The catalog + availability spread is user-independent admin-curated
    // data: one process-local read on repeat (<2ms), invalidated by admin
    // content writes and by TTL. Bounds staleness at CACHE_TTL.aptitude.
    const config = await getOrLoad("rs:apt:practice-config", CACHE_TTL.aptitude, async () => {
      const [counts, topicCategories] = await Promise.all([
        prisma.$queryRaw<{ difficulty: string; n: bigint }[]>`
          SELECT difficulty, count(*) AS n
          FROM aptitude_questions
          WHERE status = 'active'
          GROUP BY difficulty
        `,
        prisma.aptitudeTopicCategory.findMany({
          include: {
            topics: {
              include: { levels: true },
              orderBy: { name: "asc" },
            },
          },
          orderBy: { name: "asc" },
        }),
      ]);

      const difficultyCounts: Record<string, number> = {};
      let totalActive = 0;
      if (counts.length > 0) {
        for (const r of counts) {
          const cnt = Number(r.n);
          difficultyCounts[String(r.difficulty)] = cnt;
          totalActive += cnt;
        }
      } else {
        const activeQs = await prisma.aptitudeQuestion.findMany({
          where: { status: "active" },
          select: { difficulty: true },
        });
        for (const q of activeQs) {
          const key = String(q.difficulty || "Medium");
          difficultyCounts[key] = (difficultyCounts[key] ?? 0) + 1;
          totalActive += 1;
        }
      }

      // Normalize category names for the frontend: map DB category values to
      // the 3 main aptitude categories.
      const mainCategories = [
        { id: "quantitative_aptitude", name: "Quantitative Aptitude", dbNames: ["quantitative_aptitude", "quantitative", "quant"] },
        { id: "logical_reasoning", name: "Logical Reasoning", dbNames: ["logical_reasoning", "logical reasoning", "logic"] },
        { id: "verbal_ability", name: "Verbal Ability", dbNames: ["verbal_ability", "verbal ability", "verbal"] },
      ];

      const categories = mainCategories.map((mc) => {
        // Find matching catalog category (case-insensitive).
        const catalogCat = topicCategories.find((c) =>
          mc.dbNames.some((dbn) => c.name.toLowerCase() === dbn.toLowerCase()),
        );
        const topics = (catalogCat?.topics ?? []).map((t) => ({
          id: t.id,
          name: t.name,
          subtopics: t.levels.flatMap((l) => (Array.isArray(l.subtopics) ? l.subtopics : [])),
        }));
        return {
          id: mc.id,
          name: mc.name,
          topics,
        };
      });

      return {
        questionsPerMixedTest: MIXED_QUESTIONS,
        questionsPerIndividualTest: INDIVIDUAL_QUESTIONS,
        difficulties: [
          { id: "easy", label: "Easy", available: difficultyCounts["Easy"] ?? difficultyCounts["Basic"] ?? 0 },
          { id: "medium", label: "Medium", available: difficultyCounts["Medium"] ?? difficultyCounts["Intermediate"] ?? 0 },
          { id: "hard", label: "Hard", available: difficultyCounts["Hard"] ?? difficultyCounts["Advanced"] ?? 0 },
          { id: "mixed", label: "Mixed", available: totalActive },
        ],
        categories,
      };
    });

    return ok(config);
  } catch (e) {
    return prismaError(e);
  }
}
