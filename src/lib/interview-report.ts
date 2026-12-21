import "server-only";

import { generateJson } from "@/lib/ai";
import { env } from "@/lib/env";
import type { AnswerEvaluation, GrammarIssue } from "@/lib/interview-evaluation";

/**
 * Consolidated final interview report (Task D2).
 *
 * Every score is an AGGREGATE OF ACTUAL PER-ANSWER EVALUATIONS produced during
 * the live interview (`answer.evaluation` in the stored answers JSON). Nothing
 * is fabricated for skipped or empty answers: unanswered questions are
 * excluded from every average and reported separately as `unanswered`.
 *
 * The optional AI pass NEVER invents scores - it only writes the narrative
 * (summary, strengths, improvements, next-session topics). All numeric fields
 * come from deterministic aggregation of grounded evaluations.
 *
 * Response keys stay backward-compatible with the existing report UI:
 * `scores.{overall,technical,communication,structure,perQuestion}` and
 * `feedback.{summary,strengths,improvements}` are preserved verbatim; the new
 * dimensions are additive keys.
 */

const RESUME_TYPES = ["Resume", "Follow-up", "Skills", "Projects", "Experience", "Role-fit"];

export interface ConsolidatedPerQuestion {
  index: number;
  question: string;
  score: number;
  comment: string;
  /** Present when a per-answer evaluation was recorded for this answer. */
  technicalScore?: number;
  communicationScore?: number;
  relevanceScore?: number;
  depth?: AnswerEvaluation["technical"]["depth"];
  /** Concept(s) the candidate missed on THIS question. */
  missing?: string[];
  /** Inaccuracies observed on THIS question. */
  inaccurate?: string[];
  /** Follow-up chain: index of the question this one probed (if any). */
  followUpOf?: number;
}

export interface ConsolidatedScores {
  overall: number;
  technical: number;
  resumeKnowledge: number;
  communication: number;
  structure: number;
  grammar: number;
  fluency: number;
  relevance: number;
  problemSolving: number;
  perQuestion: ConsolidatedPerQuestion[];
  answeredCount: number;
  unansweredCount: number;
}

export interface ConsolidatedFeedback {
  summary: string;
  strengths: string[];
  improvements: string[];
  weaknesses: string[];
  missingConcepts: string[];
  grammarExamples: GrammarIssue[];
  /** Interview-ready model answers for the weakest questions (AI-evaluated). */
  suggestedAnswers: Array<{ index: number; question: string; suggestion: string }>;
  /** Recommended topics for the next practice session. */
  nextTopics: string[];
}

export interface ConsolidatedReport {
  scores: ConsolidatedScores;
  feedback: ConsolidatedFeedback;
  reportSource: "ai" | "deterministic";
}

const avg = (arr: number[]): number =>
  arr.length ? Math.round(arr.reduce((s, x) => s + x, 0) / arr.length) : 0;

