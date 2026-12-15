/**
 * Shared aptitude question-pool helpers (pure, client-safe).
 *
 * These functions have no database dependency and are safe to import from
 * Client Components, stores, and hooks.
 */

// ─── Question counts ─────────────────────────────────────────────────────────

/** Mixed Practice Mode: exactly 50 questions (20 Quant + 15 Logical + 15 Verbal). */
export const MIXED_QUESTIONS = 50;

/** Individual Topic Mode: exactly 30 questions. */
export const INDIVIDUAL_QUESTIONS = 30;

/** Mixed mode category distribution. */
export const MIXED_CATEGORY_DISTRIBUTION: Array<{
  categoryPattern: string;
  count: number;
}> = [
  { categoryPattern: "%quant%", count: 20 }, // Quantitative Aptitude
  { categoryPattern: "%logic%", count: 15 }, // Logical Reasoning
  { categoryPattern: "%verbal%", count: 15 }, // Verbal Ability
];

// ─── Difficulty mapping ──────────────────────────────────────────────────────

/**
 * The database stores difficulty as "Easy" / "Medium" / "Hard" (see seed.ts and
 * the AptitudeMCQ dataset files). Some legacy rows may use "Basic" /
 * "Intermediate" / "Advanced". We accept both forms with case-insensitive
 * matching so queries never return 0 due to casing or naming mismatches.
 */
export const DIFFICULTY_ALIASES: Record<string, string[]> = {
  easy: ["Easy", "Basic"],
  medium: ["Medium", "Intermediate"],
  hard: ["Hard", "Advanced"],
  mixed: [],
  adaptive: [],
  all: [],
};

export type UiDifficulty = "easy" | "medium" | "hard" | "mixed" | "adaptive" | "all";

export const UI_DIFFICULTIES: Array<{ id: UiDifficulty; label: string }> = [
  { id: "easy", label: "Easy" },
  { id: "medium", label: "Medium" },
  { id: "hard", label: "Hard" },
  { id: "mixed", label: "Mixed" },
] as const;

export function isUiDifficulty(v: unknown): v is UiDifficulty {
  return (
    typeof v === "string" &&
    ["easy", "medium", "hard", "mixed", "adaptive", "all"].includes(v.toLowerCase())
  );
}

export function dbDifficultyAliases(ui: string): string[] {
  const key = ui.toLowerCase();
  return DIFFICULTY_ALIASES[key] ?? DIFFICULTY_ALIASES.medium;
}

export function hasDifficultyFilter(ui: string): boolean {
  return ["easy", "medium", "hard"].includes(ui.toLowerCase());
}

export function timeModeLabel(mode: string): string {
  if (mode === "untimed") return "Untimed";
  if (mode === "s30") return "30 Seconds";
  return "1 Minute";
}

// ─── Option normalization ────────────────────────────────────────────────────

export type NormalizedOptions = { array: string[]; map: Record<string, string> };

/**
 * Options are stored either as `{A,B,C,D}` or as `["a","b","c","d"]`.
 * Returns the display array plus a letter->text map used for grading.
 */
export function normalizeOptions(raw: unknown): NormalizedOptions {
  const array: string[] = [];
  const map: Record<string, string> = {};
  if (Array.isArray(raw)) {
    raw.forEach((value, index) => {
      if (value === null || value === undefined || value === "") return;
      const key = String.fromCharCode(65 + index);
      array.push(String(value));
      map[key] = String(value);
    });
  } else if (typeof raw === "object" && raw !== null) {
    const rec = raw as Record<string, unknown>;
    for (const key of Object.keys(rec).sort()) {
      const value = rec[key];
      if (value === null || value === undefined || value === "") continue;
      array.push(String(value));
      map[String(key).toUpperCase()] = String(value);
    }
  }
  return { array, map };
}

export type PoolRow = {
  id: number;
  question: string;
  options: unknown;
  correctAnswer: string;
  explanation: string | null;
  topic: string | null;
  subtopic: string | null;
  difficulty: string;
  category: string | null;
};

export type SelectResult =
  | { ok: true; rows: PoolRow[]; available: number }
  | { ok: false; available: number; requested: number };

/**
 * A question is only usable when it has real question text, at least two
 * options, and a correct answer that resolves against those options.
 */
export function isUsableQuestion(row: PoolRow): boolean {
  if (!row.question || !row.question.trim()) return false;
  const { array, map } = normalizeOptions(row.options);
  if (array.length < 2) return false;
  const key = String(row.correctAnswer ?? "").trim();
  if (!key) return false;
  if (map[key.toUpperCase()]) return true;
  if (/^\d+$/.test(key)) return Number(key) < array.length;
  return false;
}

/**
 * Shuffle an array in place (Fisher-Yates).
 */
export function shuffle<T>(array: T[]): T[] {
  const a = [...array];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Resolve a stored `correctAnswer` against the letter->text option map. */
export function resolveCorrectAnswer(
  rawCorrect: unknown,
  optionsMap: Record<string, string>,
): { letter: string | null; text: string | null } {
  if (rawCorrect === null || rawCorrect === undefined || rawCorrect === "") {
    return { letter: null, text: null };
  }
  const value = String(rawCorrect).trim();
  const upper = value.toUpperCase();
  if (Object.prototype.hasOwnProperty.call(optionsMap, upper)) {
    return { letter: upper, text: optionsMap[upper] };
  }
  const entry = Object.entries(optionsMap).find(([, text]) => text.trim() === value);
  if (entry) return { letter: entry[0], text: entry[1] };
  return { letter: upper, text: null };
}

/** Compare a submitted answer (letter, text or numeric index) with the key. */
export function gradeAnswer(
  submitted: unknown,
  optionsMap: Record<string, string>,
  correctLetter: string | null,
  correctText: string | null,
): boolean {
  if (submitted === null || submitted === undefined || submitted === "") return false;
  const raw = String(submitted).trim();
  const upper = raw.toUpperCase();
  if (upper.length === 1 && Object.prototype.hasOwnProperty.call(optionsMap, upper)) {
    return upper === correctLetter;
  }
  if (upper === "NULL" || upper === "UNDEFINED" || upper === "SKIPPED" || /^[A-Z]$/.test(upper)) {
    return upper === correctLetter;
  }
  if (correctText !== null && raw === correctText.trim()) return true;
  const entry = Object.entries(optionsMap).find(([, text]) => text.trim() === raw);
  if (entry) return entry[0] === correctLetter;
  if (/^\d+$/.test(raw)) {
    const idx = Number(raw);
    if (idx >= 0 && idx < Object.keys(optionsMap).length) {
      return String.fromCharCode(65 + idx) === correctLetter;
    }
  }
  return false;
}

/** Question shape sent to the client (never includes the answer key). */
export function toClientQuestion(row: PoolRow, index: number) {
  const { array } = normalizeOptions(row.options);
  return {
    id: row.id,
    questionId: row.id,
    index,
    question: row.question,
    options: array,
    topic: row.topic || "General",
    subtopic: row.subtopic,
    difficulty: row.difficulty,
    category: row.category,
  };
}

/** Question shape persisted on the attempt for authoritative grading. */
export function toStoredQuestion(row: PoolRow) {
  const { map } = normalizeOptions(row.options);
  return {
    id: row.id,
    question: row.question,
    options: map,
    correctAnswer: row.correctAnswer,
    explanation: row.explanation,
    topic: row.topic,
    subtopic: row.subtopic,
    difficulty: row.difficulty,
    category: row.category,
  };
}
