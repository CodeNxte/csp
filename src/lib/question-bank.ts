import "server-only";
import { prisma } from "@/server/db";
import { generateJson, puterConfigured, resolveDefaultFreeModel, resolveFreeModelRotation } from "./ai/puter";
import type { Prisma } from "@prisma/client";
import { resolveSkillAliases } from "./skill-aliases";
import {
  BANK_TIERS,
  computeBankPlan,
  largestDeficitTier,
  resolveAptitudeBankPolicy,
  resolveSkillBankPolicy,
  type BankPolicy,
  type Difficulty,
  type DifficultyCounts,
} from "./bank-policy";

export { resolveSkillAliases };

// ── Background replenishment ──────────────────────────────────────────────
// When a bank is already large enough to run an assessment but still short of
// its difficulty targets, the on-demand path reuses the eligible questions and
// schedules a controlled background refill instead of blocking the request.
// Refills are policy-driven: they stop at the bank's capacity and never
// fabricate counts. MAX_BATCH_SIZE bounds one generation call; the pump runs
// queued tasks one at a time and never parallel-bursts.
const MAX_BATCH_SIZE = 30;
const MAX_GENERATION_ATTEMPTS = 3;
const GENERATION_RETRY_DELAY_MS = 1000;
const MAX_REPLENISHMENT_BATCHES = 12; // bounded work per bank per cycle
const REPLENISHMENT_BATCH_DELAY_MS = 800;
const replenishingTopics = new Set<string>();
const queuedReplenishments: Array<() => void> = [];
let replenishmentPumpRunning = false;

/** Run queued background replenishments one at a time; never parallel-burst. */
function pumpReplenishments(): void {
  if (replenishmentPumpRunning) return;
  replenishmentPumpRunning = true;
  const nextTask = queuedReplenishments.shift();
  if (!nextTask) {
    replenishmentPumpRunning = false;
    return;
  }
  void Promise.resolve(nextTask()).finally(() => {
    replenishmentPumpRunning = false;
    if (queuedReplenishments.length > 0) pumpReplenishments();
  });
}

export interface QuestionBankTopicKey {
  skillName: string;
  topic: string | null;
  difficulty: string;
}

export interface QuestionBankTopic {
  skillName: string;
  topic: string | null;
  difficulty: string;
  category: string | null;
  questionType: string;
}

export interface SkillQuestionForTest {
  id: number;
  question: string;
  options: string[];
  topic: string | null;
  difficulty: string;
  skillName: string;
}

interface RawGeneratedQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  topic?: string;
  difficulty?: string;
  explanation?: string;
}

interface PersistResult {
  inserted: number;
  existing: number;
  duplicateIds: number[];
  /** True when another refill transaction holds the bank and nothing was persisted. */
  lockSkipped?: boolean;
}

function logError(context: string, err: unknown): void {
  const msg = err instanceof Error ? err.message : String(err);
  console.error(`[question-bank] ${context}: ${msg}`);
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms);
    t.unref?.();
  });
}

function normalizeDifficulty(value: unknown): "Easy" | "Medium" | "Hard" {
  const key = String(value || "medium").toLowerCase();
  if (["easy", "simple", "basic", "beginner"].includes(key)) return "Easy";
  if (["hard", "difficult", "advanced", "expert", "pro"].includes(key)) return "Hard";
  return "Medium";
}

function normalizeQuestion(q: unknown, topicKey: QuestionBankTopicKey): RawGeneratedQuestion | null {
  if (!q || typeof q !== "object" || Array.isArray(q)) return null;
  const r = q as Record<string, unknown>;
  const question = r.question ? String(r.question).trim() : "";
  const options = Array.isArray(r.options) ? r.options.map(String).map((s) => s.trim()).filter(Boolean) : [];
  const correctAnswer = r.correctAnswer ? String(r.correctAnswer).trim() : "";

  if (!question || question.length < 15) return null;
  if (options.length < 2) return null;
  if (options.length > 8) return null;
  if (!correctAnswer) return null;
  if (!options.includes(correctAnswer)) return null;
  const uniqueOpts = new Set(options);
  if (uniqueOpts.size !== options.length) return null;

  const topic = String(r.topic || topicKey.topic || "").trim() || topicKey.topic || topicKey.skillName;
  const difficulty = normalizeDifficulty(r.difficulty || topicKey.difficulty || "Medium");

  return {
    question,
    options,
    correctAnswer,
    topic,
    difficulty,
    explanation: r.explanation ? String(r.explanation).trim() : undefined,
  };
}

// ── Canonical bank reads ───────────────────────────────────────────────────
// A canonical skill bank is one (case-insensitive) skillName across every
// topic and difficulty; a canonical aptitude bank is one (category, topic)
// pair across every difficulty. Capacity applies to the whole bank; tier
// targets apply per difficulty.

