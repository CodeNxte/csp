import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { TOTAL_DAYS, endOfDay, getDayDefinition, getDayQuestions, getProgress } from "@/modules/daily-challenge/lib";

export const runtime = "nodejs";

/** POST /api/daily-challenge/start { day } - sequential unlock; creates an active attempt. */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as { day?: number };
  const day = Math.min(Math.max(1, Number(body.day) || 1), TOTAL_DAYS);
  try {
    const progress = await getProgress(session.id);
    if (day > progress.currentDay) return fail(`Day ${day} is locked. Complete Day ${progress.currentDay} first.`, 403);
    if (progress.completedDays.includes(day)) {
      return fail(`Day ${day} is already completed.`, 409);
    }
    const def = await getDayDefinition(day);
    const questions = await getDayQuestions(def);
    const existingCount = await prisma.challengeAttempt.count({ where: { userId: session.id, day } });
    const attempt = await prisma.challengeAttempt.create({
      data: {
        userId: session.id,
        dailyChallengeId: def.dailyChallengeId,
        day,
        attemptIndex: existingCount + 1,
        questionIds: questions.map((q) => BigInt(q.id)),
        answers: {},
        score: 0,
        correct: 0,
        total: questions.length,
        durationSec: 0,
        status: "active",
        isRetake: existingCount > 0,
        expiresAt: endOfDay(),
      },
      select: { id: true, attemptIndex: true, expiresAt: true },
    });
    return ok({ attemptId: attempt.id, attemptIndex: attempt.attemptIndex, expiresAt: attempt.expiresAt, day, challenge: def, questions }, 201);
  } catch (e) {
    return prismaError(e);
  }
}
