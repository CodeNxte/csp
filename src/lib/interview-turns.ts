import type { AnswerEvaluation } from "@/lib/interview-evaluation";
import type { InterviewTurnTurn } from "@/types/interview";

export interface TurnQuestionRecord {
  question?: string;
  type?: string;
  category?: string;
  difficulty?: string;
  hint?: string;
  source?: string;
  followUpOf?: number;
}

export interface TurnAnswerRecord {
  index?: number;
  question?: string;
  answer?: string;
  skipped?: boolean;
  evaluation?: AnswerEvaluation | null;
}

const LEVELS = ["Easy", "Medium", "Hard", "Expert"] as const;

export function stepDifficulty(current: string, delta: number): string {
  const idx = LEVELS.findIndex((l) => l.toLowerCase() === current.toLowerCase());
  const base = idx === -1 ? 1 : idx;
  const next = Math.max(0, Math.min(LEVELS.length - 1, base + delta));
  return LEVELS[next];
}

export function readTurnRecords(raw: unknown): Array<Record<string, unknown>> {
  return Array.isArray(raw) ? (raw as Array<Record<string, unknown>>) : [];
}

export function upsertTurnAnswerWithEvaluation(
  answers: Array<Record<string, unknown>>,
  index: number,
  question: string,
  answerText: string,
  skipped: boolean,
  evaluation: AnswerEvaluation | null,
): Array<Record<string, unknown>> {
  const next = [...answers];
  const entry: Record<string, unknown> = {
    index,
    question,
    answer: answerText,
    skipped,
    evaluation,
    answeredAt: new Date().toISOString(),
  };
  const existingIdx = next.findIndex((a) => Number(a.index) === index);
  if (existingIdx >= 0) next[existingIdx] = entry;
  else next.push(entry);
  return next;
}

export function buildTurnHistory(
  questions: Array<Record<string, unknown>>,
  answers: Array<Record<string, unknown>>,
): InterviewTurnTurn[] {
  const out: InterviewTurnTurn[] = [];
  for (let i = 0; i < questions.length; i++) {
    const qText = String(questions[i]?.question ?? "").trim();
    if (qText) out.push({ role: "ai", text: qText });
    const ans = answers.find((a) => Number(a.index) === i);
    const aText = String(ans?.answer ?? "").trim();
    if (aText) out.push({ role: "user", text: aText });
  }
  return out;
}

const ROLE_FOLLOWUPS: string[] = [
  "Walk me through the architecture of the most challenging project on your resume. What trade-offs did you make?",
  "How did you handle error recovery, validation, or performance bottlenecks in that implementation?",
  "Tell me about a time a production bug or failing test forced you to rethink your design. What did you change?",
  "How do you structure state management and API contracts so a frontend and backend stay decoupled and testable?",
  "If traffic to that service grew 10x overnight, which component would break first and how would you scale it?",
  "What metrics or observability signals did you track to prove your change actually improved user experience?",
];

export async function generateInterviewTurn(opts: {
  mode?: "resume" | "mock";
  targetRole: string;
  interviewType?: string;
  experienceLevel?: string;
  tone?: string;
  resumeData?: Record<string, unknown> | null;
  candidateName?: string | null;
  history: InterviewTurnTurn[];
  latestUserAnswer: string | null;
  answeredCount: number;
  maxTurns: number;
  lastEvaluation?: AnswerEvaluation | null;
  lastQuestionDifficulty?: string | null;
  nextDifficulty?: string;
}): Promise<{ text: string; question: string | null; done: boolean; source: "ai" | "fallback" }> {
  const firstName = (opts.candidateName || "there").split(" ")[0];
  if (opts.answeredCount >= opts.maxTurns) {
    return {
      text: `Thank you, ${firstName}. That wraps up our ${opts.targetRole} conversation. I'm compiling your structured feedback report now.`,
      question: null,
      done: true,
      source: "fallback",
    };
  }

  const skillsRaw = opts.resumeData?.skills;
  const skills = Array.isArray(skillsRaw) ? skillsRaw.map(String).slice(0, 4) : [];

  if (opts.answeredCount === 0) {
    const q = skills.length
      ? `To kick off, looking at your experience with ${skills.join(", ")}, which project best showcases your readiness for a ${opts.targetRole} role, and what was your core contribution?`
      : `To start our ${opts.targetRole} interview, tell me about a recent technical problem you solved end-to-end and why you chose that approach.`;
    return {
      text: `Hi ${firstName}, I'm Sphere, your interviewer today for the ${opts.targetRole} track. ${q}`,
      question: q,
      done: false,
      source: "fallback",
    };
  }

  const q = ROLE_FOLLOWUPS[opts.answeredCount % ROLE_FOLLOWUPS.length];
  const prefix =
    opts.lastEvaluation && opts.lastEvaluation.technical.score >= 75
      ? "Solid explanation."
      : "Thanks for sharing that context.";

  return {
    text: `${prefix} Next question: ${q}`,
    question: q,
    done: false,
    source: "fallback",
  };
}