export function skillBankWhere(skillName: string, difficulty?: string | null): Prisma.SkillQuestionWhereInput {
  const candidates = resolveSkillAliases(skillName);
  const skillCondition: Prisma.SkillQuestionWhereInput = candidates.length === 1
    ? { skillName: { equals: candidates[0], mode: "insensitive" } }
    : { OR: candidates.map((c) => ({ skillName: { equals: c, mode: "insensitive" } })) };

  const where: Prisma.SkillQuestionWhereInput = {
    ...skillCondition,
    status: "active",
  };
  if (difficulty) where.difficulty = { equals: difficulty, mode: "insensitive" };
  return where;
}

function aptitudeBankWhere(
  category: string | null,
  topic: string | null,
  difficulty?: string | null,
): Prisma.AptitudeQuestionWhereInput {
  const where: Prisma.AptitudeQuestionWhereInput = { status: "active" };
  if (category) where.category = category;
  if (topic) where.topic = { equals: topic, mode: "insensitive" };
  if (difficulty) where.difficulty = difficulty;
  return where;
}

async function countValidSkillQuestions(where: Prisma.SkillQuestionWhereInput): Promise<number> {
  return prisma.skillQuestion.count({
    where: { ...where, status: "active" },
  });
}

async function countValidAptitudeQuestions(where: Prisma.AptitudeQuestionWhereInput): Promise<number> {
  return prisma.aptitudeQuestion.count({
    where: { ...where, status: "active" },
  });
}

/** Valid questions of one canonical skill bank, across every difficulty. */
export async function countSkillBankQuestions(skillName: string): Promise<number> {
  return countValidSkillQuestions(skillBankWhere(skillName));
}

/** Valid questions of one canonical aptitude (category, topic) bank. */
export async function countAptitudeBankQuestions(topic: { category: string | null; topic: string | null }): Promise<number> {
  return countValidAptitudeQuestions(aptitudeBankWhere(topic.category, topic.topic));
}

/** Valid questions of one canonical aptitude bank, per difficulty tier. */
async function aptitudeTierCounts(topic: { category: string | null; topic: string | null }): Promise<DifficultyCounts> {
  const counts: DifficultyCounts = { Easy: 0, Medium: 0, Hard: 0 };
  const rows = await Promise.all(BANK_TIERS.map((d) => countValidAptitudeQuestions(aptitudeBankWhere(topic.category, topic.topic, d))));
  BANK_TIERS.forEach((d, i) => { counts[d] = rows[i]; });
  return counts;
}

/** Valid questions of one canonical skill bank, per difficulty tier. */
export async function skillTierCounts(skillName: string): Promise<DifficultyCounts> {
  const counts: DifficultyCounts = { Easy: 0, Medium: 0, Hard: 0 };
  const rows = await Promise.all(BANK_TIERS.map((d) => prisma.skillQuestion.count({ where: skillBankWhere(skillName, d) })));
  BANK_TIERS.forEach((d, i) => { counts[d] = rows[i]; });
  return counts;
}

export async function countSkillQuestions(topic: QuestionBankTopicKey): Promise<number> {
  return countValidSkillQuestions(skillBankWhere(topic.skillName, topic.difficulty || null));
}

export async function countAptitudeQuestions(topic: {
  category: string | null;
  topic: string | null;
  difficulty: string | null;
}): Promise<number> {
  return countValidAptitudeQuestions(aptitudeBankWhere(topic.category, topic.topic, topic.difficulty));
}

