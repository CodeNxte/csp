import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/user-activity/progress - learning progress grouped by topic. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const attempts = await prisma.assessmentAttempt.findMany({ where: { userId: session.id } });
    const progress: Record<string, { total: number; correct: number; xp: number }> = {};
    for (const p of attempts) {
      const key = p.topic || "General";
      if (!progress[key]) progress[key] = { total: 0, correct: 0, xp: 0 };
      progress[key].total += p.questions;
      progress[key].correct += p.correct;
      progress[key].xp += Math.round(p.score / 2);
    }
    return ok(progress);
  } catch (e) {
    return prismaError(e);
  }
}
