export const MIXED_QUESTIONS = 50;
export const INDIVIDUAL_QUESTIONS = 30;

export const MIXED_CATEGORY_DISTRIBUTION: Array<{
  categoryPattern: string;
  count: number;
}> = [
  { categoryPattern: "%quant%", count: 20 },
  { categoryPattern: "%logic%", count: 15 },
  { categoryPattern: "%verbal%", count: 15 },
];

export interface PoolRow {
  id: number;
  question: string;
  options: unknown;
  correctAnswer: string;
  explanation: string | null;
  topic: string | null;
  subtopic: string | null;
  difficulty: string;
  category: string | null;
}

export interface StoredAptitudeQuestion {
  id: number;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
  subtopic?: string | null;
  difficulty: string;
  category: string;
}

export interface SelectResult {
  ok: boolean;
  available: number;
  requested: number;
  rows: PoolRow[];
  questions: StoredAptitudeQuestion[];
  totalAvailable: number;
  fallbackUsed: boolean;
}

export function isUsableQuestion(q: PoolRow | Record<string, unknown> | null | undefined): boolean {
  if (!q || typeof q !== "object") return false;
  const rec = q as Record<string, unknown>;
  const questionText = String(rec.question ?? "").trim();
  const answerText = String(rec.correctAnswer ?? "").trim();
  if (!questionText || !answerText) return false;
  const { list } = normalizeOptions(rec.options);
  return list.length >= 2;
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function isUiDifficulty(val: unknown): val is "easy" | "medium" | "hard" | "mixed" {
  if (typeof val !== "string") return false;
  return ["easy", "medium", "hard", "mixed"].includes(val.toLowerCase().trim());
}

export function dbDifficultyAliases(diff?: string | null): string[] {
  const d = (diff || "medium").toLowerCase().trim();
  if (d === "easy" || d === "basic") return ["Easy", "Basic", "easy", "basic"];
  if (d === "hard" || d === "advanced") return ["Hard", "Advanced", "hard", "advanced"];
  if (d === "mixed") return ["Easy", "Basic", "Medium", "Intermediate", "Hard", "Advanced"];
  return ["Medium", "Intermediate", "medium", "intermediate"];
}

export function normalizeOptions(options: unknown): { map: Record<string, string>; list: string[] } {
  const letters = ["A", "B", "C", "D", "E", "F"];
  const map: Record<string, string> = {};
  const list: string[] = [];

  if (Array.isArray(options)) {
    options.forEach((opt, idx) => {
      const val = String(opt ?? "").trim();
      list.push(val);
      map[letters[idx] ?? String(idx + 1)] = val;
    });
  } else if (options && typeof options === "object") {
    const entries = Object.entries(options as Record<string, unknown>);
    entries.forEach(([k, v], idx) => {
      const val = String(v ?? "").trim();
      list.push(val);
      const key = letters.includes(k.toUpperCase()) ? k.toUpperCase() : letters[idx] ?? k;
      map[key] = val;
    });
  }
  return { map, list };
}

export function resolveCorrectAnswer(
  raw: unknown,
  optionsMapOrList: Record<string, string> | string[],
): { letter: string | null; text: string } {
  const map = Array.isArray(optionsMapOrList) ? normalizeOptions(optionsMapOrList).map : optionsMapOrList;
  const str = String(raw ?? "").trim();
  const upper = str.toUpperCase();

  if (map[upper]) {
    return { letter: upper, text: map[upper] };
  }
  for (const [k, v] of Object.entries(map)) {
    if (v.toLowerCase() === str.toLowerCase()) {
      return { letter: k, text: v };
    }
  }
  return { letter: null, text: str };
}

export function gradeAnswer(
  submitted: unknown,
  optionsMap: Record<string, string>,
  correctLetter: string | null,
  correctText: string,
): boolean {
  const userAns = String(submitted ?? "").trim();
  if (!userAns) return false;
  const resolved = resolveCorrectAnswer(userAns, optionsMap);
  if (correctLetter && resolved.letter && resolved.letter.toUpperCase() === correctLetter.toUpperCase()) {
    return true;
  }
  return (
    userAns.toLowerCase() === correctText.toLowerCase() ||
    resolved.text.toLowerCase() === correctText.toLowerCase()
  );
}

export function toStoredQuestion(
  q: PoolRow | StoredAptitudeQuestion | Record<string, unknown>,
  idx = 0,
): StoredAptitudeQuestion {
  const rec = q as Record<string, unknown>;
  const { map, list } = normalizeOptions(rec.options);
  return {
    id: Number(rec.id ?? idx + 1),
    question: String(rec.question ?? ""),
    options: list,
    correctAnswer: resolveCorrectAnswer(rec.correctAnswer, map).text,
    explanation: String(rec.explanation ?? ""),
    topic: String(rec.topic ?? "General Aptitude"),
    subtopic: rec.subtopic ? String(rec.subtopic) : null,
    difficulty: String(rec.difficulty ?? "Medium"),
    category: String(rec.category ?? "Quantitative Aptitude"),
  };
}

export function toClientQuestion(q: PoolRow | StoredAptitudeQuestion) {
  const options = Array.isArray(q.options) && q.options.every((x) => typeof x === "string")
    ? (q.options as string[])
    : normalizeOptions(q.options).list;
  return {
    id: q.id,
    question: q.question,
    options,
    topic: String(q.topic ?? "General Aptitude"),
    subtopic: q.subtopic ?? null,
    difficulty: q.difficulty,
    category: String(q.category ?? "Quantitative Aptitude"),
  };
}
