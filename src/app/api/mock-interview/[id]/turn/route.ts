import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizePII } from "@/lib/privacySanitizer";
import {
  buildTurnHistory,
  generateInterviewTurn,
  readTurnRecords,
  stepDifficulty,
  upsertTurnAnswerWithEvaluation,
} from "@/lib/interview-turns";
import { evaluateAnswer, type AnswerEvaluation } from "@/lib/interview-evaluation";
import { startTrace, type AiTraceRecorder } from "@/lib/request-tracing";
import type { InterviewTurnResponse, InterviewTurnTurn } from "@/types/interview";

/**
 * POST /api/mock-interview/:id/turn - one hands-free conversation turn (owner-scoped).
 *
 * The live voice room never loops a fixed question list: it reports the
 * candidate's actual spoken answer here, the AI reacts to it, and the next
 * turn is generated dynamically. Every turn is persisted into the existing
 * `questions` / `answers` JSON so the consolidated report still scores it.
 * Spoken PII (phone / email the candidate mentions aloud) is stripped before
 * evaluation, persistence, or any AI round-trip.
 */

const MAX_TURNS = 10;

function shortReaction(answer: string): string {
  if (!answer) return "Got it, thanks.";
  if (answer.trim().length > 220) return "That was a really thorough answer, thank you.";
  return "Thanks for that.";
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  const body = (await req.json().catch(() => null)) as {
    answeredCount?: unknown;
    latestUserAnswer?: unknown;
    conversationHistory?: unknown;
  } | null;

  try {
    const trace: AiTraceRecorder = startTrace({
      feature: "INTERVIEW",
      operation: "AI_RESPONSE",
      userId: session.id,
      sessionId: `mock-${id}`,
      providerPrimary: "gemini-flash (puter-ai-router)",
    });
    const row = await prisma.mockInterview.findFirst({ where: { id, userId: session.id } });
    if (!row) {
      await trace.finish("FAILED", { errorCode: "NOT_FOUND", errorMessage: "Mock interview not found" });
      return notFound("Mock interview not found");
    }
    if (row.status !== "in_progress") {
      await trace.finish("CANCELLED", { errorCode: "ALREADY_COMPLETED", errorMessage: "Already completed" });
      return fail("Already completed", 400);
    }

    const answeredCount = Math.max(0, Math.floor(Number(body?.answeredCount) || 0));
    // Spoken PII is stripped immediately: never evaluated by AI, never stored.
    const providedAnswer = typeof body?.latestUserAnswer === "string"
      ? sanitizePII(body.latestUserAnswer.trim(), { redactIds: true })
      : "";

    let questions = readTurnRecords(row.questions);
    let answers = readTurnRecords(row.answers);
    const seedQuestions = questions.slice(); // opening-turn fallback before reset
    const maxTurns = Math.min(MAX_TURNS, Math.max(3, row.interviewLength || 10));
    const clientHistory = Array.isArray(body?.conversationHistory)
      ? (body?.conversationHistory as InterviewTurnTurn[])
      : [];

    if (answeredCount === 0) {
      // Opening turn: the preset question list is retired; the live
      // conversation becomes the session's canonical question set.
      questions = [];
      answers = [];
    } else {
      const answerIndex = Math.min(answeredCount - 1, questions.length - 1);
      if (answerIndex < 0) {
        await trace.finish("FAILED", { errorCode: "NO_OPEN_QUESTION", errorMessage: "No open question to answer" });
        return fail("No open question to answer", 409);
      }
      // Evaluation first (best-effort; skipped turns are never fabricated).
      const currentQuestion = String(questions[answerIndex]?.question ?? "");
      let evaluation = null;
      if (providedAnswer) {
        const evalT0 = Date.now();
        const evalResult = await evaluateAnswer(currentQuestion, providedAnswer, {
          targetRole: row.role,
        });
        evaluation = evalResult.evaluation;
        trace.event("EVALUATION_COMPLETED", {
          provider: "interview-evaluation",
          durationMs: Date.now() - evalT0,
        });
      }
      // An empty transcript (candidate stayed silent through all retries) is
      // stored as a skipped turn so the hands-free loop keeps flowing.
      answers = upsertTurnAnswerWithEvaluation(
        answers,
        answerIndex,
        currentQuestion,
        providedAnswer.slice(0, 8000),
        !providedAnswer,
        evaluation,
      );

      if (answeredCount >= maxTurns) {
        // Closing turn: warm goodbye, no new question.
        const closing = await generateInterviewTurn({
          mode: "mock",
          targetRole: row.role,
          interviewType: row.interviewType,
          experienceLevel: row.difficulty,
          tone: row.tone,
          candidateName: session.name,
          history: [...clientHistory.slice(-4), ...buildTurnHistory(questions, answers).slice(-6)],
          latestUserAnswer: null,
          answeredCount: answers.length,
          maxTurns,
        });
        await prisma.mockInterview.updateMany({
          where: { id: row.id, userId: session.id },
          data: { questions: questions as unknown as object, answers: answers as unknown as object },
        });
        const response: InterviewTurnResponse = {
          text: closing.text, question: null, done: true,
          answeredCount: answers.length, source: closing.source,
        };
        await trace.finish(closing.source === "fallback" ? "RECOVERED" : "SUCCESS", {
          providerSelected: closing.source === "fallback" ? "deterministic-fallback-pool" : "gemini-flash (puter-ai-router)",
          ...(closing.source === "fallback"
            ? { errorCode: "AI_GENERATION_FALLBACK", errorMessage: "AI closing turn unavailable; deterministic fallback used" }
            : {}),
          finalEvent: "FINAL_REQUEST_SUCCESS",
        });
        return ok({ turn: response, questions: questions.length, answers: answers.length });
      }
    }

    // Adaptive decision from the just-recorded evaluation (Task C3).
    const opening = answeredCount === 0;
    const answerIndex = opening ? -1 : Math.min(answeredCount - 1, questions.length - 1);
    const lastEvaluation = opening ? null : ((answers[answerIndex]?.evaluation as AnswerEvaluation | null) ?? null);
    const lastDifficulty = opening ? "Medium" : String(questions[answerIndex]?.difficulty ?? "Medium");
    const nextDifficulty = !lastEvaluation
      ? lastDifficulty
      : lastEvaluation.relevance.offTopic || (lastEvaluation.technical.score >= 45 && lastEvaluation.technical.score < 75)
        ? lastDifficulty
        : lastEvaluation.technical.score >= 75
          ? stepDifficulty(lastDifficulty, 1)
          : stepDifficulty(lastDifficulty, -1);
    const drillingDeeper = Boolean(
      lastEvaluation &&
        (lastEvaluation.relevance.offTopic ||
          lastEvaluation.technical.missing.length > 0 ||
          lastEvaluation.technical.inaccurate.length > 0 ||
          lastEvaluation.technical.score < 45),
    );

    const history = [...clientHistory.slice(-4), ...buildTurnHistory(questions, answers).slice(-6)];
    const genT0 = Date.now();
    let turn = await generateInterviewTurn({
      mode: "mock",
      targetRole: row.role,
      interviewType: row.interviewType,
      experienceLevel: row.difficulty,
      tone: row.tone,
      candidateName: session.name,
      history,
      latestUserAnswer: opening ? null : providedAnswer || null,
      answeredCount,
      maxTurns,
      lastEvaluation,
      lastQuestionDifficulty: opening ? null : lastDifficulty,
      nextDifficulty,
    });

    // Model missing? Fold the seed bank question into the deterministic
    // fallback so the caller always receives natural, session-specific speech.
    if (turn.source === "fallback" && !turn.done) {
      // Fallback visibility: the original AI failure stays in the trace even
      // though the session recovers with the deterministic pool.
      trace.markFallback(
        "deterministic-fallback-pool",
        "AI generation unavailable or response invalid; deterministic fallback used",
      );
      trace.event("FALLBACK_ENGINE_COMPLETED", {
        provider: "deterministic-fallback-pool",
        durationMs: Date.now() - genT0,
      });
      const seed = seedQuestions[questions.length];
      const seedQuestion = seed ? String((seed as { question?: unknown }).question ?? "") : "";
      if (seedQuestion) {
        turn = {
          ...turn,
          text: opening
            ? `Hey, I'm Sphere, and I'll be your interviewer today for the ${row.role} role - great to meet you. ${seedQuestion}`
            : `${shortReaction(providedAnswer)} Now, let me ask you this next. ${seedQuestion}`,
        };
      }
    }

    if (!turn.done) {
      questions.push({
        id: `voice-${questions.length + 1}`,
        question: turn.text,
        category: row.interviewType,
        type: drillingDeeper ? "Follow-up" : row.interviewType,
        role: row.role,
        experienceCategory: row.difficulty,
        difficulty: nextDifficulty,
        tips: "",
        expectedCriteria: [],
        source: turn.source,
        // Follow-up relationship for the report's probing-chain trace.
        ...(answerIndex >= 0 ? { followUpOf: answerIndex } : {}),
      });
    }

    await prisma.mockInterview.updateMany({
      where: { id: row.id, userId: session.id },
      data: { questions: questions as unknown as object, answers: answers as unknown as object },
    });

    const response: InterviewTurnResponse = {
      text: turn.text,
      question: turn.question,
      done: turn.done,
      answeredCount: questions.filter((q) => Boolean(String(q.question ?? "").trim())).length,
      source: turn.source,
    };
    await trace.finish(turn.source === "fallback" ? "RECOVERED" : "SUCCESS", {
      providerSelected:
        turn.source === "fallback" ? "deterministic-fallback-pool" : "gemini-flash (puter-ai-router)",
      ...(turn.source === "fallback"
        ? { errorCode: "AI_GENERATION_FALLBACK", errorMessage: "AI turn unavailable; deterministic fallback used" }
        : {}),
      finalEvent: "FINAL_REQUEST_SUCCESS",
    });
    return ok({ turn: response, questions: questions.length, answers: answers.length });
  } catch (e) {
    return prismaError(e, { route: "/api/mock-interview/[id]/turn", method: "POST", userId: session.id });
  }
}
