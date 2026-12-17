import { prisma } from "@/lib/db";

export interface McqQuestionRef {
  id: number;
  correctAnswer?: string;
  options?: unknown;
}

export interface McqAnswerEntry {
  questionId: number;
  selectedIndex: number;
}

export async function scoreMcqAnswers(
  questions: McqQuestionRef[],
  answers: McqAnswerEntry[],
): Promise<{
  totalQuestions: number;
  correct: number;
  wrong: number;
  unanswered: number;
  score: number;
}> {
  const totalQuestions = questions.length;
  if (totalQuestions === 0) {
    return { totalQuestions: 0, correct: 0, wrong: 0, unanswered: 0, score: 0 };
  }

  const answerMap = new Map<number, number>();
  for (const a of answers) {
    answerMap.set(Number(a.questionId), Number(a.selectedIndex));
  }

  const ids = questions.map((q) => Number(q.id)).filter((id) => Number.isFinite(id));
  const dbQuestions = ids.length
    ? await prisma.aptitudeQuestion.findMany({ where: { id: { in: ids } } }).catch(() => [])
    : [];
  const dbMap = new Map<number, { correctAnswer: string; options: unknown }>();
  for (const q of dbQuestions) {
    dbMap.set(q.id, { correctAnswer: q.correctAnswer, options: q.options });
  }

  let correct = 0;
  let wrong = 0;
  let unanswered = 0;

  for (const q of questions) {
    const selected = answerMap.get(Number(q.id));
    if (selected === undefined || selected < 0) {
      unanswered += 1;
      continue;
    }
    const meta = dbMap.get(Number(q.id)) ?? q;
    const opts = Array.isArray(meta.options)
      ? meta.options.map(String)
      : meta.options && typeof meta.options === "object"
        ? Object.values(meta.options as Record<string, unknown>).map(String)
        : [];
    const expected = String(meta.correctAnswer ?? "").trim().toLowerCase();
    const chosenText = String(opts[selected] ?? "").trim().toLowerCase();
    const letter = ["a", "b", "c", "d"][selected] || "";
    if (
      expected &&
      (chosenText === expected || letter === expected || String(selected) === expected)
    ) {
      correct += 1;
    } else {
      wrong += 1;
    }
  }

  const score = Math.round((correct / totalQuestions) * 100);
  return { totalQuestions, correct, wrong, unanswered, score };
}
