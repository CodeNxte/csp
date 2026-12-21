import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getProgramDays } from "@/modules/daily-challenge/lib";

export const runtime = "nodejs";

/** GET /api/daily-challenge/program - 30-day cycle (DailyChallenge else program days else synthetic). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const { program, days } = await getProgramDays();
    const [doneAttempts, doneSubmissions] = await Promise.all([
      prisma.challengeAttempt.findMany({
        where: { userId: session.id, status: "completed" },
        select: { day: true },
      }),
      prisma.challengeSubmission.findMany({
        where: { userId: session.id, isCorrect: true },
        select: { day: true },
      }),
    ]);
    const completedDays = [
      ...new Set([
        ...doneAttempts.map((d) => d.day),
        ...doneSubmissions.map((d) => d.day),
      ]),
    ].sort((a, b) => a - b);

    return ok({ program, days, completedDays, totalDays: 30 });
  } catch (e) {
    return prismaError(e);
  }
}