async function fetchSkillQuestions(
  topic: QuestionBankTopicKey,
  count: number,
  difficultyFilter?: { ui: string; db: string },
): Promise<SkillQuestionForTest[]> {
  let where = skillBankWhere(topic.skillName);
  if (difficultyFilter && difficultyFilter.ui !== "All") {
    where.difficulty = { equals: difficultyFilter.db, mode: "insensitive" };
  }

  let poolSize = await countValidSkillQuestions(where);

  // If alias-based where produced 0, try fuzzy/contains fallback so seeded data is never filtered out
  if (poolSize === 0) {
    const rawTerm = topic.skillName.trim();
    const fallbackWhere: Prisma.SkillQuestionWhereInput = {
      skillName: { contains: rawTerm, mode: "insensitive" },
      status: "active",
    };
    if (difficultyFilter && difficultyFilter.ui !== "All") {
      fallbackWhere.difficulty = { equals: difficultyFilter.db, mode: "insensitive" };
    }
    const fallbackCount = await countValidSkillQuestions(fallbackWhere);
    if (fallbackCount > 0) {
      where = fallbackWhere;
      poolSize = fallbackCount;
    }
  }

  if (poolSize === 0) return [];

  // Generous buffer take ensures that even if some questions fail strict duplicate checks,
  // we hydrate the required question count immediately.
  const bufferTake = Math.min(poolSize, Math.max(count * 3, 50));
  const skip = Math.floor(Math.random() * Math.max(0, poolSize - bufferTake));
  const rows = await prisma.skillQuestion.findMany({
    where,
    orderBy: { id: "asc" },
    skip,
    take: bufferTake,
    select: {
      id: true,
      question: true,
      options: true,
      correctAnswer: true,
      topic: true,
      difficulty: true,
      skillName: true,
    },
  });

  const seenText = new Set<string>();
  const usable: SkillQuestionForTest[] = [];

  for (const r of rows) {
    if (usable.length >= count) break;
    const qText = (r.question || "").trim();
    if (!qText || qText.length < 15) continue;
    const lowerText = qText.toLowerCase();
    if (seenText.has(lowerText)) continue; // prevent duplicate questions within an assessment
    seenText.add(lowerText);

    const opts = Array.isArray(r.options)
      ? r.options.map(String).map((s) => s.trim()).filter(Boolean)
      : [];
    if (opts.length < 2) continue;

    const ans = (r.correctAnswer || "").trim();
    if (!ans) continue;
    if (!opts.some((o) => o.toLowerCase() === ans.toLowerCase())) continue;

    usable.push({
      id: r.id,
      question: qText,
      options: opts,
      topic: r.topic,
      difficulty: r.difficulty,
      skillName: r.skillName,
    });
  }

  // Fallback to active pool rows if strict validation dropped below count
  if (usable.length < count && rows.length > 0) {
    for (const r of rows) {
      if (usable.length >= count) break;
      if (usable.some((u) => u.id === r.id)) continue;
      const qText = (r.question || "").trim();
      const opts = Array.isArray(r.options) ? r.options.map(String).map((s) => s.trim()).filter(Boolean) : [];
      if (qText && opts.length >= 2) {
        usable.push({
          id: r.id,
          question: qText,
          options: opts,
          topic: r.topic,
          difficulty: r.difficulty,
          skillName: r.skillName,
        });
      }
    }
  }

  // ── Adaptive Difficulty Backfilling ──────────────────────────────────────
  // When a specific difficulty tier (e.g. Hard) has fewer than the requested
  // question count, adaptively backfill the deficit from other available
  // difficulty tiers of the same skill instead of failing the assessment.
  if (usable.length < count) {
    const existingIds = new Set(usable.map((u) => u.id));
    const anyDiffWhere = skillBankWhere(topic.skillName);
    const deficitRows = await prisma.skillQuestion.findMany({
      where: {
        ...anyDiffWhere,
        id: { notIn: Array.from(existingIds) },
        status: "active",
      },
      orderBy: { id: "asc" },
      take: Math.max((count - usable.length) * 2, 20),
      select: {
        id: true,
        question: true,
        options: true,
        correctAnswer: true,
        topic: true,
        difficulty: true,
        skillName: true,
      },
    });

    for (const r of deficitRows) {
      if (usable.length >= count) break;
      const qText = (r.question || "").trim();
      if (!qText || qText.length < 15) continue;
      const lowerText = qText.toLowerCase();
      if (seenText.has(lowerText)) continue;
      seenText.add(lowerText);

      const opts = Array.isArray(r.options)
        ? r.options.map(String).map((s) => s.trim()).filter(Boolean)
        : [];
      if (opts.length < 2) continue;

      usable.push({
        id: r.id,
        question: qText,
        options: opts,
        topic: r.topic,
        difficulty: r.difficulty,
        skillName: r.skillName,
      });
    }
  }

  return usable;
}

export async function fetchAptitudeQuestions(
  topic: { category: string | null; topic: string | null; difficulty: string | null },
  count: number,
): Promise<SkillQuestionForTest[]> {
  const where = aptitudeBankWhere(topic.category, topic.topic, topic.difficulty);
  const rows = await prisma.aptitudeQuestion.findMany({
    where,
    orderBy: { id: "asc" },
    take: count,
    select: {
      id: true,
      question: true,
      options: true,
      topic: true,
      difficulty: true,
      category: true,
    },
  });

  return rows
    .filter((r) => {
      if (!r.question?.trim()) return false;
      const opts = Array.isArray(r.options) ? r.options : Object.values(r.options as Record<string, unknown>);
      return opts.length >= 2;
    })
    .slice(0, count)
    .map((r) => ({
      id: r.id,
      question: r.question,
      options: Array.isArray(r.options)
        ? r.options.map(String)
        : Object.values(r.options as Record<string, unknown>).map(String),
      topic: r.topic,
      difficulty: r.difficulty,
      skillName: r.category || "General",
    }));
}

