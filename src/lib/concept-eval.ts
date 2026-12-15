/**
 * Deterministic concept-level evaluation.
 *
 * Takes the server-side per-question review rows of a scored attempt (each
 * already compared against the stored answer key) and aggregates performance
 * per concept and per skill. Pure: no DB, no AI, deterministic for identical
 * input - every number cited anywhere traces to the user's own answers.
 *
 * Band contract (configured in testConfig):
 *   score >= CONCEPT_STRONG_SCORE                          → "strong"
 *   score >= CONCEPT_NEEDS_PRACTICE_SCORE (== pass)        → "needs-practice"
 *   score <  CONCEPT_NEEDS_PRACTICE_SCORE                  → "weak"
 *   questions < CONCEPT_MIN_EVIDENCE                       → "insufficient-evidence"
 *
 * Focus plan = weak concepts first (most wrong answers first), then
 * needs-practice (lowest score first); strong concepts stay out.
 */

import { classifyConcept, type ConceptMapping, UNMAPPED_CONCEPT_LABEL } from "./skill-concepts";
import {
  CONCEPT_MIN_EVIDENCE,
  CONCEPT_NEEDS_PRACTICE_SCORE,
  CONCEPT_STRONG_SCORE,
} from "./testConfig";

export type ConceptStatus = "strong" | "needs-practice" | "weak" | "insufficient-evidence";

/** One review row as produced by the scoring pipeline of a submitted session. */
export interface ConceptEvalQuestion {
  skillName: string;
  topic: string | null;
  difficulty?: string | null;
  question: string;
  options?: string[];
  answered: boolean;
  isCorrect: boolean;
  userAnswer: string | null;
  correctAnswer: string | null;
}

export interface ConceptMistake {
  question: string;
  userAnswer: string | null;
  correctAnswer: string | null;
  difficulty?: string | null;
}

export interface ConceptBucket {
  concept: string;
  /** skill-normalized display name the bucket belongs to. */
  skill: string;
  mapping: ConceptMapping;
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  /** Rounded percentage of answered questions that were correct. */
  score: number;
  status: ConceptStatus;
  mistakes: ConceptMistake[];
}

export interface ConceptFocusItem {
  concept: string;
  skill: string;
  status: Exclude<ConceptStatus, "strong">;
  wrong: number;
  score: number;
  /** 1 = highest priority within the plan. */
  priority: number;
  reason: string;
}

export interface SkillConceptReport {
  skill: string;
  overallScore: number;
  totalQuestions: number;
  correct: number;
  conceptCount: number;
  unmappedCount: number;
  concepts: ConceptBucket[];
  strongConcepts: string[];
  weakConcepts: string[];
  needsPracticeConcepts: string[];
  insufficientConcepts: string[];
  /** Deterministic priority-ordered focus list (weak first, then needs-practice). */
  focusPlan: ConceptFocusItem[];
}

export interface ConceptAnalysis {
  isPossible: boolean;
  reasons: string[];
  skills: SkillConceptReport[];
}

export function conceptStatusFor(total: number, score: number): ConceptStatus {
  if (total < CONCEPT_MIN_EVIDENCE) return "insufficient-evidence";
  if (score >= CONCEPT_STRONG_SCORE) return "strong";
  if (score >= CONCEPT_NEEDS_PRACTICE_SCORE) return "needs-practice";
  return "weak";
}

/** Deterministic reason text derived from the user's own answers. */
function reasonFor(bucket: ConceptBucket): string {
  const base = `${bucket.wrong} wrong of ${bucket.total} answered (${bucket.score}%).`;
  if (bucket.mistakes.length > 0) {
    const m = bucket.mistakes[0];
    const answerNote = m.userAnswer
      ? `You answered "${m.userAnswer}"`
      : `You left a question unanswered`;
    const correctNote = m.correctAnswer ? ` where the correct answer was "${m.correctAnswer}".` : ".";
    return `${base} ${answerNote}${correctNote}`;
  }
  if (bucket.unanswered > 0) return `${base} ${bucket.unanswered} question(s) unanswered - finish these first.`;
  return `${base} Practice more questions to exceed ${CONCEPT_NEEDS_PRACTICE_SCORE}% before moving on.`;
}

/**
 * Aggregate a scored review into per-skill, per-concept performance.
 *
 * Unanswered questions DO score a concept bucket (they carry the weakest
 * possible signal) but never classify it stronger; the overall skill score
 * stays exactly the server-computed one.
 */
