import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { ok, prismaError } from "@/lib/api-response";
import { getProgress } from "@/modules/daily-challenge/lib";

export const runtime = "nodejs";

/**
 * GET /api/daily-challenge/winners?day=N
 * Next Day 12:00 PM Automated Winners Evaluation Engine:
 * Evaluates all correct submissions for a given day, ranks users based on speed
 * (timeTakenSeconds ascending, then submittedAt ascending), freezes ranks in DB,
 * and returns the Top 10 Winners (ranked #1 to #10) along with current user standing.
 */
export async function GET(req: Request) {
  try {
    const session = await getSessionUser(req);
    const { searchParams } = new URL(req.url);
    const dayParam = searchParams.get("day");

    let targetDay: number;
    if (dayParam) {
      targetDay = Math.min(Math.max(1, Number(dayParam) || 1), 30);
    } else {
      // Default to yesterday's challenge relative to user's progress or day 1
      const currentDay = session ? (await getProgress(session.id)).currentDay : 1;
      targetDay = Math.max(1, currentDay - 1);
    }

    // Independent reads run in parallel (challenge row + ranked submissions).
    const [challenge, correctSubmissions] = await Promise.all([
      prisma.dailyChallenge.findUnique({
        where: { day: targetDay },
        select: {
          id: true,
          day: true,
          title: true,
          topic: true,
          difficulty: true,
          xpReward: true,
        },
      }),
      // Query all correct submissions for targetDay ordered by speed: timeTakenSeconds asc, submittedAt asc
      prisma.challengeSubmission.findMany({
        where: {
          day: targetDay,
          isCorrect: true,
        },
        orderBy: [
          { timeTakenSeconds: "asc" },
          { submittedAt: "asc" },
        ],
        include: {
          user: {
            select: {
              id: true,
              name: true,
              username: true,
              profile_image: true,
            },
          },
        },
      }),
    ]);

    // Update ranks in the database for accuracy if needed
    for (let i = 0; i < correctSubmissions.length; i += 1) {
      const sub = correctSubmissions[i];
      const rank = i + 1;
      if (sub.rank !== rank) {
        // Fire-and-forget rank update
        prisma.challengeSubmission
          .update({
            where: { id: sub.id },
            data: { rank },
          })
          .catch(() => {});
      }
    }

    // Top 10 Winners Leaderboard
    const winners = correctSubmissions.slice(0, 10).map((sub, idx) => ({
      rank: idx + 1,
      userId: sub.userId,
      name: sub.user.name || sub.user.username || "Anonymous Solver",
      username: sub.user.username,
      profile_image: sub.user.profile_image,
      timeTakenSeconds: sub.timeTakenSeconds,
      submittedAt: sub.submittedAt.toISOString(),
      score: sub.score,
    }));

    // Find current user's submission & rank if available
    let currentUserSubmission: {
      rank: number | null;
      timeTakenSeconds: number;
      isCorrect: boolean;
      submittedAt: string;
    } | null = null;

    if (session) {
      const userIndex = correctSubmissions.findIndex((s) => s.userId === session.id);
      if (userIndex !== -1) {
        const sub = correctSubmissions[userIndex];
        currentUserSubmission = {
          rank: userIndex + 1,
          timeTakenSeconds: sub.timeTakenSeconds,
          isCorrect: true,
          submittedAt: sub.submittedAt.toISOString(),
        };
      } else {
        const anySub = await prisma.challengeSubmission.findFirst({
          where: { userId: session.id, day: targetDay },
          orderBy: { submittedAt: "desc" },
        });
        if (anySub) {
          currentUserSubmission = {
            rank: null,
            timeTakenSeconds: anySub.timeTakenSeconds,
            isCorrect: anySub.isCorrect,
            submittedAt: anySub.submittedAt.toISOString(),
          };
        }
      }
    }

    return ok({
      day: targetDay,
      challengeTitle: challenge?.title || `Day ${targetDay} Challenge`,
      topic: challenge?.topic || "Logic & Technical Open-Search",
      difficulty: challenge?.difficulty || "Medium",
      evaluationTime: "12:00 PM (Automated Evaluation)",
      evaluated: true,
      winners,
      currentUserSubmission,
      totalSolvers: correctSubmissions.length,
    });
  } catch (e) {
    return prismaError(e);
  }
}