async function generateSkillQuestionsBatch(
  topic: QuestionBankTopicKey,
  count: number,
  model: string,
): Promise<RawGeneratedQuestion[] | null> {
  if (!puterConfigured()) return null;

  const prompt = buildSkillPrompt(topic, count);
  const raw = await generateJson(
    [{ text: prompt }],
    { model, temperature: 0.8, cacheKey: `skill-gen:${topic.skillName}:${topic.topic}:${topic.difficulty}:${count}`, maxOutputTokens: 6000 },
  );

  if (!raw) return null;
  const arr = Array.isArray(raw) ? raw : (raw as Record<string, unknown>)?.questions;
  if (!Array.isArray(arr)) return null;

  const normalized = arr
    .map((q) => normalizeQuestion(q, topic))
    .filter((q): q is RawGeneratedQuestion => q !== null);
  if (normalized.length === 0) {
    // Observability for the silent-failure class: the model answered with
    // parseable payload items, yet every one was rejected by validation.
    console.warn(
      `[question-bank] ${topic.skillName}/${topic.topic ?? "-"}/${topic.difficulty}: parsed ${arr.length} item(s) but 0 passed normalization (model ${model})`,
    );
  }
  return normalized;
}

async function generateAptitudeQuestionsBatch(
  topic: { category: string | null; topic: string | null; difficulty: string | null },
  count: number,
  model: string,
): Promise<RawGeneratedQuestion[] | null> {
  if (!puterConfigured()) return null;

  const prompt = buildAptitudePrompt(topic, count);
  const raw = await generateJson(
    [{ text: prompt }],
    { model, temperature: 0.8, cacheKey: `apt-gen:${topic.category}:${topic.topic}:${topic.difficulty}:${count}`, maxOutputTokens: 6000 },
  );

  if (!raw) return null;
  const arr = Array.isArray(raw) ? raw : (raw as Record<string, unknown>)?.questions;
  if (!Array.isArray(arr)) return null;

  const normalized = arr
    .map((q) => normalizeQuestion(q, { skillName: topic.topic || topic.category || "General", topic: topic.topic, difficulty: topic.difficulty || "Medium" }))
    .filter((q): q is RawGeneratedQuestion => q !== null);
  if (normalized.length === 0) {
    console.warn(
      `[question-bank] aptitude ${topic.category ?? "-"}/${topic.topic ?? "-"}/${topic.difficulty ?? "-"}: parsed ${arr.length} item(s) but 0 passed normalization (model ${model})`,
    );
  }
  return normalized;
}

function buildSkillPrompt(topic: QuestionBankTopicKey, count: number): string {
  return `You are writing a technical assessment question bank for IT job roles. Write exactly ${count} multiple-choice questions for the skill: "${topic.skillName}". ${
    topic.topic ? `Focus on the subtopic: "${topic.topic}".` : ""
  }

Rules:
- Each question has exactly 4 options, exactly one of which is correct.
- Distractors must be plausible, not silly. No "all of the above" or "none of the above".
- Questions must be factually correct, unambiguous and self-contained.
- Difficulty: ${topic.difficulty || "Medium"}.
- Mix across different sub-topics of the skill.
- Include code-output / scenario questions where the skill is code-related.
- In code snippets use single quotes only; never emit a raw double-quote character inside a JSON string (escape it as \\" if truly unavoidable).

Return ONLY a JSON array (no prose, no markdown fences). Each element:
{"question":"...","options":["...","...","...","..."],"correctAnswer":"<must equal one option exactly>","topic":"${topic.topic || topic.skillName}","difficulty":"${topic.difficulty || "Medium"}","explanation":"..."}`;
}

function buildAptitudePrompt(
  topic: { category: string | null; topic: string | null; difficulty: string | null },
  count: number,
): string {
  const topicStr = topic.topic ? `"${topic.topic}"` : (topic.category || "General");
  const categoryStr = topic.category || "Aptitude";
  return `You are writing practice questions for an aptitude test. Write exactly ${count} multiple-choice questions for the ${categoryStr} category, focus topic: ${topicStr}.

Rules:
- Each question has exactly 4 options, exactly one of which is correct.
- Distractors must be plausible, not silly. No "all of the above" or "none of the above".
- Questions must be factually correct, unambiguous and self-contained.
- Difficulty: ${topic.difficulty || "Medium"}.
- Include mathematical calculations where relevant (indicate the correct numeric answer clearly).
- Spread across sub-topics.

Return ONLY a JSON array (no prose, no markdown fences). Each element:
{"question":"...","options":["...","...","...","..."],"correctAnswer":"<must equal one option exactly>","topic":"${topic.topic || topicStr}","difficulty":"${topic.difficulty || "Medium"}","explanation":"..."}`;
}

// ── Persistence (capacity-clamped, lock-protected, duplicate-safe) ────────

type TemplateTx = { $queryRaw: (query: TemplateStringsArray, ...values: unknown[]) => Promise<unknown> };

