/**
 * Shared aptitude question-pool selection (server-only).
 *
 * These functions depend on Prisma and must only be imported from server-side
 * code (API routes, Server Components). Client Components must import from
 * `@/lib/aptitude-pool` instead.
 *
 * Performance note: selection is done IN THE DATABASE with `ORDER BY random()`
 * over a bounded id projection, so only the ids cross the wire first and only
 * the final full rows are ever hydrated.
 */

import "server-only";

import { prisma } from "@/server/db";
import { Prisma } from "@prisma/client";
import {
  MIXED_QUESTIONS,
  INDIVIDUAL_QUESTIONS,
  MIXED_CATEGORY_DISTRIBUTION,
  type PoolRow,
  type SelectResult,
  isUsableQuestion,
  shuffle,
  toStoredQuestion,
} from "@/lib/aptitude-pool";

// Re-define base conditions here since they use Prisma.Sql (server-only).
function baseUsabilityConditions(): Prisma.Sql[] {
  return [
    Prisma.sql`q.status = 'active'`,
    Prisma.sql`q.question IS NOT NULL AND length(trim(q.question)) > 0`,
    Prisma.sql`q.correct_answer IS NOT NULL AND length(trim(q.correct_answer)) > 0`,
  ];
}

function difficultyConditions(
  base: Prisma.Sql[],
  aliases: string[],
): Prisma.Sql[] {
  if (aliases.length === 0) return base;
  const diffConds = aliases.map((d) => Prisma.sql`LOWER(q.difficulty) = LOWER(${d})`);
  return [...base, Prisma.join(diffConds, " OR ")];
}

/**
 * Category filter for aptitude_questions.category.
 *
 * The question bank stores the three categories under slightly different
 * labels from every selector surface ("Quantitative" vs the topic-catalog's
 * "quantitative_aptitude" vs the display name "Quantitative Aptitude"), so an
 * exact `LOWER(order) =` match silently returns 0 rows and the fallback chain
 * degrades to "any category". Fuzzy ILIKE patterns match the DB vocabulary
 * deterministically; unknown labels fall back to exact-insensitive equality.
 */
function categoryCondition(category: string): Prisma.Sql {
  const key = category.toLowerCase().replace(/[_-]+/g, " ").trim();
  if (key.includes("quant")) return Prisma.sql`q.category ILIKE ${"%" + "quant" + "%"}`;
  if (key.includes("logic")) return Prisma.sql`q.category ILIKE ${"%" + "logic" + "%"}`;
  if (key.includes("verbal")) return Prisma.sql`q.category ILIKE ${"%" + "verbal" + "%"}`;
  return Prisma.sql`LOWER(q.category) = LOWER(${category})`;
}

/** Topic list condition (topic OR subtopic names), or null when none given. */
function topicsCondition(topics?: string[] | null): Prisma.Sql | null {
  if (!topics || topics.length === 0) return null;
  const placeholders = topics.map((t) => Prisma.sql`${t}`);
  const topicMatch = Prisma.sql`q.topic IN (${Prisma.join(placeholders, ", ")})`;
  const subtopicMatch = Prisma.sql`q.subtopic IS NOT NULL AND q.subtopic IN (${Prisma.join(placeholders, ", ")})`;
  return Prisma.sql`(${topicMatch} OR ${subtopicMatch})`;
}

/**
 * Compose `condition AND q.id NOT IN (...)`, tolerating an empty id list.
 *
 * The previous code interpolated `Prisma.empty` (or an " AND …"-prefixed
 * fragment) through `Prisma.join`, producing `… AND ORDER BY` /
 * `… AND AND q.id …` → Postgres 42601 "syntax error at or near ORDER",
 * a guaranteed 500 on every top-up that followed an empty candidate draw.
 */
function withIdExclusion(condition: Prisma.Sql, ids: number[]): Prisma.Sql {
  if (ids.length === 0) return condition;
  const placeholders = ids.map((id) => Prisma.sql`${id}`);
  return Prisma.join(
    [condition, Prisma.sql`q.id NOT IN (${Prisma.join(placeholders, ", ")})`],
    " AND ",
  );
}

/** Count active usable questions matching a where clause (single query). */
async function countUsable(whereSql: Prisma.Sql): Promise<number> {
  const rows = await prisma.$queryRaw<{ n: number }[]>`
    SELECT count(*)::int AS n FROM aptitude_questions q WHERE ${whereSql}
  `;
  return Number(rows[0]?.n ?? 0);
}

/** Fetch a page of candidate question ids, randomly ordered. */
async function pickCandidateIds(whereSql: Prisma.Sql, limit: number): Promise<number[]> {
  const picked = await prisma.$queryRaw<{ id: number }[]>`
    SELECT q.id FROM aptitude_questions q
    WHERE ${whereSql}
    ORDER BY random()
    LIMIT ${limit}
  `;
  return picked.map((r) => Number(r.id));
}

