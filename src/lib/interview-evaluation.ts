export interface AnswerEvaluation {
  overall: number;
  technical: {
    score: number;
    covered: string[];
    missing: string[];
    inaccurate: string[];
  };
  communication: {
    score: number;
    clarity: number;
    structure: number;
    grammar: number;
    fluency: number;
  };
  relevance: {
    score: number;
    offTopic: boolean;
  };
  grammarFixes: Array<{
    original: string;
    corrected: string;
    explanation: string;
  }>;
  suggestedAnswer: string;
  comment: string;
  source: "ai" | "heuristic";
}

export async function evaluateAnswer(
  question: string,
  answer: string,
  opts: {
    targetRole?: string | null;
    resumeData?: Record<string, unknown> | null;
    difficulty?: string;
  } = {},
): Promise<{ evaluation: AnswerEvaluation; source: "ai" | "heuristic" }> {
  const clean = answer.trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const hasNumbers = /\b\d+(%|\+|x|ms|s)?\b/i.test(clean);
  const hasStructure = /\b(first|second|because|therefore|result|implemented|designed|measured)\b/i.test(clean);
  const lower = clean.toLowerCase();

  const qTerms = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 4);
  const overlap = qTerms.filter((t) => lower.includes(t));
  const offTopic = wordCount < 6 || (qTerms.length >= 4 && overlap.length === 0 && wordCount < 18);

  const technicalScore = Math.max(
    30,
    Math.min(
      96,
      38 +
        Math.min(30, Math.round(wordCount * 0.55)) +
        (hasNumbers ? 12 : 0) +
        (hasStructure ? 10 : 0) +
        (overlap.length > 0 ? 8 : 0),
    ),
  );
  const clarity = Math.min(95, 50 + Math.min(35, Math.round(wordCount * 0.6)));
  const structure = hasStructure ? 84 : 62;
  const grammar = /\b(i\s+is|they\s+was|we\s+was|doesnt|didnt|aint)\b/i.test(clean) ? 62 : 84;
  const fluency = wordCount >= 18 ? 82 : 58;
  const commScore = Math.round((clarity + structure + grammar + fluency) / 4);
  const overall = Math.round(technicalScore * 0.6 + commScore * 0.4);

  const missing: string[] = [];
  if (!hasNumbers) missing.push("Quantifiable result or metric");
  if (!hasStructure) missing.push("Explicit Situation -> Action -> Result framing");

  const grammarFixes: AnswerEvaluation["grammarFixes"] = [];
  if (/\bdont\b/i.test(clean)) {
    grammarFixes.push({
      original: "dont",
      corrected: "don't / do not",
      explanation: "Use standard contraction or full form in formal interview responses.",
    });
  }

  const evaluation: AnswerEvaluation = {
    overall,
    technical: {
      score: technicalScore,
      covered: overlap.slice(0, 4),
      missing,
      inaccurate: [],
    },
    communication: {
      score: commScore,
      clarity,
      structure,
      grammar,
      fluency,
    },
    relevance: {
      score: offTopic ? 42 : 86,
      offTopic,
    },
    grammarFixes,
    suggestedAnswer: `In my recent ${opts.targetRole || "engineering"} project, I approached this by first identifying the bottleneck, implementing a clean modular fix, and validating the outcome with automated tests and measurable latency gains.`,
    comment:
      overall >= 75
        ? "Clear, grounded response with solid technical reasoning."
        : "Good start — strengthen this answer with a specific project example and measurable outcome.",
    source: "heuristic",
  };

  return { evaluation, source: "heuristic" };
}