/**
 * Postgres transaction-level advisory try-lock so concurrent refills of the
 * same bank serialise their count/insert pair - two simultaneous ensure calls
 * can never push a bank past its capacity or past a unique constraint.
 * Returns false when another refill transaction already holds the bank (the
 * caller then persists nothing and lets that refill finish first).
 * Best-effort: on a non-PostgreSQL adapter (or the test harness, where the raw
 * query stub throws) the caller still persists inside the transaction with a
 * pre-insert recount, safe through the canonical unique index.
 */
async function acquireBankLock(tx: TemplateTx, lockKey: string): Promise<boolean> {
  try {
    const rows = (await tx.$queryRaw`SELECT pg_try_advisory_xact_lock(hashtext(${lockKey}), 0)::int AS acquired`) as Array<{ acquired?: number }>;
    return rows[0]?.acquired !== 0;
  } catch {
    // Advisory locks unavailable here - proceed best-effort; the recount, the
    // unique index and P2002 tolerance still bound every write.
    return true;
  }
}

function isUniqueViolation(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: unknown }).code === "P2002";
}

async function persistSkillQuestions(
  questions: RawGeneratedQuestion[],
  topicKey: QuestionBankTopicKey,
  model: string,
  policy: BankPolicy,
): Promise<PersistResult> {
  const skillName = topicKey.skillName;
  const lockKey = `skill-bank:${skillName.toLowerCase()}`;
  let inserted = 0;
  let clamped = 0;
  let lockSkipped = false;
  const duplicateIds: number[] = [];

  await prisma.$transaction(async (tx) => {
    if (!(await acquireBankLock(tx, lockKey))) {
      // Another refill owns this bank right now - persist nothing here.
      lockSkipped = true;
      return;
    }
    const bankTotal = await tx.skillQuestion.count({ where: skillBankWhere(skillName) });
    const remaining = Math.max(0, policy.capacity - bankTotal);
    clamped = Math.max(0, questions.length - remaining);

    for (const q of questions.slice(0, remaining)) {
      const duplicate = await tx.skillQuestion.findFirst({
        where: {
          skillName: { equals: skillName, mode: "insensitive" },
          topic: { equals: q.topic ?? null },
          question: { equals: q.question, mode: "insensitive" },
        },
        select: { id: true },
      });
      if (duplicate) {
        duplicateIds.push(duplicate.id);
        continue;
      }
      try {
        await tx.skillQuestion.create({
          data: {
            skillName,
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation ?? null,
            topic: q.topic ?? null,
            difficulty: q.difficulty || "Medium",
            status: "active",
            source: "ai",
            generationPrompt: `skill:${skillName}:topic:${topicKey.topic || ""}:difficulty:${topicKey.difficulty || "Medium"}`,
            generationModel: model,
          } as Prisma.SkillQuestionCreateInput,
        });
        inserted += 1;
      } catch (e) {
        if (isUniqueViolation(e)) continue; // a concurrent insert won this row
        throw e;
      }
    }
  });

  return { inserted, existing: clamped, duplicateIds, lockSkipped };
}

async function persistAptitudeQuestions(
  questions: RawGeneratedQuestion[],
  topic: { category: string | null; topic: string | null; difficulty: string | null },
  model: string,
  policy: BankPolicy,
): Promise<PersistResult> {
  const category = topic.category || "General";
  const lockKey = `aptitude-bank:${category.toLowerCase()}:${(topic.topic || "").toLowerCase()}`;
  let inserted = 0;
  let clamped = 0;
  let lockSkipped = false;
  const duplicateIds: number[] = [];

  await prisma.$transaction(async (tx) => {
    if (!(await acquireBankLock(tx, lockKey))) {
      // Another refill owns this bank right now - persist nothing here.
      lockSkipped = true;
      return;
    }
    const bankTotal = await tx.aptitudeQuestion.count({ where: aptitudeBankWhere(topic.category, topic.topic) });
    const remaining = Math.max(0, policy.capacity - bankTotal);
    clamped = Math.max(0, questions.length - remaining);

    for (const q of questions.slice(0, remaining)) {
      const duplicate = await tx.aptitudeQuestion.findFirst({
        where: {
          category: topic.category,
          topic: topic.topic,
          question: { equals: q.question, mode: "insensitive" },
        },
        select: { id: true },
      });
      if (duplicate) {
        duplicateIds.push(duplicate.id);
        continue;
      }
      try {
        await tx.aptitudeQuestion.create({
          data: {
            question: q.question,
            options: q.options,
            correctAnswer: q.correctAnswer,
            explanation: q.explanation,
            // Canonical stamping: the row belongs to the requested (category,
            // topic) bank - the model's own topic string is advisory only.
            topic: topic.topic,
            difficulty: q.difficulty,
            category,
            status: "active",
            source: "ai",
            generationPrompt: `aptitude:category:${topic.category || ""}:topic:${topic.topic || ""}:difficulty:${topic.difficulty || "Medium"}`,
            generationModel: model,
          } as Prisma.AptitudeQuestionCreateInput,
        });
        inserted += 1;
      } catch (e) {
        if (isUniqueViolation(e)) continue;
        throw e;
      }
    }
  });

  return { inserted, existing: clamped, duplicateIds, lockSkipped };
}

