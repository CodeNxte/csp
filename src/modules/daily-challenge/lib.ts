import fs from "fs";
import path from "path";
import { prisma } from "@/server/db";

export const TOTAL_DAYS = 30;

export function endOfDay(date: Date = new Date()): Date {
  const d = new Date(date);
  d.setUTCHours(23, 59, 59, 999);
  return d;
}

interface RawChallenge {
  day: number;
  type?: string;
  title: string;
  description: string;
  instructions?: string;
  taskText?: string;
  category?: string;
  topic?: string;
  difficulty?: string;
  xpReward?: number;
  questionSpec?: Record<string, unknown>;
}

function loadChallengeDataset(): RawChallenge[] {
  const p = path.join(process.cwd(), "data-management/datasets/daily-challenges/source/daily-challenges.json");
  if (fs.existsSync(p)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(p, "utf8"));
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.challenges) ? parsed.challenges : [];
      if (arr.length > 0) return arr;
    } catch {
      /* fallback */
    }
  }
  return Array.from({ length: TOTAL_DAYS }, (_, i) => ({
    day: i + 1,
    type: "puzzle",
    title: `Day ${i + 1}: Technical Debugging & Logic Puzzle`,
    description: "Analyze the system clue and submit the exact output or root cause.",
    instructions: "Read the problem carefully and enter a concise technical answer.",
    taskText: `A distributed worker processes event ID #${100 + i} twice after a timeout retry. What database guarantee prevents duplicate side-effects?`,
    category: "System Reliability",
    topic: "Idempotency",
    difficulty: i < 10 ? "Easy" : i < 20 ? "Medium" : "Hard",
    xpReward: 60 + i * 5,
    questionSpec: { expectedAnswerPattern: "idempotency|idempotent|unique constraint|deduplication" },
  }));
}

export async function getProgramDays() {
  const dataset = loadChallengeDataset();
  const days = dataset.slice(0, TOTAL_DAYS).map((d, idx) => ({
    day: Number(d.day ?? idx + 1),
    title: d.title,
    type: d.type ?? "puzzle",
    category: d.category ?? "Technical Logic",
    topic: d.topic ?? "Problem Solving",
    difficulty: d.difficulty ?? "Medium",
    xpReward: d.xpReward ?? 75,
  }));
  return { program: days, days };
}

export async function getDayDefinition(day: number) {
  const dbRow = await prisma.dailyChallenge.findUnique({ where: { day } }).catch(() => null);
  if (dbRow) {
    return {
      id: dbRow.id,
      dailyChallengeId: dbRow.id as number | null,
      day: dbRow.day,
      type: dbRow.type,
      title: dbRow.title,
      description: dbRow.description,
      instructions: dbRow.instructions,
      taskText: dbRow.taskText,
      category: dbRow.category,
      topic: dbRow.topic,
      difficulty: dbRow.difficulty,
      xpReward: dbRow.xpReward,
      questionCount: dbRow.questionCount,
      questionSpec: dbRow.questionSpec,
    };
  }
  const dataset = loadChallengeDataset();
  const item = dataset.find((d) => Number(d.day) === day) ?? dataset[0];
  return {
    id: day,
    dailyChallengeId: null as number | null,
    day,
    type: item.type ?? "puzzle",
    title: item.title,
    description: item.description,
    instructions: item.instructions ?? "",
    taskText: item.taskText ?? item.description,
    category: item.category ?? "Logic & Systems",
    topic: item.topic ?? "Problem Solving",
    difficulty: item.difficulty ?? "Medium",
    xpReward: item.xpReward ?? 75,
    questionCount: 1,
    questionSpec: item.questionSpec ?? { expectedAnswerPattern: "" },
  };
}

export async function getDayQuestions(dayOrDef: number | Awaited<ReturnType<typeof getDayDefinition>>) {
  const def = typeof dayOrDef === "number" ? await getDayDefinition(dayOrDef) : dayOrDef;
  return [
    {
      id: def.day,
      day: def.day,
      prompt: def.taskText || def.description,
      title: def.title,
      type: def.type,
    },
  ];
}

export async function getProgress(userId: number) {
  const [submissions, attempts] = await Promise.all([
    prisma.challengeSubmission
      .findMany({ where: { userId, isCorrect: true }, select: { day: true, submittedAt: true } })
      .catch(() => []),
    prisma.challengeAttempt
      .findMany({ where: { userId, status: "completed" }, select: { day: true, completedAt: true } })
      .catch(() => []),
  ]);

  const completedSet = new Set<number>();
  const todayKey = new Date().toISOString().slice(0, 10);
  let completedToday = false;

  for (const s of submissions) {
    completedSet.add(s.day);
    if (s.submittedAt && new Date(s.submittedAt).toISOString().slice(0, 10) === todayKey) {
      completedToday = true;
    }
  }
  for (const a of attempts) {
    completedSet.add(a.day);
    if (a.completedAt && new Date(a.completedAt).toISOString().slice(0, 10) === todayKey) {
      completedToday = true;
    }
  }

  const completedDays = Array.from(completedSet).sort((a, b) => a - b);
  let currentDay = 1;
  while (completedSet.has(currentDay) && currentDay < TOTAL_DAYS) {
    currentDay += 1;
  }

  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  return {
    currentDay,
    completedDays,
    completedToday,
    totalDays: TOTAL_DAYS,
    startOfDay: startOfDay.toISOString(),
  };
}
