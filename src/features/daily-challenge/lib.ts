import "server-only";

import { prisma } from "@/lib/db";
import { getRandomMcqs } from "@/lib/mcq";

export const TOTAL_DAYS = 30;

export function startOfDay(date: Date = new Date()): Date {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function endOfDay(date: Date = new Date()): Date {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

export type DayDefinition = {
  day: number;
  type: string;
  title: string;
  description: string;
  instructions: string;
  taskText: string | null;
  category: string | null;
  topic?: string | null;
  difficulty: string;
  questionCount: number;
  xpReward: number;
  source: "daily" | "synthetic";
  dailyChallengeId: number | null;
  promptText?: string | null;
  hint?: string | null;
};

const TYPE_CYCLE = ["puzzle", "technical_riddle", "iq_puzzle", "verbal_puzzle", "puzzle"];

function syntheticDay(day: number): DayDefinition {
  const type = TYPE_CYCLE[(day - 1) % TYPE_CYCLE.length];
  return {
    day,
    type,
    title: `Day ${day} ${type.replace(/_/g, " ").toUpperCase()} Challenge`,
    description: `Complete the Day ${day} technical puzzle to keep your streak alive.`,
    instructions: "Investigate clues, analyze the prompt, and submit your verified solution.",
    taskText: `Solve the open-search puzzle for Day ${day}.`,
    category: null,
    topic: "Logic & Engineering",
    difficulty: day <= 10 ? "Easy" : day <= 20 ? "Medium" : "Hard",
    questionCount: 1,
    xpReward: 100,
    source: "synthetic",
    dailyChallengeId: null,
    promptText: "Analyze the system log pattern and calculate the resultant state value.",
  };
}

/**
 * Question count for a day definition: `questionCount` is authoritative, with
 * `questionSpec: { count }` accepted as the authored sizing shape when set.
 */
function questionCountOf(daily: { questionCount: number; questionSpec: unknown }): number {
  const spec = daily.questionSpec as { count?: unknown } | null;
  if (spec && typeof spec === "object" && typeof spec.count === "number" && spec.count > 0) {
    return Math.min(spec.count, 20);
  }
  return Math.min(Math.max(1, daily.questionCount || 1), 20);
}

export async function getDayDefinition(day: number): Promise<DayDefinition> {
  const n = Math.min(Math.max(1, Number(day) || 1), TOTAL_DAYS);
  const daily = await prisma.dailyChallenge.findUnique({ where: { day: n } }).catch(() => null);
  if (daily) return definitionFromDaily(daily);
  return syntheticDay(n);
}

/** Maps a DailyChallenge row onto the lean DayDefinition contract. */
function definitionFromDaily(
  daily: {
    id: number;
    day: number;
    type: string;
    title: string;
    description: string;
    instructions: string;
    taskText: string | null;
    category: string | null;
    topic: string | null;
    difficulty: string;
    questionCount: number;
    questionSpec: unknown;
    xpReward: number;
  },
): DayDefinition {
  const spec = (daily.questionSpec && typeof daily.questionSpec === "object")
    ? (daily.questionSpec as { promptText?: string; hint?: string })
    : null;
  return {
    day: daily.day,
    type: daily.type || "puzzle",
    title: daily.title,
    description: daily.description,
    instructions: daily.instructions || "",
    taskText: daily.taskText,
    category: daily.category,
    topic: daily.topic,
    difficulty: daily.difficulty || "Medium",
    questionCount: questionCountOf(daily),
    xpReward: daily.xpReward || 50,
    source: "daily",
    dailyChallengeId: daily.id,
    promptText: spec?.promptText || null,
    hint: spec?.hint || null,
  };
}

export async function getProgramDays(): Promise<{ program: { id: number | null; name: string; totalDays: number } | null; days: DayDefinition[] }> {
  // One lean batch read for the full 30-day cycle (replaces 30 sequential awaits).
  const rows = await prisma.dailyChallenge
    .findMany({
      where: { day: { gte: 1, lte: TOTAL_DAYS } },
      select: {
        id: true,
        day: true,
        type: true,
        title: true,
        description: true,
        instructions: true,
        taskText: true,
        category: true,
        topic: true,
        difficulty: true,
        questionCount: true,
        questionSpec: true,
        xpReward: true,
      },
    })
    .catch(() => []);
  const byDay = new Map(rows.map((row) => [row.day, row]));

  const days: DayDefinition[] = [];
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const row = byDay.get(d);
    days.push(row ? definitionFromDaily(row) : syntheticDay(d));
  }
  return {
    program: {
      id: null,
      name: "CareerSphereAI 30-Day Challenge",
      totalDays: TOTAL_DAYS,
    },
    days,
  };
}

export async function getProgress(userId: number) {
  const sod = startOfDay();
  const [completedAttempts, completedSubmissions] = await Promise.all([
    prisma.challengeAttempt.findMany({
      where: { userId, status: "completed" },
      orderBy: { day: "asc" },
      select: { day: true, score: true, completedAt: true },
    }),
    prisma.challengeSubmission.findMany({
      where: { userId, isCorrect: true },
      orderBy: { day: "asc" },
      select: { day: true, score: true, submittedAt: true },
    }),
  ]);

  const attemptDays = completedAttempts.map((c) => ({
    day: c.day,
    score: c.score,
    completedAt: c.completedAt,
  }));
  const submissionDays = completedSubmissions.map((s) => ({
    day: s.day,
    score: s.score,
    completedAt: s.submittedAt,
  }));
  const combined = [...attemptDays, ...submissionDays];

  const completedDays = [...new Set(combined.map((c) => c.day))].sort((a, b) => a - b);
  const done = new Set(completedDays);
  let currentDay = 1;
  while (currentDay <= TOTAL_DAYS && done.has(currentDay)) currentDay += 1;
  if (currentDay > TOTAL_DAYS) currentDay = TOTAL_DAYS;
  const completedToday = combined.some((c) => c.completedAt && new Date(c.completedAt) >= sod);
  return { completed: combined, completedDays, currentDay, completedToday, startOfDay: sod };
}

export async function getDayQuestions(def: DayDefinition) {
  // DB-order options (randomize: false) so backend grading matches what the user saw.
  const res = await getRandomMcqs({ count: def.questionCount, randomize: false });
  return res.questions.map((q) => ({
    id: q.id,
    question: q.question,
    options: q.options,
    topic: q.topic,
    difficulty: q.difficulty,
  }));
}