// ── Refill results and background top-ups ─────────────────────────────────

export interface SkillRefillResult {
  /** Valid count in the difficulty tier the request was about. */
  totalValid: number;
  /** Valid count of the whole canonical bank, across every difficulty. */
  bankTotal: number;
  /** Bank capacity the policy applies (200 / 50 / 200 aptitude). */
  capacity: number;
  /** Policy scope the bank was classified as. */
  scope: string;
  inserted: number;
  source: "database" | "ai";
  model: string | null;
  shortfall: boolean;
  /** True when a background top-up toward the difficulty targets was queued. */
  replenishmentScheduled?: boolean;
}

/** Per-tier task contract the background pump needs. */
interface ReplenishmentTask {
  id: string;
  policy: BankPolicy;
  /** Fresh counts (per tier + bank total) before deciding what to fill next. */
  readout: () => Promise<{ counts: DifficultyCounts; bankTotal: number }>;
  generateForTier: (tier: Difficulty, count: number, model: string) => Promise<RawGeneratedQuestion[] | null>;
  persistForTier: (tier: Difficulty, batch: RawGeneratedQuestion[], model: string) => Promise<number>;
  model: string | null;
}

function scheduleReplenishment(task: ReplenishmentTask): void {
  if (replenishingTopics.has(task.id)) return;
  replenishingTopics.add(task.id);
  const run = async (): Promise<void> => {
    try {
      // Give the response lane a breather before background work begins.
      await delay(REPLENISHMENT_BATCH_DELAY_MS);
      let batches = 0;
      while (batches < MAX_REPLENISHMENT_BATCHES) {
        batches += 1;
        const { counts, bankTotal } = await task.readout();
        if (!task.model) break;
        const plan = computeBankPlan(task.policy, counts, bankTotal);
        if (plan.deficitsTotal <= 0) break;
        const tier = largestDeficitTier(plan.deficits);
        if (!tier) break;
        const wanted = Math.min(MAX_BATCH_SIZE, plan.deficits[tier]);
        let batch: RawGeneratedQuestion[] | null = null;
        let attempt = 0;
        while (attempt < MAX_GENERATION_ATTEMPTS && !batch?.length) {
          attempt += 1;
          try {
            const result = await task.generateForTier(tier, wanted, task.model);
            if (result && result.length) batch = result;
          } catch (e) {
            logError(`replenish ${task.id} attempt ${attempt}`, e);
          }
        }
        if (!batch || !batch.length) break; // AI unavailable: stop quietly, keep records
        let inserted = 0;
        try {
          inserted = await task.persistForTier(tier, batch, task.model);
        } catch (e) {
          logError(`replenish persist ${task.id}`, e);
          break;
        }
        if (inserted === 0) break; // bank saturated with duplicates (or at capacity)
        await delay(REPLENISHMENT_BATCH_DELAY_MS);
      }
    } finally {
      replenishingTopics.delete(task.id);
    }
  };
  queuedReplenishments.push(run);
  // Kick the pump on the next macrotask so the HTTP response is never blocked.
  setTimeout(pumpReplenishments, 50).unref?.();
}

/**
 * Background top-ups resolve their free model once when queued; the live
 * catalog decides the id (see resolveDefaultFreeModel - the old hard-coded
 * "gpt-4o-mini:free" no longer exists in the provider's 2026 catalog).
 */
export async function scheduleBankReplenishment(topic: QuestionBankTopicKey): Promise<void> {
  const policy = await resolveSkillBankPolicy(topic.skillName);
  const model = await resolveDefaultFreeModel();
  scheduleReplenishment({
    id: `skill::${topic.skillName.toLowerCase()}`,
    policy,
    model: model ?? "unavailable",
    readout: async () => ({ counts: await skillTierCounts(topic.skillName), bankTotal: await countSkillBankQuestions(topic.skillName) }),
    generateForTier: (tier, count, m) =>
      model ? generateSkillQuestionsBatch({ ...topic, difficulty: tier }, count, m) : Promise.resolve(null),
    persistForTier: async (tier, batch, m) => {
      if (!model) return 0;
      const persist = await persistSkillQuestions(batch, { ...topic, difficulty: tier }, m, policy);
      return persist.inserted;
    },
  });
}