export function buildConceptAnalysis(review: ConceptEvalQuestion[]): ConceptAnalysis {
  const valid = (Array.isArray(review) ? review : [])
    .filter((q) => q && typeof q === "object" && String(q.skillName || "").trim().length > 0 && String(q.question || "").trim().length > 0);
  const isPossible = valid.length > 0;

  interface Acc {
    concept: string;
    mapping: ConceptMapping;
    total: number;
    correct: number;
    unanswered: number;
    mistakes: ConceptMistake[];
  }

  const skills = new Map<string, {
    skill: string;
    total: number;
    correct: number;
    unmapped: number;
    byConcept: Map<string, Acc>;
  }>();

  for (const q of valid) {
    const skillName = String(q.skillName).trim();
    const skillKey = skillName.toLowerCase();
    let skillAcc = skills.get(skillKey);
    if (!skillAcc) {
      skillAcc = { skill: skillName, total: 0, correct: 0, unmapped: 0, byConcept: new Map() };
      skills.set(skillKey, skillAcc);
    }
    skillAcc.total += 1;
    skillAcc.correct += 1;

    const mapping = classifyConcept(skillName, q.topic, q.question, q.options ?? []);
    if (mapping.mapping === "unmapped") skillAcc.unmapped += 1;

    let acc = skillAcc.byConcept.get(mapping.concept);
    if (!acc) {
      acc = { concept: mapping.concept, mapping: mapping.mapping, total: 0, correct: 0, unanswered: 0, mistakes: [] };
      skillAcc.byConcept.set(mapping.concept, acc);
    }
    acc.total += 1;
    if (q.answered && q.isCorrect) acc.correct += 1;
    else if (!q.answered) acc.unanswered += 1;
    if (!q.isCorrect || !q.answered) {
      acc.mistakes.push({
        question: q.question,
        userAnswer: q.userAnswer,
        correctAnswer: q.correctAnswer,
        difficulty: q.difficulty ?? null,
      });
    }
  }

  const reports: SkillConceptReport[] = [];
  const reasons: string[] = [];

  for (const { skill, total, correct, unmapped, byConcept } of skills.values()) {
    if (unmapped === total && byConcept.size === 1) {
      reasons.push(`"${skill}" has no valid concept mapping yet - every question was recorded as unmapped for review.`);
    }

    const buckets: ConceptBucket[] = Array.from(byConcept.values()).map((acc) => {
      // Score convention matches the server: an unanswered question counts as
      // not-correct in the denominator (correct / asked, not correct / answered).
      const score = acc.total > 0 ? Math.round((acc.correct / acc.total) * 100) : 0;
      return {
        concept: acc.concept,
        skill,
        mapping: acc.mapping,
        total: acc.total,
        correct: acc.correct,
        wrong: acc.mistakes.length,
        unanswered: acc.unanswered,
        score,
        status: conceptStatusFor(acc.total, score),
        mistakes: acc.mistakes
          .slice()
          .sort((a, b) => (a.userAnswer === null ? -1 : b.userAnswer === null ? 1 : 0))
          .slice(0, 3),
      };
    });
    buckets.sort((a, b) => b.total - a.total || a.concept.localeCompare(b.concept));

    const strong = buckets.filter((b) => b.status === "strong").map((b) => b.concept);
    const weak = buckets.filter((b) => b.status === "weak").map((b) => b.concept);
    const needsPractice = buckets.filter((b) => b.status === "needs-practice").map((b) => b.concept);
    const insufficient = buckets.filter((b) => b.status === "insufficient-evidence").map((b) => b.concept);

    // Deterministic focus plan: weak first (wrong desc → score asc), then
    // needs-practice (score asc), then insufficient (size asc).
    const planSource: Array<{ b: ConceptBucket; status: ConceptFocusItem["status"] }> = [];
    for (const b of buckets) {
      if (b.status === "weak") planSource.push({ b, status: "weak" });
    }
    for (const b of buckets) {
      if (b.status === "needs-practice") planSource.push({ b, status: "needs-practice" });
    }
    for (const b of buckets) {
      if (b.status === "insufficient-evidence") planSource.push({ b, status: "insufficient-evidence" });
    }
    planSource.sort((x, y) => {
      const wx = x.status === "weak" ? 0 : x.status === "needs-practice" ? 1 : 2;
      const wy = y.status === "weak" ? 0 : y.status === "needs-practice" ? 1 : 2;
      if (wx !== wy) return wx - wy;
      if (x.b.wrong !== y.b.wrong) return y.b.wrong - x.b.wrong;
      if (x.b.score !== y.b.score) return x.b.score - y.b.score;
      return x.b.concept.localeCompare(y.b.concept);
    });
    const focusPlan: ConceptFocusItem[] = planSource.map(({ b, status }, i) => ({
      concept: b.concept,
      skill,
      status,
      wrong: b.wrong,
      score: b.score,
      priority: i + 1,
      reason: status === "insufficient-evidence"
        ? `Only ${b.total} question(s) covered this concept - the assessment needs more ${skill} questions on it before a reliable conclusion.`
        : reasonFor(b),
    }));

    reports.push({
      skill,
      overallScore: total > 0 ? Math.round((correct / total) * 100) : 0,
      totalQuestions: total,
      correct,
      conceptCount: buckets.length,
      unmappedCount: unmapped,
      concepts: buckets,
      strongConcepts: strong,
      weakConcepts: weak,
      needsPracticeConcepts: needsPractice,
      insufficientConcepts: insufficient,
      focusPlan,
    });
  }

  reports.sort((a, b) => a.overallScore - b.overallScore || a.skill.localeCompare(b.skill));

  if (!isPossible) reasons.push("No evaluable question records were provided.");
  return { isPossible, reasons, skills: reports };
}

/** Compact AI-context shape: only evidence that actually exists. */
export function conceptContextForAI(analysis: ConceptAnalysis): Array<{
  skill: string;
  overallScore: number;
  weak: Array<{ concept: string; wrong: number; score: number }>
  needsPractice: Array<{ concept: string; wrong: number; score: number }>
  insufficient: string[];
}> {
  return analysis.skills.map((s) => ({
    skill: s.skill,
    overallScore: s.overallScore,
    weak: s.concepts.filter((c) => c.status === "weak").map((c) => ({ concept: c.concept, wrong: c.wrong, score: c.score })),
    needsPractice: s.concepts.filter((c) => c.status === "needs-practice").map((c) => ({ concept: c.concept, wrong: c.wrong, score: c.score })),
    insufficient: s.insufficientConcepts,
  }));
}

export { UNMAPPED_CONCEPT_LABEL };
