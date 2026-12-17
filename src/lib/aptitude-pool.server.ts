import { prisma } from "@/lib/db";
import {
  INDIVIDUAL_QUESTIONS,
  MIXED_QUESTIONS,
  dbDifficultyAliases as getDifficultyAliases,
  toStoredQuestion,
  type SelectResult,
} from "@/lib/aptitude-pool";

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function selectMixedQuestions(opts: {
  category?: string;
  difficulty?: string;
  count?: number;
  total?: number;
  dbDifficultyAliases?: string[];
}): Promise<SelectResult> {
  const target = opts.total || opts.count || MIXED_QUESTIONS;
  const aliases = opts.dbDifficultyAliases ?? getDifficultyAliases(opts.difficulty);
  const all = await prisma.aptitudeQuestion.findMany({
    where: {
      status: "active",
      ...(opts.category ? { category: opts.category } : {}),
    },
    take: 300,
  });

  const stored = all.map((q, i) => toStoredQuestion(q as unknown as Record<string, unknown>, i));
  const diffFiltered =
    opts.difficulty?.toLowerCase() === "mixed" || aliases.length >= 6
      ? stored
      : stored.filter((q) => aliases.includes(q.difficulty));

  const pool = diffFiltered.length >= Math.min(10, target) ? diffFiltered : stored;
  const chosen = shuffle(pool).slice(0, target);
  return {
    ok: chosen.length > 0,
    available: pool.length,
    requested: target,
    rows: chosen as unknown as SelectResult["rows"],
    questions: chosen,
    totalAvailable: pool.length,
    fallbackUsed: diffFiltered.length < Math.min(10, target),
  };
}

export async function selectIndividualQuestions(opts: {
  category?: string;
  topics?: string[];
  difficulty?: string;
  count?: number;
  limit?: number;
  dbDifficultyAliases?: string[];
}): Promise<SelectResult> {
  const target = opts.limit || opts.count || INDIVIDUAL_QUESTIONS;
  const all = await prisma.aptitudeQuestion.findMany({
    where: {
      status: "active",
      ...(opts.category ? { category: opts.category } : {}),
    },
    take: 300,
  });

  const stored = all.map((q, i) => toStoredQuestion(q as unknown as Record<string, unknown>, i));
  const wantedTopics = new Set((opts.topics || []).map((t) => t.toLowerCase()));
  const topicFiltered =
    wantedTopics.size > 0
      ? stored.filter(
          (q) =>
            wantedTopics.has(q.topic.toLowerCase()) ||
            (q.subtopic ? wantedTopics.has(q.subtopic.toLowerCase()) : false),
        )
      : stored;

  const aliases = opts.dbDifficultyAliases ?? getDifficultyAliases(opts.difficulty);
  const diffFiltered =
    opts.difficulty?.toLowerCase() === "mixed" || aliases.length === 0 || aliases.length >= 6
      ? topicFiltered
      : topicFiltered.filter((q) => aliases.includes(q.difficulty));

  const pool = diffFiltered.length >= 5 ? diffFiltered : topicFiltered.length > 0 ? topicFiltered : stored;
  const chosen = shuffle(pool).slice(0, target);
  return {
    ok: chosen.length > 0,
    available: pool.length,
    requested: target,
    rows: chosen as unknown as SelectResult["rows"],
    questions: chosen,
    totalAvailable: pool.length,
    fallbackUsed: diffFiltered.length < 5,
  };
}
