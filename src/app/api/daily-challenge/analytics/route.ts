import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { TOTAL_DAYS } from "@/modules/daily-challenge/lib";

export const runtime = "nodejs";

/** GET /api/daily-challenge/analytics - real aggregates from ChallengeAttempt. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const rows = await prisma.challengeAttempt.findMany({
      where: { userId: session.id, status: "completed" },
      orderBy: { day: "asc" },
      select: { day: true, score: true, correct: true, total: true, durationSec: true, completedAt: true },
    });
    const totalCompleted = rows.length;
    const avgScore = totalCompleted ? Math.round(rows.reduce((s, r) => s + r.score, 0) / totalCompleted) : 0;
    const bestScore = rows.length ? Math.max(...rows.map((r) => r.score)) : 0;
    const days = new Set(rows.map((r) => r.day));
    let streak = 0;
    if (days.size > 0) {
      for (let d = Math.max(...days); d >= 1; d -= 1) {
        if (days.has(d)) streak += 1;
        else break;
      }
    }
    // One lean lookup for all day XP rewards (replaces the N+1 getDayDefinition loop).
    const challengeDefs = await prisma.dailyChallenge.findMany({
      where: { day: { gte: 1, lte: TOTAL_DAYS } },
      select: { day: true, xpReward: true },
    });
    const xpByDay = new Map(challengeDefs.map((d) => [d.day, d.xpReward]));
    const totalXp = rows.reduce(
      (sum, r) => sum + Math.min(xpByDay.get(r.day) || 50, Math.round(r.score * 0.5)),
      0,
    );
    const byDay = rows.map((r) => ({
      day: r.day,
      score: r.score,
      correct: r.correct,
      total: r.total,
      durationSec: r.durationSec,
      completedAt: r.completedAt,
    }));
    const weekly = rows.slice(-7).map((r) => ({ day: `Day ${r.day}`, score: r.score }));
    return ok({ totalCompleted, totalDays: TOTAL_DAYS, avgScore, bestScore, streak, totalXp, byDay, weekly });
  } catch (e) {
    return prismaError(e);
  }
}
