import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/interview - list past completed reports (port of routes.ai.js list). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const sessions = await prisma.resumeInterview.findMany({
      where: { userId: session.id, status: "completed" },
      orderBy: { created_at: "desc" },
      take: 50,
    });
    return ok({
      reports: sessions.map((s) => ({
        id: s.id,
        targetRole: s.targetRole,
        scores: s.scores,
        feedback: s.feedback,
        questions: s.questions,
        answers: s.answers,
        resumeData: s.resumeData,
        date: s.created_at,
        completedAt: s.completedAt,
      })),
    });
  } catch (e) {
    return prismaError(e);
  }
}
