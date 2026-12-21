import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/admin/question-analytics - per-question difficulty analytics (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const attempts = await prisma.assessmentAttempt.findMany({
      select: { name: true, type: true, topic: true, difficulty: true, correct: true, wrong: true },
    });
    const grouped: Record<string, { id: string; question: string; type: string; topic: string; difficulty: string; attempts: number; correct: number; wrong: number }> = {};
    for (const a of attempts) {
      const key = `${a.name}::${a.difficulty}`;
      if (!grouped[key]) {
        grouped[key] = {
          id: key,
          question: a.name,
          type: a.type,
          topic: a.topic || "General",
          difficulty: a.difficulty || "Medium",
          attempts: 0,
          correct: 0,
          wrong: 0,
        };
      }
      grouped[key].attempts += 1;
      grouped[key].correct += a.correct || 0;
      grouped[key].wrong += a.wrong || 0;
    }
    const analytics = Object.values(grouped).map((g) => ({
      ...g,
      accuracy: g.correct + g.wrong > 0 ? Math.round((g.correct / (g.correct + g.wrong)) * 100) : 0,
    }));
    return ok(analytics);
  } catch (e) {
    return prismaError(e);
  }
}
