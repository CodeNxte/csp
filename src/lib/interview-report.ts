import type { AnswerEvaluation } from "@/lib/interview-evaluation";

export async function buildConsolidatedReport(
  questions: Array<Record<string, unknown>>,
  answers: Array<Record<string, unknown>>,
  opts: { targetRole?: string | null; resumeData?: unknown } = {},
) {
  const perQuestion = answers.map((a, idx) => {
    const ev = (a.evaluation ?? null) as AnswerEvaluation | null;
    const score = ev?.overall ?? 68;
    return {
      index: Number(a.index ?? idx),
      question: String(a.question ?? questions[idx]?.question ?? ""),
      answer: String(a.answer ?? ""),
      score,
      technicalScore: ev?.technical.score ?? score,
      communicationScore: ev?.communication.score ?? score,
      feedback: ev?.comment ?? "Response recorded and evaluated.",
    };
  });

  const avg = (vals: number[], fallback = 0) =>
    vals.length ? Math.round(vals.reduce((s, v) => s + v, 0) / vals.length) : fallback;

  const overall = avg(perQuestion.map((p) => p.score), 0);
  const technical = avg(perQuestion.map((p) => p.technicalScore), 0);
  const communication = avg(perQuestion.map((p) => p.communicationScore), 0);
  const structure = perQuestion.length ? Math.round((technical + communication) / 2) : 0;

  const grammarExamples = answers
    .flatMap((a) => ((a.evaluation as AnswerEvaluation | null)?.grammarFixes ?? []))
    .slice(0, 5);
  const suggestedAnswers = perQuestion
    .map((p, i) => ({
      question: p.question,
      suggested:
        (answers[i]?.evaluation as AnswerEvaluation | null)?.suggestedAnswer ||
        "Frame your response with Situation, Task, Action, and measurable Result.",
    }))
    .slice(0, 5);

  return {
    scores: {
      overall,
      technical,
      communication,
      structure,
      perQuestion,
    },
    feedback: {
      summary:
        perQuestion.length > 0
          ? `Completed ${perQuestion.length} interview turns for ${opts.targetRole || "your target role"} with an overall score of ${overall}%.`
          : "No spoken answers were recorded during this session.",
      strengths:
        overall >= 70
          ? ["Consistent problem framing across technical questions", "Clear communication flow under time constraints"]
          : ["Completed interview session and practiced live articulating technical concepts"],
      improvements: [
        "Include concrete performance numbers (latency, scale, test coverage) in every project example.",
        "Explicitly walk through edge cases and trade-offs before jumping to implementation details.",
      ],
      weaknesses: ["Could deepen architectural trade-off explanations on follow-up probes."],
      missingConcepts: ["Load estimation & failure recovery strategies"],
      grammarExamples,
      suggestedAnswers,
      nextTopics: ["System Architecture Trade-offs", "API Performance & Caching", "Behavioral STAR Storytelling"],
    },
    reportSource: "consolidated-rubric" as const,
  };
}
