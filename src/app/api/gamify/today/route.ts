import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getOrLoad, CACHE_TTL } from "@/lib/cache";
import { getChallengeDayFromDate } from "@/modules/daily-challenge/schedule";

/**
 * GET /api/gamify/today - today's daily challenge (challengeDate else
 * dayOfMonth fallback).
 *
 * The challenge row itself is user-independent and stable within a UTC day, so
 * it resolves from the process-local cache (`rs:challenge:day:*`, 1h TTL) -
 * <2ms on repeat. Only the caller's attempt row stays live.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const today = new Date();
    const nowIso = today.toISOString();
    const dateKey = nowIso.slice(0, 10); // UTC calendar date
    const start = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()));

    const challenge = await getOrLoad(`rs:challenge:day:${dateKey}`, CACHE_TTL.daily, async () => {
      // Primary: dedicated challenge for this calendar day. Fallback: the
      // December 1–30 cohort schedule (Day N = Dec N), matching
      // /api/daily-challenge/* and /api/gamify/submit (which grades the same
      // fallback via its own day-of-month resolve so the pair can never
      // disagree by one). Both reads run in one wave.
      const schedule = getChallengeDayFromDate(today);
      const fallbackDay = schedule.day ?? ((today.getDate() - 1) % 30) + 1;
      const [dated, byDay] = await Promise.all([
        prisma.dailyChallenge.findFirst({ where: { challengeDate: start } }),
        prisma.dailyChallenge.findFirst({ where: { day: fallbackDay } }),
      ]);
      return dated ?? byDay ?? null;
    });

    if (!challenge) return ok(null);
    const attempted = await prisma.challengeAttempt.findFirst({
      where: { userId: session.id, dailyChallengeId: challenge.id },
      select: { id: true, score: true, status: true },
    });
    return ok({ ...challenge, attempted });
  } catch (e) {
    return prismaError(e);
  }
}
