import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, unauthorized, prismaError } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { istDayKey } from "@/lib/progress";


/**
 * POST /api/working-time - receive working time update from frontend.
 *
 * Body: {
 *   elapsedSeconds: number,  // time spent in this session
 *   totalSeconds?: number      // optional: total accumulated so far
 * }
 *
 * Updates user's daily working time in UserPerformance.
 * Implements 30-minute daily rule and streak logic.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.telemetry(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as { elapsedSeconds?: number; totalSeconds?: number };
  const elapsed = Number(body.elapsedSeconds ?? 0);
  const previousTotal = Number(body.totalSeconds ?? 0);

  if (elapsed <= 0) return ok({ dailyWorkingTime: previousTotal, dailyCompleted: false });

  try {
    // The user + performance reads are independent -> one concurrent roundtrip.
    const [user, perf] = await Promise.all([
      prisma.user.findUnique({ where: { id: session.id }, select: { streak: true, lastStreakAt: true } }),
      prisma.userPerformance.findUnique({
        where: { userId: session.id },
        select: { dailyCompleted: true, bestStreak: true, lastActiveDate: true, dailyWorkingTime: true },
      }),
    ]);

    const today = istDayKey(new Date());
    const last = user?.lastStreakAt ? istDayKey(new Date(user.lastStreakAt)) : null;
    const lastActive = perf?.lastActiveDate ? istDayKey(new Date(perf.lastActiveDate)) : null;

    // --- Daily reset logic ---
    // If we're in a new day (last active was a different IST day), reset daily working time
    let dailyTotal = previousTotal;
    if (lastActive !== today) {
      // New day started - reset daily working time (yesterday's time doesn't carry over)
      dailyTotal = 0;
    }

    // --- Accumulate working time ---
    const newDailyTotal = dailyTotal + elapsed;

    // --- 30-Minute Rule ---
    // The daily requirement is 30 minutes (1800 seconds) of actual activity.
    // Mark dailyCompleted once the user has accumulated at least 30 minutes in a day.
    const requirementMs = 1800; // 30 minutes in seconds
    const wasCompleted = perf?.dailyCompleted ?? false;
    const newlyMet = !wasCompleted && newDailyTotal >= requirementMs;
    const dailyCompleted = newlyMet || wasCompleted;

    // --- Streak logic ---
    // Only meaningful activity advances streak. Login-type activities are excluded
    // at the frontend/API level; here we just ensure we don't reset streak unnecessarily.
    let newStreak = user?.streak ?? 0;
    if (last !== today) {
      // Last activity was on a different day
      const yesterday = istDayKey(new Date(Date.now() - 86400000));
      if (last === yesterday) {
        // Streak continues from yesterday
        newStreak = (user?.streak ?? 0) + 1;
      } else {
        // Streak reset - last activity was not yesterday
        newStreak = 1;
      }
    }

    // --- Update UserPerformance ---
    // dailyWorkingTime is BigInt in Prisma; lastActiveDate is required (no default),
    // and there is no `streak` column on this model (streak lives on User).
    await prisma.userPerformance.upsert({
      where: { userId: session.id },
      create: {
        userId: session.id,
        dailyWorkingTime: BigInt(newDailyTotal),
        lastActiveDate: new Date(),
        dailyCompleted,
      },
      update: {
        dailyWorkingTime: BigInt(newDailyTotal),
        lastActiveDate: new Date(),
        dailyCompleted,
        // Preserve overall best streak
        bestStreak: Math.max(user?.streak ?? newStreak, perf?.bestStreak ?? 0),
      },
    });

    // --- Also update User model streak ---
    await prisma.user.update({
      where: { id: session.id },
      data: { streak: newStreak, lastStreakAt: new Date() },
    });

    return ok({ 
      dailyWorkingTime: newDailyTotal, 
      dailyCompleted,
      streak: newStreak,
      requirementSeconds: requirementMs 
    });
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * GET /api/working-time - get current user's daily working time status.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  try {
    const perf = await prisma.userPerformance.findUnique({ where: { userId: session.id } });
    const requirementMs = 1800; // 30 minutes
    const dailyWorkingTime = Number(perf?.dailyWorkingTime ?? 0);
    const dailyCompleted = perf?.dailyCompleted ?? false;

    return ok({ 
      dailyWorkingTime, 
      dailyCompleted,
      requirementSeconds: requirementMs,
      progressPercent: dailyWorkingTime >= requirementMs ? 100 : Math.round((dailyWorkingTime / requirementMs) * 100)
    });
  } catch (e) {
    return prismaError(e);
  }
}