/** Background top-up for an aptitude question bank. */
export async function scheduleAptitudeReplenishment(topic: {
  category: string | null;
  topic: string | null;
  difficulty: string | null;
}): Promise<void> {
  const policy = resolveAptitudeBankPolicy();
  const model = await resolveDefaultFreeModel();
  scheduleReplenishment({
    id: `aptitude::${(topic.category || "").toLowerCase()}::${(topic.topic || "").toLowerCase()}`,
    policy,
    model: model ?? "unavailable",
    readout: async () => ({ counts: await aptitudeTierCounts(topic), bankTotal: await countAptitudeBankQuestions(topic) }),
    generateForTier: (tier, count, m) =>
      model ? generateAptitudeQuestionsBatch({ ...topic, difficulty: tier }, count, m) : Promise.resolve(null),
    persistForTier: async (tier, batch, m) => {
      if (!model) return 0;
      const persist = await persistAptitudeQuestions(batch, { ...topic, difficulty: tier }, m, policy);
      return persist.inserted;
    },
  });
}

// ── Ensure: one shared refill loop for both bank families ─────────────────

async function resolveRotation(): Promise<string[]> {
  const rotation = await resolveFreeModelRotation();
  return rotation.length > 0 ? rotation : [];
}

function optimalBatch(remainingToFill: number, capacityLeft: number): number {
  const batchSize = Math.min(MAX_BATCH_SIZE, remainingToFill, capacityLeft);
  // Small oversample to absorb per-element salvage losses: parsed batches can
  // come back a question or two short (broken elements are dropped, never
  // mangled), so rounding up lands a tier fill in one pass instead of
  // stranding the bank just below the requested count. The persist step clamps
  // everything to the bank's remaining capacity, so extras can never overflow.
  return Math.max(1, batchSize);
}

async function generateWithRotation(
  context: string,
  generate: (count: number, model: string) => Promise<RawGeneratedQuestion[] | null>,
  needed: number,
  rotation: string[],
): Promise<{ batch: RawGeneratedQuestion[] | null; model: string | null }> {
  const spare = Math.min(3, Math.max(0, MAX_BATCH_SIZE - needed));
  let attempt = 0;
  while (attempt < MAX_GENERATION_ATTEMPTS) {
    attempt += 1;
    const modelForAttempt = rotation[(attempt - 1) % rotation.length];
    if (!modelForAttempt) break;
    try {
      const result = await generate(needed + spare, modelForAttempt);
      if (result && result.length) return { batch: result, model: modelForAttempt };
    } catch (e) {
      logError(`${context} generate attempt ${attempt} (model ${modelForAttempt})`, e);
    }
    if (attempt < MAX_GENERATION_ATTEMPTS) await delay(GENERATION_RETRY_DELAY_MS * attempt);
  }
  return { batch: null, model: rotation[0] ?? null };
}

export async function ensureSkillQuestionBank(
  topicKey: QuestionBankTopicKey,
  requested: number,
): Promise<SkillRefillResult> {
  const policy = await resolveSkillBankPolicy(topicKey.skillName);
  const difficulty = (topicKey.difficulty || "Medium") as Difficulty;
  const counts = await skillTierCounts(topicKey.skillName);
  const bankTotal = await countSkillBankQuestions(topicKey.skillName);
  const plan = computeBankPlan(policy, counts, bankTotal);
  const tierCount = counts[difficulty] ?? 0;

  const databaseResult = (over: Partial<SkillRefillResult>): SkillRefillResult => ({
    totalValid: tierCount,
    bankTotal,
    capacity: policy.capacity,
    scope: policy.scope,
    inserted: 0,
    source: "database",
    model: null,
    shortfall: tierCount < requested,
    ...over,
  });

  if (tierCount >= requested) {
    // The bank can already form a valid test, but it may still be short of the
    // difficulty targets: reuse now and schedule a controlled background top-up.
    if (plan.deficitsTotal > 0) {
      await scheduleBankReplenishment(topicKey);
      return databaseResult({ replenishmentScheduled: true });
    }
    return databaseResult({});
  }

  if (bankTotal >= policy.capacity) {
    // Capacity reached but the requested tier is still short: report the
    // shortfall truthfully instead of inventing or over-limit questions.
    return databaseResult({});
  }

  const needed = Math.min(requested - tierCount, plan.remaining);
  if (needed <= 0) return databaseResult({});

  const rotation = await resolveRotation();
  if (rotation.length === 0) {
    // AI unavailable: nothing inserts this pass; the caller sees the shortfall.
    return databaseResult({});
  }
  let totalInserted = 0;
  let lastModel: string | null = null;
  let tiers = counts;
  let total = bankTotal;

  while (totalInserted < needed && total < policy.capacity) {
    const batchSize = optimalBatch(needed - totalInserted, policy.capacity - total);
    const { batch, model } = await generateWithRotation(
      "skill",
      (c, m) => generateSkillQuestionsBatch(topicKey, c, m),
      batchSize,
      rotation,
    );
    if (model) lastModel = model;
    if (!batch || !batch.length) break;

    try {
      const persist = await persistSkillQuestions(batch, topicKey, model ?? rotation[0], policy);
      if (persist.lockSkipped) break; // another refill holds the bank; let it finish
      totalInserted += persist.inserted;
      tiers = await skillTierCounts(topicKey.skillName);
      total = await countSkillBankQuestions(topicKey.skillName);
      const nextPlan = computeBankPlan(policy, tiers, total);
      if (persist.inserted === 0 && persist.duplicateIds.length > 0) break;
      if (nextPlan.remaining <= 0) break;
    } catch (e) {
      logError("skill persist batch", e);
      break;
    }
  }

  const finalTierCount = tiers[difficulty] ?? 0;
  const shortfall = finalTierCount < requested;
  const finalPlan = computeBankPlan(policy, tiers, total);
  let replenishmentScheduled = false;
  if (!shortfall && finalPlan.deficitsTotal > 0) {
    await scheduleBankReplenishment(topicKey);
    replenishmentScheduled = true;
  }
  return {
    totalValid: finalTierCount,
    bankTotal: total,
    capacity: policy.capacity,
    scope: policy.scope,
    inserted: totalInserted,
    source: totalInserted > 0 ? "ai" : "database",
    model: totalInserted > 0 ? lastModel : null,
    shortfall,
    replenishmentScheduled,
  };
}

