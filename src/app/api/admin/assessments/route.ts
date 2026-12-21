import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/admin/assessments - global test attempts log (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const url = new URL(req.url);
    const typeFilter = url.searchParams.get("type");
    const where = typeFilter ? { type: typeFilter } : {};

    const attempts = await prisma.assessmentAttempt.findMany({
      where,
      orderBy: { created_at: "desc" },
      take: 200,
      include: { user: { select: { id: true, name: true, target_role: true } } },
    });
    return ok(
      attempts.map((a) => ({
        id: a.id,
        userId: a.userId,
        userName: a.user?.name || "Unknown User",
        type: a.type,
        name: a.name,
        role: a.user?.target_role || "Developer",
        topic: a.topic || "General",
        difficulty: a.difficulty,
        score: a.score,
        accuracy: a.accuracy,
        timeTaken: a.duration,
        questions: a.questions,
        correct: a.correct,
        wrong: a.wrong,
        status: a.status,
        date: a.created_at,
        meta: a.meta,
      })),
    );
  } catch (e) {
    return prismaError(e);
  }
}
