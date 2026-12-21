import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

type RefSource =
  | "skill"
  | "aptitude"
  | "voice"
  | "mock"
  | "resume"
  | "challenge"
  | "vocabulary"
  | "resumeanalysis";

const SOURCE_TABLES: Record<RefSource, string> = {
  skill: "skillTestSession",
  aptitude: "assessmentAttempt",
  voice: "voiceSession",
  mock: "mockInterview",
  resume: "resumeInterview",
  challenge: "challengeAttempt",
  vocabulary: "vocabularyProgress",
  resumeanalysis: "resumeSkillAnalysis",
};

const DELETE_BY_SOURCE: Record<RefSource, (id: number, userId: number) => Promise<{ count: number }>> = {
  skill: (id, userId) => prisma.skillTestSession.deleteMany({ where: { id, userId } }),
  aptitude: (id, userId) => prisma.assessmentAttempt.deleteMany({ where: { id, userId, type: "aptitude" } }),
  voice: (id, userId) => prisma.voiceSession.deleteMany({ where: { id, userId } }),
  mock: (id, userId) => prisma.mockInterview.deleteMany({ where: { id, userId } }),
  resume: (id, userId) => prisma.resumeInterview.deleteMany({ where: { id, userId } }),
  challenge: (id, userId) => prisma.challengeAttempt.deleteMany({ where: { id, userId } }),
  vocabulary: (id, userId) => prisma.vocabularyProgress.deleteMany({ where: { id, userId } }),
  resumeanalysis: (id, userId) => prisma.resumeSkillAnalysis.deleteMany({ where: { id, userId } }),
};

/**
 * DELETE /api/activity-history/[ref]?ref=skill:12 - owner-scoped deletion of a
 * history record. The source prefix picks the Prisma table; every delete is
 * constrained by the authenticated user's id. Returns { deleted: true, ref }.
 */
export async function DELETE(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const ref = new URL(req.url).searchParams.get("ref") || "";
  const [source, rawId] = ref.split(":");
  const id = Number(rawId);
  if (!source || !Number.isSafeInteger(id) || !(source in SOURCE_TABLES)) {
    return notFound("Record not found");
  }

  try {
    const res = await DELETE_BY_SOURCE[source as RefSource](id, session.id);
    if (res.count === 0) return notFound("Record not found");
    return ok({ deleted: true, ref });
  } catch (e) {
    return prismaError(e);
  }
}
