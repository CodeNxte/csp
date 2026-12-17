export const MIXED_QUESTIONS = 50;
export const INDIVIDUAL_QUESTIONS = 30;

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
  rows: StoredAptitudeQuestion[];
  questions: StoredAptitudeQuestion[];
  totalAvailable: number;
  fallbackUsed: boolean;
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
  q: StoredAptitudeQuestion | Record<string, unknown>,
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

export function toClientQuestion(q: StoredAptitudeQuestion) {
  return {
    id: q.id,
    question: q.question,
    options: q.options,
    topic: q.topic,
    subtopic: q.subtopic ?? null,
    difficulty: q.difficulty,
    category: q.category,
  };
}
