import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import type { Prisma, SkillTestSession } from "@prisma/client";

export const runtime = "nodejs";

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function buildResultPayload(session: SkillTestSession) {
  const meta = asRecord(session.answers);
  const raw = Array.isArray(session.answers)
    ? session.answers
    : (meta["review"] ?? meta["submitAnswers"] ?? meta["savedAnswers"] ?? []);
  const answers = asArray(raw);
  return {
    sessionId: session.id,
    status: session.status,
    skill: session.skill,
    role: session.role,
    difficulty: session.difficulty,
    totalQuestions: session.totalQuestions,
    score: session.score,
    correct: session.correct,
    wrong: session.wrong,
    unanswered: session.unanswered,
    timeSpent: session.timeSpent,
    xpEarned: session.xpEarned,
    submittedAt: session.submittedAt,
    startedAt: session.startedAt,
    deadline: session.deadline,
    extensionUsed: session.extensionUsed,
    extensionSeconds: session.extensionSeconds,
    testType: meta["testType"] ?? "Skill Assessment",
    marksObtained: meta["marksObtained"] ?? `${session.correct ?? 0} / ${session.totalQuestions}`,
    passStatus: meta["passStatus"] ?? ((session.score ?? 0) >= 80 ? "Passed" : "Needs Practice"),
    weakTopicsIdentified: meta["weakTopicsIdentified"] ?? [],
    mistakeAnalysis: meta["mistakeAnalysis"] ?? [],
    // Structured report (topic-wise performance, weakTopics, AI retest
    // recommendation) written at submission time.
    reportData: session.reportData ?? null,
    review: answers,
  };
}

/** GET /api/skill-tests/session/:id - refresh-safe recovery / persisted result (owner-scoped). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Test session not found");
  try {
    const row = await prisma.skillTestSession.findFirst({ where: { id, userId: session.id } });
    if (!row) return notFound("Test session not found");

    if (row.status === "in_progress" || row.status === "submitting") {
      // Server-side deadline awareness for the recovery view: an expired
      // session surfaces `expired: true` but remains scorable until either
      // side submits or the stale-session sweeper retires it. Nothing about a
      // user's in-flight work is destroyed on expiry.
      const expired = Boolean(row.deadline && new Date() > new Date(row.deadline));
      const meta = asRecord(row.answers);
      const drafts = asArray(meta["savedAnswers"]);
      const ids = row.questionIds.map((qid) => Number(qid));
      const questions = await prisma.skillQuestion.findMany({ where: { id: { in: ids } } });
      const byId = new Map(questions.map((q) => [q.id, q]));
      return ok({
        session: {
          sessionId: row.id,
          status: row.status,
          skill: row.skill,
          role: row.role,
          difficulty: row.difficulty,
          totalQuestions: row.totalQuestions,
          startedAt: row.startedAt,
          deadline: row.deadline,
          deadlinePassed: expired,
          extensionUsed: row.extensionUsed,
          extensionSeconds: row.extensionSeconds,
          roadmapId: meta["roadmapId"] ?? null,
          itemOrder: meta["itemOrder"] ?? null,
          isFinal: row.skill === "final-assessment" || meta["finalAssessment"] === true,
        },
        expired,
        savedAnswers: drafts,
        questions: ids
          .map((qid, index) => {
            const q = byId.get(qid);
            return q
              ? {
                  id: q.id,
                  index,
                  question: q.question,
                  options: q.options,
                  difficulty: q.difficulty,
                  topic: q.topic || q.skillName,
                  skillName: q.skillName,
                }
              : null;
          })
          .filter((q): q is NonNullable<typeof q> => q !== null),
      });
    }

    return ok({ session: buildResultPayload(row) });
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * PATCH /api/skill-tests/session/:id - persist in-flight answers so a
 * refresh or crash resumes with every selection intact (owner-scoped). Cached into the
 * session row's `answers.savedAnswers` without disturbing sequential /
 * final metadata keys.
 */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Test session not found");
  const body = (await req.json().catch(() => null)) as { answers?: unknown; timeSpent?: unknown } | null;

  try {
    const row = await prisma.skillTestSession.findFirst({ where: { id, userId: session.id } });
    if (!row) return notFound("Test session not found");
    if (row.status !== "in_progress") return fail("Only an in-progress session can save answers.", 409);

    const servedIds = new Set(row.questionIds.map((qid) => Number(qid)));
    const drafts: Array<{ questionId: number; selected: number }> = [];
    for (const a of asArray(body?.answers)) {
      const rec = asRecord(a);
      const qid = typeof rec["questionId"] === "number" ? rec["questionId"] : Number(rec["questionId"]);
      if (!Number.isSafeInteger(qid) || !servedIds.has(qid)) continue;
      const selected = typeof rec["selected"] === "number" ? rec["selected"] : Number(rec["selected"]);
      if (!Number.isInteger(selected) || selected < 0) continue;
      drafts.push({ questionId: qid, selected });
    }

    const meta = asRecord(row.answers);
    const draftTimeSpent = typeof body?.timeSpent === "number" && Number.isFinite(body.timeSpent)
      ? Math.max(0, Math.min(Math.round(body.timeSpent), 24 * 3600))
      : (typeof meta["savedTimeSpent"] === "number" ? meta["savedTimeSpent"] : 0);

    await prisma.skillTestSession.updateMany({
      where: { id, userId: session.id },
      data: {
        answers: {
          ...meta,
          savedAnswers: drafts,
          savedTimeSpent: draftTimeSpent,
        } as unknown as Prisma.InputJsonValue,
      },
    });

    return ok({ sessionId: id, savedCount: drafts.length, savedTimeSpent: draftTimeSpent });
  } catch (e) {
    return prismaError(e);
  }
}
