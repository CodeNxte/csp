import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { env } from "@/lib/env";
import { generateJson } from "@/lib/ai";
import { awardXpForCompletedActivity } from "@/lib/awards";
import { startTrace, type AiTraceRecorder } from "@/lib/request-tracing";

/**
 * POST /api/mock-interview/:id/complete - score full interview + comprehensive feedback.
 * Port of routes.mock.js complete + services/interview.service.js scoreMockInterview.
 * AI outage never fails the request: deterministic scoring fills the gap.
 */

interface MockScores {
  overall: number;
  communication: number;
  technical: number;
  answerQuality: number;
  perQuestion: { index: number; score: number; feedback: string }[];
  summary: string;
  strengths: string[];
  improvements: string[];
  recommendations: string[];
}


function clampScore(n: unknown): number {
  return Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
}

function heuristicMockScore(questions: unknown[], answers: unknown[]): MockScores {
  const perQuestion = answers.map((a, i) => {
    const text = String((a as { answer?: unknown })?.answer || "");
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    const hasStructure = /\b(first|then|finally|because|result|challenge|solution)\b/i.test(text);
    const hasNumbers = /\d/.test(text);
    let s = Math.min(92, 35 + words * 1.3);
    if (hasStructure) s += 6;
    if (hasNumbers) s += 5;
    if (words < 10) s = Math.min(s, 30);
    return {
      index: i,
      score: clampScore(s),
      feedback:
        words < 10
          ? "Too brief - expand on your approach with concrete details."
          : hasStructure && hasNumbers
            ? "Strong answer with quantified impact and clear structure."
            : "Good response - quantify outcomes more clearly.",
    };
  });
  const avg = (arr: { score: number }[]) => (arr.length ? Math.round(arr.reduce((s, x) => s + x.score, 0) / arr.length) : 0);
  const overall = avg(perQuestion);
  const communication = clampScore(overall + (answers.length >= questions.length ? 5 : -5));
  const technical = clampScore(overall);
  const answerQuality = clampScore(overall + (answers.some((a) => /\d/.test(String((a as { answer?: unknown })?.answer || ""))) ? 4 : 0));
  const strengths: string[] = [];
  const improvements: string[] = [];
  if (answers.length >= questions.length) strengths.push("Completed every question in the interview.");
  if (answers.some((a) => /\d/.test(String((a as { answer?: unknown })?.answer || "")))) strengths.push("Used metrics and quantified results in your answers.");
  if (answers.every((a) => String((a as { answer?: unknown })?.answer || "").length > 100)) strengths.push("Maintained thorough, detailed explanations.");
  const unanswered = Math.max(0, questions.length - answers.length);
  if (unanswered > 0) improvements.push(`Missed ${unanswered} question(s) - aim to respond to every prompt.`);
  improvements.push("Apply the STAR method (Situation, Task, Action, Result) for behavioral answers.");
  improvements.push("Back up claims with measurable impact wherever possible.");
  return {
    overall,
    communication,
    technical,
    answerQuality,
    perQuestion,
    summary: "Solid overall mock interview performance.",
    strengths,
    improvements,
    recommendations: [
      "Review the questions where you scored below 70 and draft structured STAR answers.",
      "Practice speaking concisely without omitting key results.",
    ],
  };
}

async function scoreMockInterview(params: {
  role: string;
  interviewType: string;
  difficulty: string;
  tone: string;
  questions: unknown;
  answers: unknown;
}): Promise<MockScores & { source: "ai" | "heuristic" }> {
  const qs = (Array.isArray(params.questions) ? params.questions : []) as { question?: string }[];
  const ans = (Array.isArray(params.answers) ? params.answers : []) as { index?: number; answer?: string }[];
  if (!ans.length) return { ...heuristicMockScore(qs, ans), source: "heuristic" };

  if (env.ai.puterAuthToken) {
    const transcript = ans
      .map((a, i) => `Q${i + 1}: ${qs[a.index ?? i]?.question || "Question"}\nA: ${a.answer || "(No answer)"}`)
      .join("\n\n");
    const prompt =
      `You are a hiring manager evaluating a ${params.difficulty} ${params.interviewType} interview for the role of ${params.role}.\n` +
      `The interview tone was ${params.tone}.\n\n` +
      `Candidate transcript:\n${transcript}\n\n` +
      `Score strictly and fairly. Return ONLY valid JSON:\n` +
      `{\n` +
      `  "overall": 0-100,\n` +
      `  "communication": 0-100,\n` +
      `  "technical": 0-100,\n` +
      `  "answerQuality": 0-100,\n` +
      `  "perQuestion": [ {"index": 0, "score": 0-100, "feedback": "one-line specific actionable feedback"} ],\n` +
      `  "summary": "2-3 sentences summarizing performance, readiness, and key impressions",\n` +
      `  "strengths": ["3-4 specific strengths based on their actual answers"],\n` +
      `  "improvements": ["3-4 specific actionable improvements based on their actual answers"],\n` +
      `  "recommendations": ["2-3 specific study or practice recommendations"]\n` +
      `}`;
    try {
      const p = await generateJson<Partial<MockScores>>([{ text: prompt }]);
      if (p) {
        return {
          source: "ai",
          overall: clampScore(p.overall),
          communication: clampScore(p.communication),
          technical: clampScore(p.technical),
          answerQuality: clampScore(p.answerQuality),
          perQuestion: Array.isArray(p.perQuestion)
            ? p.perQuestion.map((x) => ({
                index: Number(x.index) || 0,
                score: clampScore(x.score),
                feedback: String(x.feedback || ""),
              }))
            : [],
          summary: String(p.summary || ""),
          strengths: Array.isArray(p.strengths) ? p.strengths.map(String).slice(0, 5) : [],
          improvements: Array.isArray(p.improvements) ? p.improvements.map(String).slice(0, 5) : [],
          recommendations: Array.isArray(p.recommendations) ? p.recommendations.map(String).slice(0, 4) : [],
        };
      }
    } catch {
      /* fall through to heuristics */
    }
  }
  return { ...heuristicMockScore(qs, ans), source: "heuristic" };
}