/** Hydrate full rows for a set of ids, preserve input order, filter usable. */
async function hydrateRows(ids: number[]): Promise<PoolRow[]> {
  if (ids.length === 0) return [];
  const full = await prisma.aptitudeQuestion.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      question: true,
      options: true,
      correctAnswer: true,
      explanation: true,
      topic: true,
      subtopic: true,
      difficulty: true,
      category: true,
    } as const,
  });
  const byId = new Map(full.map((r) => [r.id, r]));
  return ids
    .map((id) => byId.get(id))
    .filter((r): r is NonNullable<typeof r> => Boolean(r));
}

// ─── Mixed mode: 50 questions (20 Quant + 15 Logical + 15 Verbal) ────────────

/**
 * Mixed Practice Mode: draw a fixed number of questions from each category in
 * parallel, combine, shuffle, and return exactly `total` questions.
 *
 * Latency notes (all queries in ONE parallel wave instead of a waterfall):
 *  - The overall availability count and the three per-category id draws are
 *    all independent Postgres round-trips, so they run under one
 *    `Promise.all` - one network RTT instead of up to eight sequential ones.
 *  - The old per-category count only clamped the draw limit; Postgres
 *    `LIMIT` already clamps to the real row count, so the per-category
 *    counts are gone with zero change in selected content.
 *
 * Fallback: if the combined draw is short of `total`, top up from the general
 * pool (same difficulty, any category).
 */
export async function selectMixedQuestions(
  opts: {
    total?: number;
    dbDifficultyAliases: string[];
  },
): Promise<SelectResult> {
  const { total = MIXED_QUESTIONS, dbDifficultyAliases } = opts;

  const base = baseUsabilityConditions();
  const withDiff = difficultyConditions(base, dbDifficultyAliases);
  const whereSql = Prisma.join(withDiff, " AND ");

  const [available, ...perCategoryIds] = await Promise.all([
    countUsable(whereSql),
    ...MIXED_CATEGORY_DISTRIBUTION.map(({ categoryPattern, count: catCount }) =>
      pickCandidateIds(
        Prisma.join([...withDiff, Prisma.sql`q.category ILIKE ${categoryPattern}`], " AND "),
        catCount + 4,
      ),
    ),
  ]);

  const candidateIds: number[] = [];
  for (const ids of perCategoryIds) {
    candidateIds.push(...ids);
  }

  const uniqueIds = Array.from(new Set(candidateIds));
  const rows = await hydrateRows(uniqueIds);
  const usable = rows.filter(isUsableQuestion);

  if (usable.length >= total) {
    const chosen = shuffle(usable).slice(0, total);
    return {
      ok: true,
      rows: chosen,
      questions: chosen.map((r, i) => toStoredQuestion(r, i)),
      available,
      totalAvailable: available,
      requested: total,
      fallbackUsed: false,
    };
  }

  // Top-up from the general pool (same difficulty, any category).
  const remaining = total - usable.length;
  const topUpWhere = withIdExclusion(whereSql, uniqueIds);
  const topUpIds = await pickCandidateIds(topUpWhere, remaining + 10);
  const topUpRows = await hydrateRows(topUpIds);
  for (const row of topUpRows) {
    if (usable.length >= total) break;
    if (isUsableQuestion(row)) usable.push(row);
  }

  if (usable.length >= total) {
    const chosen = shuffle(usable).slice(0, total);
    return {
      ok: true,
      rows: chosen,
      questions: chosen.map((r, i) => toStoredQuestion(r, i)),
      available,
      totalAvailable: available,
      requested: total,
      fallbackUsed: true,
    };
  }

  return {
    ok: false,
    available,
    totalAvailable: available,
    requested: total,
    rows: [],
    questions: [],
    fallbackUsed: true,
  };
}

// ─── Individual mode: 30 questions from category + topics + difficulty ───────

/**
 * Individual Topic Mode: draw `limit` questions filtered by category, optional
 * topic list, and difficulty. Questions are evenly distributed across selected
 * topics.
 *
 * Fallback chain (tried in order until the required count is met):
 *   1. category + topics + difficulty
 *   2. category + topics (no difficulty filter)
 *   3. category + difficulty (all topics in category)
 *   4. category only (no difficulty, all topics)
 *   5. difficulty only (any category)
 *   6. no filters at all
 */
