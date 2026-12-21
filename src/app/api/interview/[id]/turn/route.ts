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
 * POST /api/interview/:id/turn - one hands-free resume-based conversation turn (owner-scoped).
 *
 * The room reports the candidate's actual spoken answer here; the answer is
 * evaluated (technical vs communication kept separate), the evaluation drives
 * an adaptive follow-up / difficulty progression, and the AI asks the next
 * resume-grounded question live. Only permitted resume fields (skills,
 * projects, experience) reach the model. Turns, evaluations and follow-up
 * relationships are persisted into the existing `questions` / `answers` JSON
 * so the consolidated report still scores the real conversation.
 *
 * AI outages (evaluation model or turn model) never fail the request: the
 * heuristic evaluator and the deterministic fallback keep the session alive.
 */

const MAX_TURNS = 50; // Resume interview is unlimited / open conversation; candidate ends session manually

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
      sessionId: `resume-${id}`,
      providerPrimary: "gemini-flash (puter-ai-router)",
    });
    const row = await prisma.resumeInterview.findFirst({ where: { id, userId: session.id } });
    if (!row) {
      await trace.finish("FAILED", { errorCode: "NOT_FOUND", errorMessage: "Interview not found" });
      return notFound("Interview not found");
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
    const seedQuestions = questions.slice();
    const resume = (row.resumeData && typeof row.resumeData === "object" ? row.resumeData : {}) as Record<string, unknown>;
    const clientHistory = Array.isArray(body?.conversationHistory)
      ? (body?.conversationHistory as InterviewTurnTurn[])
      : [];

    if (answeredCount === 0) {
      // Opening turn: the pre-generated bank is retired; the live conversation
      // becomes the canonical question set for this session.
      questions = [];
      answers = [];
    } else {
      const answerIndex = Math.min(answeredCount - 1, questions.length - 1);
      if (answerIndex < 0) {
        await trace.finish("FAILED", { errorCode: "NO_OPEN_QUESTION", errorMessage: "No open question to answer" });
        return fail("No open question to answer", 409);
      }
      // Evaluation first (best-effort, grounded; skipped turns stay unscored).
      const currentQuestion = String(questions[answerIndex]?.question ?? "");
      let evaluation = null;
      if (providedAnswer) {
        const evalT0 = Date.now();
        const evalResult = await evaluateAnswer(currentQuestion, providedAnswer, {
          targetRole: row.targetRole,
          resumeData: resume,
        });
        evaluation = evalResult.evaluation;
        trace.event("EVALUATION_COMPLETED", {
          provider: "interview-evaluation",
          durationMs: Date.now() - evalT0,
        });
      }
      answers = upsertTurnAnswerWithEvaluation(
        answers,
        answerIndex,
        currentQuestion,
        providedAnswer.slice(0, 8000),
        !providedAnswer,
        evaluation,
      );

      if (answeredCount >= MAX_TURNS) {
        const closing = await generateInterviewTurn({
          mode: "resume",
          targetRole: row.targetRole || "Software Engineer",
          resumeData: resume,
          candidateName: session.name,
          history: [...clientHistory.slice(-4), ...buildTurnHistory(questions, answers).slice(-6)],
          latestUserAnswer: null,
          answeredCount: answers.length,
          maxTurns: MAX_TURNS,
        });
        await prisma.resumeInterview.updateMany({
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

    // Adaptive next-question decision (Task C3): the just-recorded evaluation
    // steers the NEXT question — escalate difficulty on strong answers, step
    // down when the candidate struggles, keep level on redirects. Follow-up
    // relationships and difficulty are persisted onto the question record.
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
    const lastQuestionDifficulty = lastDifficulty;

    const history = [...clientHistory.slice(-4), ...buildTurnHistory(questions, answers).slice(-6)];
    const genT0 = Date.now();
    let turn = await generateInterviewTurn({
      mode: "resume",
      targetRole: row.targetRole || "Software Engineer",
      resumeData: resume,
      candidateName: session.name,
      history,
      latestUserAnswer: opening ? null : providedAnswer || null,
      answeredCount,
      maxTurns: MAX_TURNS,
      lastEvaluation,
      lastQuestionDifficulty: opening ? null : lastQuestionDifficulty,
      nextDifficulty,
    });

    if (turn.source === "fallback" && !turn.done) {
      trace.markFallback(
        "deterministic-fallback-pool",
        "AI generation unavailable or response invalid; deterministic fallback used",
      );
      trace.event("FALLBACK_ENGINE_COMPLETED", {
        provider: "deterministic-fallback-pool",
        durationMs: Date.now() - genT0,
      });
      const seed = seedQuestions[answeredCount];
      const seedQuestion = seed ? String((seed as { question?: unknown }).question ?? "") : "";
      if (seedQuestion) {
        turn = {
          ...turn,
          text: opening
            ? `Hey, I'm Sphere, and I'll be interviewing you today for the ${row.targetRole || "Software Engineer"} role - I've gone through your resume and I'm looking forward to this conversation. ${seedQuestion}`
            : `${shortReaction(providedAnswer)} Here's my next question: ${seedQuestion}`,
        };
      }
    }

    if (!turn.done) {
      questions.push({
        question: turn.text,
        type: drillingDeeper ? "Follow-up" : "Resume",
        category: "Resume",
        difficulty: nextDifficulty,
        hint: "",
        source: turn.source === "ai" ? "live-turn" : "fallback-turn",
        // Follow-up relationship so the report can trace probing chains.
        ...(answerIndex >= 0 ? { followUpOf: answerIndex } : {}),
      });
    }

    await prisma.resumeInterview.updateMany({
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
    return prismaError(e, { route: "/api/interview/[id]/turn", method: "POST", userId: session.id });
  }
}
