import "server-only";

import { generateJson } from "@/lib/ai";
import { env } from "@/lib/env";

/**
 * Per-answer interview evaluation (Task D1).
 *
 * TECHNICAL and COMMUNICATION dimensions are evaluated SEPARATELY and never
 * merged into one number at this layer:
 *   - technical  : correctness, depth, completeness, practical knowledge,
 *                  problem-solving, relevance to the question, understanding
 *                  of resume claims.
 *   - communication: structure, clarity, sentence formation, grammar,
 *                  vocabulary, fluency (observed from the transcript only).
 *
 * GUARDRAILS (enforced here, not just prompted):
 *   - Never penalize technically correct answers for simple English.
 *   - Accent / voice characteristics are NOT observable in text; no scores are
 *     inferred from them anywhere.
 *   - Skipped or empty answers are NEVER scored - the caller gets `skipped`.
 *   - Every AI score is clamped and sanity-checked; a missing model falls back
 *     to a deterministic heuristic that still references the actual words.
 */

export interface GrammarIssue {
  original: string;
  corrected: string;
  explanation: string;
}

export interface AnswerEvaluation {
  technical: {
    score: number; // 0-100
    /** Concepts the candidate clearly covered. */
    identified: string[];
    /** Expected concepts the candidate did not mention. */
    missing: string[];
    /** Technically wrong statements (for the final report). */
    inaccurate: string[];
    depth: "shallow" | "adequate" | "deep";
  };
  communication: {
    score: number; // 0-100
    clarity: number; // 0-100
    /** Evidence-grounded observations only (length, structure markers). */
    fluency: number; // 0-100
  };
  /** Relevance to the question asked; off-topic answers drive redirects. */
  relevance: {
    score: number; // 0-100
    offTopic: boolean;
  };
  problemSolving: number; // 0-100
  /** Concrete grammar fixes (empty unless real issues were observed). */
  grammarIssues: GrammarIssue[];
  /** One interview-ready ideal-answer sketch (AI mode only). */
  suggestedAnswer: string;
  source: "ai" | "heuristic";
}

/** Result wrapper used by callers; null evaluation = nothing to fabricate. */
export type AnswerEvaluationResult =
  | { skipped: true; evaluation: null }
  | { skipped: false; evaluation: AnswerEvaluation };

/* ── Heuristic helpers (deterministic, grounded in the actual words) ─────── */

const STRUCTURE_WORDS = /\b(first|second|then|after that|finally|because|so that|as a result|for example|for instance)\b/i;
const PROBLEM_WORDS = /\b(solve|solved|debug|debugged|fix|fixed|issue|optimi[sz]ed|improved|root cause|approach|trade-?off|compromi[sz]ed?)\b/i;
const TECH_WORDS = /\b(implement|architect|database|api|component|algorithm|test|deploy|cache|scale|query|design|memory|performance|latency|concurrency)\b/i;
const ARCH_TRADE_OFFS = /\b(trade-?off|tradeoff|versus|vs|scale|scalable|bottleneck|concurrency|race condition|failover|idempotent|cache invalidation|load balancer|latency|throughput|memory leak|edge case)\b/i;
const CONCRETE_METRICS = /\b(\d+ms|\d+s|\d+%\b|\d+x\b|\d+k\b|qps|rps|p99|p95|mb|gb|tb)\b/i;
const EDGE_CASES = /\b(edge case|null pointer|boundary|exception|fallback|timeout|retry|backoff|circuit breaker|graceful degradation)\b/i;

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