export async function selectIndividualQuestions(
  opts: {
    category?: string | null;
    topics?: string[] | null;
    dbDifficultyAliases: string[];
    limit?: number;
  },
): Promise<SelectResult> {
  const { category, topics, dbDifficultyAliases, limit = INDIVIDUAL_QUESTIONS } = opts;

  const base = baseUsabilityConditions();

  /**
   * Fallback filter chain, tried in order: (1) category + topics + difficulty,
   * (2) category + topics, (3) category + difficulty, (4) category, (5)
   * difficulty any-category, (6) unfiltered. All six availability counts run
   * in ONE parallel wave (≈1 network RTT) and the same-config choice used by
   * the previous sequential loop is kept: the first configuration, in fallback
   * order, whose count is positive.
   */
  const configs: Array<{
    conditions: (base: Prisma.Sql[]) => Prisma.Sql[];
  }> = [
    {
      conditions: (b) => {
        const c = [...b];
        if (category) c.push(categoryCondition(category));
        const topicCond = topicsCondition(topics);
        if (topicCond) c.push(topicCond);
        return difficultyConditions(c, dbDifficultyAliases);
      },
    },
    {
      conditions: (b) => {
        const c = [...b];
        if (category) c.push(categoryCondition(category));
        const topicCond = topicsCondition(topics);
        if (topicCond) c.push(topicCond);
        return c;
      },
    },
    {
      conditions: (b) => {
        const c = [...b];
        if (category) c.push(categoryCondition(category));
        return difficultyConditions(c, dbDifficultyAliases);
      },
    },
    {
      conditions: (b) => {
        const c = [...b];
        if (category) c.push(categoryCondition(category));
        return c;
      },
    },
    {
      conditions: (b) => difficultyConditions(b, dbDifficultyAliases),
    },
    {
      conditions: (b) => b,
    },
  ];

  const counts = await Promise.all(
    configs.map((cfg) => countUsable(Prisma.join(cfg.conditions(base), " AND "))),
  );

  let selectedIndex = 0;
  for (let i = 0; i < configs.length; i++) {
    if (counts[i] > 0) {
      selectedIndex = i;
      break;
    }
  }
  const selectedWhere = Prisma.join(configs[selectedIndex].conditions(base), " AND ");
  const selectedAvailable = counts[selectedIndex];

  if (selectedAvailable <= 0) {
    return {
      ok: false,
      available: 0,
      totalAvailable: 0,
      requested: limit,
      rows: [],
      questions: [],
      fallbackUsed: selectedIndex > 0,
    };
  }

  // Even distribution across topics when topics are specified. The per-topic
  // draws are independent round-trips → one parallel wave (previously one
  // round-trip per topic, strictly sequential).
  let candidateIds: number[] = [];

  if (topics && topics.length > 0) {
    // Use the same conditions as the selected config for each topic, but add
    // the specific topic filter. This ensures we respect the fallback choice
    // (e.g., if difficulty was dropped in the fallback, don't re-apply it).
    const selectedConditions = configs[selectedIndex].conditions(base);
    // Remove any existing topic/subtopic conditions from the selected conditions
    // so we can apply our per-topic filter instead.
    const baseConditions = selectedConditions.filter((cond) => {
      const sql = String(cond);
      return !sql.includes("q.topic") && !sql.includes("q.subtopic");
    });

    const perTopic = Math.ceil(limit / topics.length);
    const perTopicIds = await Promise.all(
      topics.map((topic) =>
        pickCandidateIds(
          Prisma.join(
            [
              ...baseConditions,
              // Names may be topics OR subtopics (merged by the caller).
              Prisma.sql`(LOWER(q.topic) = LOWER(${topic}) OR (q.subtopic IS NOT NULL AND LOWER(q.subtopic) = LOWER(${topic})))`,
            ],
            " AND ",
          ),
          perTopic + 4,
        ),
      ),
    );
    for (const ids of perTopicIds) candidateIds.push(...ids);
  } else {
    candidateIds = await pickCandidateIds(selectedWhere, limit + 10);
  }

  const uniqueIds = Array.from(new Set(candidateIds));
  const rows = await hydrateRows(uniqueIds);
  const usable = rows.filter(isUsableQuestion);

  if (usable.length >= limit) {
    const chosen = shuffle(usable).slice(0, limit);
    return {
      ok: true,
      rows: chosen,
      questions: chosen.map((r, i) => toStoredQuestion(r, i)),
      available: selectedAvailable,
      totalAvailable: selectedAvailable,
      requested: limit,
      fallbackUsed: selectedIndex > 0,
    };
  }

  // Top-up from the selected where clause.
  const remaining = limit - usable.length;
  const topUpWhere = withIdExclusion(selectedWhere, uniqueIds);
  const topUpIds = await pickCandidateIds(topUpWhere, remaining + 10);
  const topUpRows = await hydrateRows(topUpIds);
  for (const row of topUpRows) {
    if (usable.length >= limit) break;
    if (isUsableQuestion(row)) usable.push(row);
  }

  if (usable.length >= limit) {
    const chosen = shuffle(usable).slice(0, limit);
    return {
      ok: true,
      rows: chosen,
      questions: chosen.map((r, i) => toStoredQuestion(r, i)),
      available: selectedAvailable,
      totalAvailable: selectedAvailable,
      requested: limit,
      fallbackUsed: true,
    };
  }

  return {
    ok: false,
    available: selectedAvailable,
    totalAvailable: selectedAvailable,
    requested: limit,
    rows: [],
    questions: [],
    fallbackUsed: true,
  };
}
