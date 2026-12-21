import "server-only";

import { prisma } from "@/server/db";

type Rec = Record<string, unknown>;

function rec(value: unknown): Rec {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Rec) : {};
}

function optionsOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  return Object.values(rec(value)).map(String);
}

function normalizeDifficulty(value: unknown): "Easy" | "Medium" | "Hard" {
  const key = String(value || "medium").toLowerCase();
  if (["basic", "beginner", "elementary", "easy"].includes(key)) return "Easy";
  if (["hard", "advanced", "expert", "pro"].includes(key)) return "Hard";
  return "Medium";
}

type Mcq = {
  id: number;
  question: string;
  options: string[];
  topic: string;
  subtopic: string | null;
  category: string;
  difficulty: "Easy" | "Medium" | "Hard";
  explanation: string | null;
  correctAnswer: string | null;
  correctAnswerIndex: number;
};

let questionCache: Mcq[] | null = null;
let metaCache: Record<string, unknown> | null = null;
let cacheLoadedAt = 0;
const CACHE_TTL_MS = 5 * 60 * 1000;

async function buildQuestionCache(): Promise<Mcq[]> {
  const cacheExpired = Date.now() - cacheLoadedAt > CACHE_TTL_MS;
  if (questionCache && !cacheExpired) return questionCache;
  const rows = await prisma.aptitudeQuestion.findMany({ where: { status: "active" }, orderBy: { createdAt: "asc" }, take: 5000 });
  questionCache = rows.flatMap((row) => {
    const object = rec(row.options);
    const keys = Object.keys(object);
    const options = optionsOf(object);
    const correctIndex = keys.indexOf(String(row.correctAnswer || "").trim().toUpperCase());
    if (!row.question || options.length < 2 || correctIndex < 0) return [];
    return [{
      id: row.id,
      question: row.question,
      options,
      topic: row.topic || "General",
      subtopic: row.subtopic,
      category: row.category || "General",
      difficulty: normalizeDifficulty(row.level || row.difficulty),
      explanation: row.explanation,
      correctAnswer: options[correctIndex],
      correctAnswerIndex: correctIndex,
    }];
  });
  cacheLoadedAt = Date.now();
  metaCache = null;
  return questionCache;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function getRandomMcqs(options: {
  count?: number;
  topic?: string;
  subtopic?: string;
  category?: string;
  difficulty?: string;
  search?: string;
  includeAnswers?: boolean;
  randomize?: boolean;
} = {}) {
  let pool = await buildQuestionCache();
  const contains = (value: string | null, query: string) => Boolean(value && value.toLowerCase().includes(query.toLowerCase()));
  if (options.topic) pool = pool.filter((q) => contains(q.topic, options.topic!));
  if (options.subtopic) pool = pool.filter((q) => contains(q.subtopic, options.subtopic!));
  if (options.category) pool = pool.filter((q) => contains(q.category, options.category!));
  if (options.difficulty && options.difficulty !== "All") {
    const wanted = normalizeDifficulty(options.difficulty);
    pool = pool.filter((q) => q.difficulty === wanted);
  }
  if (options.search) pool = pool.filter((q) => contains(q.question, options.search!));
  const totalAvailable = pool.length;
  const selected = shuffle(pool).slice(0, Math.min(Math.max(1, Number(options.count) || 10), 100));
  const includeAnswers = options.includeAnswers === true;
  const randomize = options.randomize !== false;
  const questions = selected.map((q, index) => {
    let outputOptions = q.options;
    let outputIndex = q.correctAnswerIndex;
    if (randomize && outputOptions.length > 1) {
      const indexed = outputOptions.map((option, optionIndex) => ({ option, optionIndex }));
      const shuffledIndexed = shuffle(indexed);
      outputOptions = shuffledIndexed.map((item) => item.option);
      outputIndex = shuffledIndexed.findIndex((item) => item.optionIndex === q.correctAnswerIndex);
    }
    return {
      id: q.id,
      index,
      question: q.question,
      options: outputOptions,
      topic: q.topic,
      subtopic: q.subtopic,
      category: q.category,
      difficulty: q.difficulty,
      correctAnswer: includeAnswers ? outputOptions[outputIndex] ?? null : null,
      correctAnswerIndex: includeAnswers ? outputIndex : null,
      explanation: includeAnswers ? q.explanation : null,
    };
  });
  return { questions, totalAvailable, requested: Math.min(Number(options.count) || 10, 100), returned: questions.length };
}

export async function scoreMcqAnswers(
  questions: Array<{ id: number }>,
  answers: Array<{ questionId: number; selectedIndex: number }>,
) {
  const ids = [...new Set((Array.isArray(questions) ? questions : []).map((q) => Number(q?.id)).filter(Number.isSafeInteger))];
  const rows = await prisma.aptitudeQuestion.findMany({ where: { id: { in: ids }, status: "active" } });
  const byId = new Map<number, (typeof rows)[number] & { options: string[]; correctIndex: number; correctAnswer: string | null }>();
  for (const row of rows) {
    const object = rec(row.options);
    const keys = Object.keys(object);
    const options = optionsOf(object);
    const correctIndex = keys.indexOf(String(row.correctAnswer || "").trim().toUpperCase());
    byId.set(row.id, { ...row, options, correctIndex, correctAnswer: options[correctIndex] ?? null });
  }
  const answerMap = new Map((Array.isArray(answers) ? answers : []).map((a) => [Number(a?.questionId), Number(a?.selectedIndex)]));
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;
  const review = ids.flatMap((id, index) => {
    const q = byId.get(id);
    if (!q) return [];
    const selectedIndex = answerMap.get(id) ?? null;
    const valid = selectedIndex !== null && selectedIndex >= 0 && selectedIndex < q.options.length;
    const selectedText = valid ? q.options[selectedIndex] : null;
    const isCorrect = selectedText === q.correctAnswer;
    if (selectedIndex === null || !valid) unanswered += 1;
    else if (isCorrect) correct += 1;
    else wrong += 1;
    return [{
      questionId: id,
      index,
      question: q.question,
      options: q.options,
      topic: q.topic,
      subtopic: q.subtopic,
      difficulty: q.difficulty,
      selected: valid ? selectedIndex : null,
      selectedText,
      isCorrect,
      correctAnswer: q.correctAnswer,
      correctAnswerIndex: q.correctIndex,
      explanation: q.explanation,
    }];
  });
  const total = questions.length || 1;
  return { correct, wrong, unanswered, score: Math.round((correct / total) * 100), review, totalQuestions: total };
}

export async function getMcqMeta() {
  if (metaCache) return metaCache;
  const questions = await buildQuestionCache();
  const topics = [...new Set(questions.map((q) => q.topic))].sort();
  const categories = [...new Set(questions.map((q) => q.category))].sort();
  const subtopics = [...new Set(questions.map((q) => q.subtopic).filter((v): v is string => Boolean(v)))].sort();
  const difficultyCounts = { Easy: 0, Medium: 0, Hard: 0 };
  const topicCounts: Record<string, number> = {};
  const subtopicCounts: Record<string, number> = {};
  for (const q of questions) {
    difficultyCounts[q.difficulty] += 1;
    topicCounts[q.topic] = (topicCounts[q.topic] || 0) + 1;
    if (q.subtopic) subtopicCounts[q.subtopic] = (subtopicCounts[q.subtopic] || 0) + 1;
  }
  metaCache = {
    totalQuestions: questions.length,
    topics,
    categories,
    subtopics,
    difficulties: ["Easy", "Medium", "Hard"],
    difficultyCounts,
    topTopics: Object.entries(topicCounts).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([name]) => name),
    subtopicCounts,
  };
  return metaCache;
}

export function clearMcqCache() {
  questionCache = null;
  metaCache = null;
  cacheLoadedAt = 0;
}