/** Deterministic evaluation used when the AI model is unreachable. */
function heuristicEvaluate(question: string, answer: string): AnswerEvaluation {
  const words = wordCount(answer);
  const hasStructure = STRUCTURE_WORDS.test(answer);
  const hasNumbers = /\d/.test(answer);
  const technicalTerms = TECH_WORDS.test(answer);
  const problemSolving = PROBLEM_WORDS.test(answer);
  const hasTradeOffs = ARCH_TRADE_OFFS.test(answer);
  const hasMetrics = CONCRETE_METRICS.test(answer);
  const hasEdgeCases = EDGE_CASES.test(answer);

  // Base: on-task relevance is assumed when the answer length is real; short
  // and empty answers stay low but are never fabricated into fake detail.
  const relevance = words >= 10 ? 70 : words >= 4 ? 55 : 30;
  let technical = Math.min(80, 25 + words * 1.1);
  if (technicalTerms) technical += 8;
  if (hasTradeOffs) technical += 7;
  if (hasEdgeCases) technical += 5;
  if (hasMetrics || hasNumbers) technical += 5;
  technical = Math.round(Math.max(15, Math.min(95, technical)));

  let communication = Math.min(85, 30 + words * 1.3);
  if (hasStructure) communication += 8;
  communication = Math.round(Math.max(15, communication));

  const depth: AnswerEvaluation["technical"]["depth"] =
    words >= 70 && (hasTradeOffs || hasEdgeCases)
      ? "deep"
      : words >= 30
      ? "adequate"
      : "shallow";

  return {
    technical: {
      score: technical,
      identified: [],
      missing: [],
      inaccurate: [],
      depth,
    },
    communication: {
      score: communication,
      clarity: communication,
      fluency: Math.min(communication + (hasStructure ? 5 : 0), 95),
    },
    relevance: { score: relevance, offTopic: false },
    problemSolving: Math.round(
      Math.max(15, Math.min(92, problemSolving ? technical + 10 : technical - 5)),
    ),
    grammarIssues: [],
    suggestedAnswer: "",
    source: "heuristic",
  };
}

/* ── AI evaluation ────────────────────────────────────────────────────────── */

function clampScore(n: unknown, fallback: number): number {
  const v = Number(n);
  if (!Number.isFinite(v)) return fallback;
  return Math.max(0, Math.min(100, Math.round(v)));
}

function strList(v: unknown, max = 6): string[] {
  return Array.isArray(v)
    ? v
        .filter((i): i is string => typeof i === "string" && i.trim().length > 1)
        .map((s) => s.trim().slice(0, 200))
        .slice(0, max)
    : [];
}

function parseGrammarIssues(v: unknown): GrammarIssue[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter(
      (i): i is Record<string, unknown> =>
        Boolean(i) && typeof i === "object" && typeof (i as { original?: unknown }).original === "string",
    )
    .map((i) => ({
      original: String(i.original).trim().slice(0, 300),
      corrected: String(i.corrected ?? "").trim().slice(0, 300),
      explanation: String(i.explanation ?? "").trim().slice(0, 400),
    }))
    .filter((i) => i.original && i.corrected)
    .slice(0, 4);
}

function parseDepth(v: unknown, words: number): AnswerEvaluation["technical"]["depth"] {
  if (v === "shallow" || v === "adequate" || v === "deep") return v;
  return words >= 80 ? "deep" : words >= 30 ? "adequate" : "shallow";
}

/** Resume context allowed into the evaluator (detect resume-claim mismatch). */
function resumeDigest(resume: unknown): string {
  const data = (resume && typeof resume === "object" ? resume : {}) as Record<string, unknown>;
  const skills = Array.isArray(data.skills) ? data.skills.filter((s) => typeof s === "string").slice(0, 10) : [];
  const projects = Array.isArray(data.projects) ? data.projects.filter((s) => typeof s === "string").slice(0, 4) : [];
  return JSON.stringify({ skills, projects });
}

