import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";

/**
 * GET /api/content/challenges - active daily-challenge definitions.
 *
 * Authenticated: admin-curated content with no public reader. Its readers are
 * `contentService.getChallenges()` and the /daily-challenge pages via
 * GET /api/daily-challenge/program, both of which `src/proxy.ts` gates.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const rows = await prisma.dailyChallenge.findMany({
      where: { status: "active" },
      orderBy: { day: "asc" },
    });
    return ok(
      rows.map((prog) => ({
        id: prog.id,
        day: prog.day,
        type: prog.type,
        title: prog.title,
        description: prog.description,
        instructions: prog.instructions,
        taskText: prog.taskText,
        category: prog.category,
        topic: prog.topic,
        difficulty: prog.difficulty,
        questionCount: prog.questionCount,
        xpReward: prog.xpReward,
      })),
    );
  } catch {
    return ok([]);
  }
}
