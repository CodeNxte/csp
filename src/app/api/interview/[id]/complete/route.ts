import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { buildConsolidatedReport } from "@/lib/interview-report";
import { awardXpForCompletedActivity } from "@/lib/awards";

/**
 * POST /api/interview/:id/complete - final report (owner-scoped).
 *
 * The consolidated report aggregates the PER-ANSWER evaluations recorded
 * during the live interview (Task D2): overall/technical/resume-knowledge/
 * communication/structure/grammar/fluency/relevance/problem-solving scores,
 * per-question comments, strengths, weaknesses, missing technical concepts,
 * grammar fixes (original/corrected/explanation), interview-ready suggested
 * answers and next-session topics. Never fabricates scores for unanswered
 * questions. Response keys stay backward-compatible with the report UI.
 */

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  try {
    const row = await prisma.resumeInterview.findFirst({ where: { id, userId: session.id } });
    if (!row) return notFound("Interview session not found");
    if (row.status === "completed") return ok({ report: row });

    const questions = (Array.isArray(row.questions) ? row.questions : []) as unknown as Record<string, unknown>[];
    const answers = (Array.isArray(row.answers) ? row.answers : []) as unknown as Record<string, unknown>[];
    const report = await buildConsolidatedReport(questions, answers, {
      targetRole: row.targetRole,
      resumeData: row.resumeData,
    });
    const scores = report.scores;
    const feedback = {
      summary: report.feedback.summary || "",
      strengths: report.feedback.strengths || [],
      improvements: report.feedback.improvements || [],
      // Rich report additions (Task D2) - additive, UI-safe.
      weaknesses: report.feedback.weaknesses,
      missingConcepts: report.feedback.missingConcepts,
      grammarExamples: report.feedback.grammarExamples,
      suggestedAnswers: report.feedback.suggestedAnswers,
      nextTopics: report.feedback.nextTopics,
      reportSource: report.reportSource,
    };
    const updateData = {
      scores: {
        overall: scores.overall,
        technical: scores.technical,
        communication: scores.communication,
        structure: scores.structure,
        perQuestion: scores.perQuestion,
      } as unknown as object,
      feedback: feedback as unknown as object,
      status: "completed",
      completedAt: new Date(),
    };
    await prisma.resumeInterview.updateMany({
      where: { id, userId: session.id },
      data: updateData,
    });
    const updated = await prisma.resumeInterview.findFirst({
      where: { id, userId: session.id },
    });
    if (!updated) return notFound("Interview session not found");

    // Best-effort performance tracking (type "interview" keeps dashboards in sync).
    try {
      const durationMin =
        updated.completedAt && row.created_at
          ? Math.max(0, Math.round((new Date(updated.completedAt).getTime() - new Date(row.created_at).getTime()) / 60000))
          : 0;
      await prisma.assessmentAttempt.create({
        data: {
          userId: session.id,
          type: "interview",
          name: "Resume-based AI Interview",
          topic: (row.targetRole || "Resume Interview").slice(0, 120),
          difficulty: "Medium",
          score: scores.overall,
          accuracy: scores.overall,
          questions: questions.length,
          correct: answers.length,
          wrong: Math.max(0, questions.length - answers.length),
          duration: durationMin,
          status: "completed",
        },
      });
      await prisma.userActivity.create({
        data: {
          userId: session.id,
          type: "interview_attempt",
          detail: `Completed Resume-based AI Interview with score ${scores.overall}%`,
          module: "Interview",
          score: scores.overall,
          status: "success",
        },
      });
    } catch {
      /* best-effort only */
    }

    let xpAward = null;
    try {
      xpAward = await awardXpForCompletedActivity({
        userId: session.id,
        activityType: "resume_interview",
        attemptId: id,
        score: scores.overall,
        metadata: {
          role: row.targetRole,
        },
      });
    } catch {
      /* best-effort only */
    }

    return ok({
      report: updated,
      scores,
      feedback,
      xpEarned: xpAward?.awarded ?? 0,
      duplicate: xpAward?.duplicate ?? false,
      progress: xpAward?.progress ?? null,
    });
  } catch (e) {
    return prismaError(e);
  }
}