export async function ensureAptitudeQuestionBank(
  topic: { category: string | null; topic: string | null; difficulty: string | null },
  requested: number,
): Promise<SkillRefillResult> {
  const policy = resolveAptitudeBankPolicy();
  const difficulty = (topic.difficulty || "Medium") as Difficulty;
  const counts = await aptitudeTierCounts(topic);
  const bankTotal = await countAptitudeBankQuestions(topic);
  const plan = computeBankPlan(policy, counts, bankTotal);
  const tierCount = counts[difficulty] ?? 0;

  const databaseResult = (over: Partial<SkillRefillResult>): SkillRefillResult => ({
    totalValid: tierCount,
    bankTotal,
    capacity: policy.capacity,
    scope: policy.scope,
    inserted: 0,
    source: "database",
    model: null,
    shortfall: tierCount < requested,
    ...over,
  });

  if (tierCount >= requested) {
    // Sufficient eligible questions exist in the database: do not invoke AI generation
    return databaseResult({});
  }

  if (bankTotal >= policy.capacity) {
    return databaseResult({});
  }

  const needed = Math.min(requested - tierCount, plan.remaining);
  if (needed <= 0) return databaseResult({});

  const rotation = await resolveRotation();
  if (rotation.length === 0) {
    return databaseResult({});
  }
  let totalInserted = 0;
  let lastModel: string | null = null;
  let tiers = counts;
  let total = bankTotal;

  while (totalInserted < needed && total < policy.capacity) {
    const batchSize = optimalBatch(needed - totalInserted, policy.capacity - total);
    const { batch, model } = await generateWithRotation(
      "aptitude",
      (c, m) => generateAptitudeQuestionsBatch(topic, c, m),
      batchSize,
      rotation,
    );
    if (model) lastModel = model;
    if (!batch || !batch.length) break;

    try {
      const persist = await persistAptitudeQuestions(batch, topic, model ?? rotation[0], policy);
      if (persist.lockSkipped) break; // another refill holds the bank; let it finish
      totalInserted += persist.inserted;
      tiers = await aptitudeTierCounts(topic);
      total = await countAptitudeBankQuestions(topic);
      const nextPlan = computeBankPlan(policy, tiers, total);
      if (persist.inserted === 0 && persist.duplicateIds.length > 0) break;
      if (nextPlan.remaining <= 0) break;
    } catch (e) {
      logError("aptitude persist batch", e);
      break;
    }
  }

  const finalTierCount = tiers[difficulty] ?? 0;
  const shortfall = finalTierCount < requested;
  const finalPlan = computeBankPlan(policy, tiers, total);
  let replenishmentScheduled = false;
  if (!shortfall && finalPlan.deficitsTotal > 0) {
    await scheduleAptitudeReplenishment(topic);
    replenishmentScheduled = true;
  }
  return {
    totalValid: finalTierCount,
    bankTotal: total,
    capacity: policy.capacity,
    scope: policy.scope,
    inserted: totalInserted,
    source: totalInserted > 0 ? "ai" : "database",
    model: totalInserted > 0 ? lastModel : null,
    shortfall,
    replenishmentScheduled,
  };
}

export const QuestionBank = {
  // Capacity/difficulty policies live in ./bank-policy; the shared refill
  // service below is the only writer of question rows.
  resolveSkillAliases,
  countSkillQuestions,
  countAptitudeQuestions,
  countSkillBankQuestions,
  countAptitudeBankQuestions,
  skillTierCounts,
  ensureSkillQuestionBank,
  ensureAptitudeQuestionBank,
  fetchSkillQuestions,
  fetchAptitudeQuestions,
  scheduleBankReplenishment,
};

export default QuestionBank;
