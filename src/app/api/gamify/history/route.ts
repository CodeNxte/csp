import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/gamify/history - user's challenge history. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const url = new URL(req.url);
    const limit = Math.min(Math.max(1, parseInt(url.searchParams.get("limit") ?? "30", 10) || 30), 100);
    const attempts = await prisma.challengeAttempt.findMany({
      where: { userId: session.id },
      orderBy: { completedAt: "desc" },
      take: limit,
    });
    const history = attempts.map((a) => ({
      id: a.id,
      day: a.day,
      attemptNo: a.attemptIndex,
      attemptIndex: a.attemptIndex,
      score: a.score,
      correct: a.correct,
      total: a.total,
      durationSec: a.durationSec,
      status: a.status,
      isRetake: a.isRetake,
      completedAt: a.completedAt?.toISOString() ?? null,
      startedAt: a.startedAt?.toISOString(),
    }));
    return ok({ history, count: history.length });
  } catch (e) {
    return prismaError(e);
  }
}
