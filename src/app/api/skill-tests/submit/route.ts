import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { awardXpForCompletedActivity } from "@/lib/awards";
import { recalculateAndPersistCareerScore } from "@/lib/career-score";

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => null)) as {
    sessionId?: number;
    answers?: Record<string, string>;
    timeSpent?: number;
  } | null;

  const sessionId = Number(body?.sessionId);
  if (!Number.isFinite(sessionId)) return fail("Valid sessionId is required", 400);

  try {
    const testSession = await prisma.skillTestSession.findFirst({
      where: { id: sessionId, userId: session.id },
    });
    if (!testSession) return notFound("Skill test session not found");

    const report = (testSession.reportData ?? {}) as {
      questions?: Array<{
        id: number;
        question: string;
        options: string[];
        correctAnswer: string;
        explanation?: string;
        topic?: string;
      }>;
    };
    const questions = Array.isArray(report.questions) ? report.questions : [];
    const answers = body?.answers ?? {};

    let correct = 0;
    let wrong = 0;
    let unanswered = 0;
    const review = questions.map((q) => {
      const chosen = String(answers[String(q.id)] ?? "").trim();
      if (!chosen) {
        unanswered += 1;
      } else if (chosen.toLowerCase() === q.correctAnswer.toLowerCase()) {
        correct += 1;
      } else {
        wrong += 1;
      }
      return {
        id: q.id,
        question: q.question,
        chosen,
        correctAnswer: q.correctAnswer,
        isCorrect: Boolean(chosen && chosen.toLowerCase() === q.correctAnswer.toLowerCase()),
        explanation: q.explanation ?? "",
      };
    });

    const total = Math.max(1, questions.length);
    const score = Math.round((correct / total) * 100);
    const xpEarned = Math.max(30, Math.round(score * 0.9));

    await prisma.skillTestSession.update({
      where: { id: testSession.id },
      data: {
        status: "completed",
        answers: answers as unknown as object,
        score,
        correct,
        wrong,
        unanswered,
        timeSpent: Math.max(1, Number(body?.timeSpent) || 60),
        xpEarned,
        submittedAt: new Date(),
        reportData: { questions, review, passed: score >= 60 } as unknown as object,
      },
    });

    await prisma.assessmentAttempt.create({
      data: {
        userId: session.id,
        type: "skill",
        name: `${testSession.skill} Assessment`,
        topic: testSession.skill,
        difficulty: testSession.difficulty,
        score,
        accuracy: score,
        questions: questions.length,
        correct,
        wrong,
        duration: Math.max(1, Math.round((Number(body?.timeSpent) || 60) / 60)),
        status: "completed",
      },
    });

    const award = await awardXpForCompletedActivity({
      userId: session.id,
      activityType: "skill_test_complete",
      attemptId: testSession.id,
      score,
      amount: xpEarned,
    });

    await recalculateAndPersistCareerScore(session.id).catch(() => null);

    return ok({
      sessionId: testSession.id,
      skill: testSession.skill,
      score,
      correct,
      wrong,
      unanswered,
      passed: score >= 60,
      xpEarned: award.awarded,
      review,
      progress: award.progress,
    });
  } catch (e) {
    return prismaError(e);
  }
}