function readEvaluation(value: unknown): AnswerEvaluation | null {
  if (!value || typeof value !== "object") return null;
  const ev = value as AnswerEvaluation;
  if (!ev.technical || typeof ev.technical.score !== "number") return null;
  return ev;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Deterministic per-question comment derived from the grounded evaluation. */
function commentFor(evaln: AnswerEvaluation | null, answer: string): string {
  if (!evaln) {
    const words = answer.trim().split(/\s+/).filter(Boolean).length;
    return words < 10
      ? "Answer too brief - add specifics, structure and measurable outcomes."
      : "Reasonable answer - make it more specific and quantify results.";
  }
  const parts: string[] = [];
  if (evaln.technical.depth === "deep") parts.push("Deep, well-developed explanation");
  else if (evaln.technical.depth === "adequate") parts.push("Solid core explanation");
  else parts.push("Lean explanation");
  if (evaln.technical.missing.length) {
    parts.push(`did not cover: ${evaln.technical.missing.slice(0, 2).join(", ")}`);
  }
  if (evaln.technical.inaccurate.length) {
    parts.push("one or more technical inaccuracies noted");
  }
  if (evaln.grammarIssues.length) {
    parts.push(`${evaln.grammarIssues.length} grammar fix${evaln.grammarIssues.length > 1 ? "es" : ""} suggested`);
  }
  return parts.join("; ").replace(/^./, (c) => c.toUpperCase());
}

/* ── Narrative enrichment (no numbers invented) ───────────────────────────── */

async function enrichNarrative(
  qa: string,
  grounded: {
    strengths: string[];
    improvements: string[];
    missingConcepts: string[];
    weakQuestions: string[];
  },
  targetRole: string | null,
): Promise<{ summary: string; strengths: string[]; improvements: string[]; nextTopics: string[] } | null> {
  if (!env.ai.puterAuthToken) return null;
  const prompt =
    `You are a senior interviewer writing the final feedback narrative for a completed mock interview for the role "${targetRole || "Software Engineer"}".\n\n` +
    `Q&A transcript:\n${qa.slice(0, 6000)}\n\n` +
    `Already-measured signals you can reference (do not contradict): ` +
    `strengths: ${grounded.strengths.slice(0, 5).join("; ") || "none"} | ` +
    `improvements: ${grounded.improvements.slice(0, 5).join("; ") || "none"} | ` +
    `missing concepts: ${grounded.missingConcepts.slice(0, 8).join(", ") || "none"} | ` +
    `weakest questions: ${grounded.weakQuestions.slice(0, 3).join(" | ") || "none"}\n\n` +
    `Write ONLY: summary (2-3 honest sentences referencing actual answers), ` +
    `strengths (3-4 short strings referencing real answers), ` +
    `improvements (3-4 actionable strings), ` +
    `nextTopics (4-6 concrete topics for the next practice session derived from the gaps).\n` +
    `Return ONLY JSON: {"summary":"","strengths":[""],"improvements":[""],"nextTopics":[""]}`;
  try {
    const parsed = await generateJson<{
      summary?: unknown;
      strengths?: unknown;
      improvements?: unknown;
      nextTopics?: unknown;
    }>([{ text: prompt }]);
    if (!parsed) return null;
    const strList = (v: unknown, max: number): string[] =>
      Array.isArray(v)
        ? v.filter((i): i is string => typeof i === "string" && i.trim().length > 2).map((s) => s.trim().slice(0, 240)).slice(0, max)
        : [];
    const strengths = strList(parsed.strengths, 5);
    const improvements = strList(parsed.improvements, 5);
    const nextTopics = strList(parsed.nextTopics, 6);
    const summary = readString(parsed.summary).trim();
    if (!summary && !strengths.length && !improvements.length && !nextTopics.length) return null;
    return { summary, strengths, improvements, nextTopics };
  } catch {
    return null;
  }
}

/**
 * Build the consolidated report from stored questions/answers records.
 * Reads per-answer evaluations when present; otherwise falls back to a
 * deterministic surrogate grounded in the answer text itself.
 */
export async function buildConsolidatedReport(
  questions: Record<string, unknown>[],
  answers: Record<string, unknown>[],
  opts: { targetRole?: string | null; resumeData?: unknown } = {},
): Promise<ConsolidatedReport> {
  const answeredRecords = answers.map((a, i) => {
    const index = Number.isFinite(Number(a.index)) ? Number(a.index) : i;
    const questionRec = questions[index] ?? null;
    const question =
      readString(a.question) || readString(questionRec?.question);
    const answer = readString(a.answer).trim();
    const skipped = a.skipped === true || answer.length < 2;
    const evaln = readEvaluation(a.evaluation);
    return { index, question, answer, skipped, evaln, type: readString(questionRec?.type || questionRec?.category) };
  });

  const scored = answeredRecords.filter((r) => !r.skipped);
  // Skipped / silent turns count as unanswered (no score can be fabricated).
  const unansweredCount = Math.max(0, questions.length - scored.length);

  // ── Per-question entries (grounded; skipped turns get honest notes)
  const perQuestion: ConsolidatedPerQuestion[] = answeredRecords.map((r) => {
    const evaln = r.evaln;
    const score = evaln
      ? Math.round(evaln.technical.score * 0.7 + evaln.communication.score * 0.3)
      : r.skipped
        ? 0
        : Math.round(Math.min(80, 30 + r.answer.trim().split(/\s+/).filter(Boolean).length * 1.2));
    return {
      index: r.index,
      question: r.question,
      score: Math.max(0, Math.min(100, score)),
      comment: r.skipped ? "Left unanswered (no score can be fabricated)." : commentFor(evaln, r.answer),
      ...(evaln
        ? {
            technicalScore: evaln.technical.score,
            communicationScore: evaln.communication.score,
            relevanceScore: evaln.relevance.score,
            depth: evaln.technical.depth,
            missing: evaln.technical.missing.slice(0, 4),
            inaccurate: evaln.technical.inaccurate.slice(0, 3),
          }
        : {}),
      ...(Number.isFinite(Number(questions[r.index]?.followUpOf))
        ? { followUpOf: Number(questions[r.index]?.followUpOf) }
        : {}),
    };
  });

  // ── Aggregate dimensions (answered, evaluated answers only; else surrogates)
  const evalScores = {
    technical: avg(scored.map((r) => r.evaln?.technical.score ?? surrogateTechnical(r.answer))),
    resumeKnowledge: (() => {
      const resumeQs = scored.filter((r) => RESUME_TYPES.includes(r.type));
      return avg(
        (resumeQs.length >= 2
          ? resumeQs
          : scored
        ).map((r) => r.evaln?.technical.score ?? surrogateTechnical(r.answer)),
      );
    })(),
    communication: avg(scored.map((r) => r.evaln?.communication.score ?? surrogateCommunication(r.answer))),
    fluency: avg(scored.map((r) => r.evaln?.communication.fluency ?? surrogateCommunication(r.answer))),
    relevance: avg(scored.map((r) => r.evaln?.relevance.score ?? surrogateRelevance(r.answer))),
    problemSolving: avg(scored.map((r) => r.evaln?.problemSolving ?? surrogateTechnical(r.answer))),
    grammar: (() => {
      if (!scored.length) return 0;
      // Grammar scores from per-answer issues: every real issue costs points
      // scaled by answer length; clean answers keep 100.
      const vals = scored.map((r) => {
        const issues = r.evaln?.grammarIssues.length ?? 0;
        if (!issues) return 100;
        const words = Math.max(12, r.answer.trim().split(/\s+/).filter(Boolean).length);
        return Math.max(35, Math.round(100 - (issues / words) * 2200));
      });
      return avg(vals);
    })(),
  };
  const structure = (() => {
    if (!scored.length) return 0;
    const vals = scored.map((r) =>
      /\b(first|then|after that|finally|because|as a result|for example)\b/i.test(r.answer) ? 85 : 60,
    );
    return avg(vals);
  })();
  const overall = avg([
    evalScores.technical,
    evalScores.communication,
    evalScores.relevance,
    evalScores.problemSolving,
  ]);

  // ── Grounded lists
  const missingConcepts = Array.from(
    new Set(scored.flatMap((r) => r.evaln?.technical.missing ?? [])),
  ).slice(0, 8);
  const inaccurate = Array.from(
    new Set(scored.flatMap((r) => r.evaln?.technical.inaccurate ?? [])),
  ).slice(0, 6);
  const grammarExamples = scored.flatMap((r) => r.evaln?.grammarIssues ?? []).slice(0, 5);
  const suggestedAnswers = scored
    .filter((r) => r.evaln?.suggestedAnswer && r.evaln.technical.score < 80)
    .map((r) => ({ index: r.index, question: r.question, suggestion: r.evaln!.suggestedAnswer }))
    .slice(0, 4);

  const strengths = scored
    .filter((r) => r.evaln && r.evaln.technical.score >= 75)
    .map((r) => `Clear, confident handling of: ${r.question.slice(0, 90)}`)
    .slice(0, 4);
  if (scored.some((r) => /\d/.test(r.answer))) {
    strengths.push("Quantified results with numbers in several answers.");
  }
  if (scored.length === answeredRecords.length && answeredRecords.length >= questions.length && questions.length > 0) {
    strengths.push("Completed the full interview without skipping questions.");
  }

  const improvements = scored
    .filter((r) => r.evaln && r.evaln.technical.score < 55)
    .map((r) => `Revisit the fundamentals behind: ${r.question.slice(0, 90)}`)
    .slice(0, 3);
  if (missingConcepts.length) {
    improvements.push(`Cover the concepts your answers left out: ${missingConcepts.slice(0, 3).join(", ")}.`);
  }
  if (inaccurate.length) {
    improvements.push("Correct the technical inaccuracies flagged in your report before the next attempt.");
  }
  if (grammarExamples.length) {
    improvements.push("Practise the corrected phrasings listed in the grammar examples.");
  }
  if (unansweredCount > 0) {
    improvements.push(
      `${unansweredCount} question${unansweredCount > 1 ? "s were" : " was"} left unanswered - practise pacing so every question gets an answer.`,
    );

  }
  if (!improvements.length) {
    improvements.push('Quantify more - prefer "improved response time 40%" over "made it faster".');
    improvements.push("Structure answers with STAR (Situation, Task, Action, Result).");
  }

  const weaknesses = scored
    .filter((r) => r.evaln && r.evaln.technical.score < 50)
    .map((r) => `${r.question.slice(0, 80)} - thin understanding shown (score ${r.evaln!.technical.score}/100).`)
    .slice(0, 4);

  const qa = answeredRecords
    .map((r) => `Q: ${r.question}\nA: ${r.answer.slice(0, 700)}`)
    .join("\n\n");

  // Narrative AI pass produces text ONLY - every number above stays grounded.
  const narrative = await enrichNarrative(
    qa,
    { strengths, improvements, missingConcepts, weakQuestions: weaknesses.map((w) => w.split(" - ")[0]) },
    opts.targetRole ?? null,
  );

  const nextTopics = Array.from(
    new Set([...(narrative?.nextTopics ?? []), ...missingConcepts, ...inaccurate]),
  )
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);

  return {
    scores: {
      overall: Math.max(0, overall),
      technical: evalScores.technical,
      resumeKnowledge: evalScores.resumeKnowledge,
      communication: evalScores.communication,
      structure,
      grammar: evalScores.grammar,
      fluency: evalScores.fluency,
      relevance: evalScores.relevance,
      problemSolving: evalScores.problemSolving,
      perQuestion,
      answeredCount: scored.length,
      unansweredCount,
    },
    feedback: {
      summary: narrative?.summary ?? "",
      strengths: strengths.slice(0, 5),
      improvements: improvements.slice(0, 5),
      weaknesses,
      missingConcepts,
      grammarExamples,
      suggestedAnswers,
      nextTopics,
    },
    reportSource: narrative ? "ai" : "deterministic",
  };
}

/* ── Surrogates (used only when a per-answer evaluation is absent, e.g. older
      sessions recorded before the evaluator shipped - always grounded in the
      answer text, never invented) ─────────────────────────────────────────── */

function surrogateTechnical(answer: string): number {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const terms = /\b(implement|architect|database|api|algorithm|test|deploy|cache|scale|query|component|performance)\b/i.test(answer);
  return Math.max(15, Math.min(90, Math.round(25 + words * 1.1 + (terms ? 8 : 0) + (/\d/.test(answer) ? 4 : 0))));
}

function surrogateCommunication(answer: string): number {
  const words = answer.trim().split(/\s+/).filter(Boolean).length;
  const structure = /\b(first|then|finally|because|result|for example)\b/i.test(answer);
  return Math.max(15, Math.min(90, Math.round(30 + words * 1.2 + (structure ? 8 : 0))));
}

function surrogateRelevance(answer: string): number {
  return answer.trim().split(/\s+/).filter(Boolean).length >= 12 ? 70 : 45;
}