function toMockReport(row: {
  id: number; role: string; interviewType: string; difficulty: string; tone: string;
  interviewLength: number; questions: unknown; answers: unknown; scores: unknown;
  strengths: unknown; improvements: unknown; recommendations: unknown;
  summary: string | null; status: string; completedAt: Date | null; durationSec: number | null;
}) {
  return {
    id: row.id,
    role: row.role,
    interviewType: row.interviewType,
    difficulty: row.difficulty,
    tone: row.tone,
    interviewLength: row.interviewLength,
    questions: row.questions,
    answers: row.answers,
    scores: row.scores,
    strengths: row.strengths,
    improvements: row.improvements,
    recommendations: row.recommendations,
    summary: row.summary,
    status: row.status,
    completedAt: row.completedAt,
    durationSec: row.durationSec,
  };
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  try {
    const trace: AiTraceRecorder = startTrace({
      feature: "INTERVIEW",
      operation: "EVALUATION",
      userId: session.id,
      sessionId: `mock-${id}`,
      providerPrimary: "gemini (generateJson)",
    });
    const row = await prisma.mockInterview.findFirst({ where: { id, userId: session.id } });
    if (!row) {
      await trace.finish("FAILED", { errorCode: "NOT_FOUND", errorMessage: "Mock interview not found" });
      return notFound("Mock interview not found");
    }
    if (row.status === "completed") {
      await trace.finish("CANCELLED", { errorCode: "ALREADY_COMPLETED", errorMessage: "Interview already completed" });
      return ok({ report: toMockReport(row) });
    }

    const result = await scoreMockInterview({
      role: row.role, interviewType: row.interviewType, difficulty: row.difficulty, tone: row.tone,
      questions: row.questions, answers: row.answers,
    });
    if (result.source === "heuristic") {
      trace.markFallback("heuristic-mock-score", "AI scoring unavailable (no auth token, invalid or failed JSON); heuristic scoring used");
    }
    const questions = (Array.isArray(row.questions) ? row.questions : []) as unknown[];
    const answers = (Array.isArray(row.answers) ? row.answers : []) as unknown[];
    const durationSec = Math.max(0, Math.round((Date.now() - new Date(row.createdAt).getTime()) / 1000));
    const updateData = {
      scores: {
        overall: result.overall, communication: result.communication, technical: result.technical,
        answerQuality: result.answerQuality, perQuestion: result.perQuestion,
      } as unknown as object,
      strengths: result.strengths as unknown as object,
      improvements: result.improvements as unknown as object,
      recommendations: result.recommendations as unknown as object,
      summary: result.summary || "",
      status: "completed",
      completedAt: new Date(),
      durationSec,
    };
    await prisma.mockInterview.updateMany({
      where: { id, userId: session.id },
      data: updateData,
    });
    const updated = await prisma.mockInterview.findFirst({
      where: { id, userId: session.id },
    });
    if (!updated) return notFound("Mock interview not found");

    try {
      await prisma.assessmentAttempt.create({
        data: {
          userId: session.id,
          type: "interview",
          name: `${row.interviewType} Mock Interview`.slice(0, 200),
          topic: row.role.slice(0, 120),
          difficulty: row.difficulty,
          score: result.overall,
          accuracy: result.overall,
          questions: questions.length,
          correct: answers.length,
          wrong: Math.max(0, questions.length - answers.length),
          duration: Math.round(durationSec / 60),
          status: "completed",
        },
      });
      await prisma.userActivity.create({
        data: {
          userId: session.id,
          type: "mock_interview",
          detail: `Completed ${row.difficulty} ${row.interviewType} interview for ${row.role} (${result.overall}%)`,
          module: "Interview",
          score: result.overall,
          status: "success",
        },
      });
    } catch {
      /* best-effort only */
    }

    await trace.finish(result.source === "heuristic" ? "RECOVERED" : "SUCCESS", {
      providerSelected: result.source === "heuristic" ? "heuristic-mock-score" : "gemini (generateJson)",
      finalEvent: "EVALUATION_COMPLETED",
    });

    let xpAward = null;
    try {
      xpAward = await awardXpForCompletedActivity({
        userId: session.id,
        activityType: "mock_interview",
        attemptId: id,
        score: result.overall,
        metadata: {
          role: row.role,
          interviewType: row.interviewType,
          difficulty: row.difficulty,
        },
      });
    } catch {
      /* best-effort only */
    }

    return ok({
      report: toMockReport(updated),
      xpEarned: xpAward?.awarded ?? 0,
      duplicate: xpAward?.duplicate ?? false,
      progress: xpAward?.progress ?? null,
    });
  } catch (e) {
    return prismaError(e, { route: "/api/mock-interview/[id]/complete", method: "POST", userId: session.id });
  }
}