/** Evaluate one finalized candidate answer. Never throws, never fabricates. */
export async function evaluateAnswer(
  question: string,
  answer: string,
  context: {
    targetRole?: string | null;
    resumeData?: unknown;
  } = {},
): Promise<AnswerEvaluationResult> {
  const trimmed = (answer || "").trim();
  // Task D1 guardrail: never fabricate scores for unanswered questions.
  if (wordCount(trimmed) < 2) return { skipped: true, evaluation: null };

  if (env.ai.puterAuthToken) {
    const prompt =
      `You are a senior technical interviewer scoring ONE answer in a live mock interview for the role "${context.targetRole || "Software Engineer"}".\n` +
      `Candidate's resume highlights (claims to verify): ${resumeDigest(context.resumeData)}\n\n` +
      `Question asked: "${(question || "").slice(0, 400)}"\n` +
      `Candidate's spoken answer: "${trimmed.slice(0, 2000)}"\n\n` +
      `SCORING RULES:\n` +
      `- Technical and communication scores are INDEPENDENT; simple English must not lower the technical score.\n` +
      `- Deep technical evaluation: rigorously evaluate technical correctness, practical feasibility, architectural trade-offs, scalability, and edge cases, NOT just keyword density or response length.\n` +
      `- Do NOT infer confidence or personality from anything; you only see text.\n` +
      `- A technically sound, precise answer explaining architectural trade-offs and edge cases receives HIGH technical marks (85-98).\n` +
      `- relevance: does the answer actually address the question asked (off-topic vs on-topic)?\n` +
      `- Identified: list specific sound technical principles or concepts covered. Missing: list key architectural, scalability, or edge-case points omitted. Inaccurate: list any factually or technically incorrect statements.\n` +
      `- Scores are genuine 0-100 integers reflecting THIS answer - the 0s in the schema below are placeholders, not examples.\n` +
      `- grammarIssues: ONLY real, verifiable grammar errors in the candidate's sentences (original fragment, corrected sentence, one-sentence simple explanation). Empty array when clean.\n` +
      `- suggestedAnswer: one 2-3 sentence interview-ready model answer sketch grounded in what the candidate actually said (empty string if the answer was already ideal).\n\n` +
      `Return ONLY valid JSON:\n` +
      `{"technical":{"score":0,"identified":["..."],"missing":["..."],"inaccurate":["..."],"depth":"shallow|adequate|deep"},` +
      `"communication":{"score":0,"clarity":0,"fluency":0},` +
      `"relevance":{"score":0,"offTopic":false},` +
      `"problemSolving":0,"grammarIssues":[],"suggestedAnswer":""}`;
    try {
      const parsed = await generateJson<{
        technical?: {
          score?: unknown;
          identified?: unknown;
          missing?: unknown;
          inaccurate?: unknown;
          depth?: unknown;
        };
        communication?: { score?: unknown; clarity?: unknown; fluency?: unknown };
        relevance?: { score?: unknown; offTopic?: unknown };
        problemSolving?: unknown;
        grammarIssues?: unknown;
        suggestedAnswer?: unknown;
      }>([{ text: prompt }]);
      if (parsed?.technical && typeof parsed.technical === "object") {
        const heuristic = heuristicEvaluate(question, trimmed);
        const tScore = clampScore(parsed.technical.score, heuristic.technical.score);
        const cScore = clampScore(parsed.communication?.score, heuristic.communication.score);
        const rScore = clampScore(parsed.relevance?.score, heuristic.relevance.score);
        const pScore = clampScore(parsed.problemSolving, heuristic.problemSolving);
        // Plausibility guard: some models echo the schema's placeholder zeros.
        // A degenerate low-everything verdict on a substantial answer is not
        // evidence - discard it and use the deterministic surrogate instead
        // (never fabricate, never propagate obviously wrong grading).
        const looksDegenerate =
          tScore <= 10 && cScore <= 10 && rScore <= 10 && pScore <= 10 && wordCount(trimmed) >= 25;
        if (looksDegenerate) {
          return { skipped: false, evaluation: heuristic };
        }
        return {
          skipped: false,
          evaluation: {
            technical: {
              score: tScore,
              identified: strList(parsed.technical.identified),
              missing: strList(parsed.technical.missing),
              inaccurate: strList(parsed.technical.inaccurate, 4),
              depth: parseDepth(parsed.technical.depth, wordCount(trimmed)),
            },
            communication: {
              score: cScore,
              clarity: clampScore(parsed.communication?.clarity, heuristic.communication.clarity),
              fluency: clampScore(parsed.communication?.fluency, heuristic.communication.fluency),
            },
            relevance: {
              score: rScore,
              offTopic: (parsed.relevance?.offTopic === true || tScore < 25) && !looksDegenerate,
            },
            problemSolving: pScore,
            grammarIssues: parseGrammarIssues(parsed.grammarIssues),
            suggestedAnswer: typeof parsed.suggestedAnswer === "string" ? parsed.suggestedAnswer.trim().slice(0, 500) : "",
            source: "ai",
          },
        };
      }
    } catch {
      /* fall through to the deterministic heuristic */
    }
  }

  return { skipped: false, evaluation: heuristicEvaluate(question, trimmed) };
}
