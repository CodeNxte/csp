import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import {
  buildRoadmap,
  loadCompletedPhases,
  loadSpeedDrillPhrases,
  totalLevels,
} from "@/lib/speed-drill-plan";

/**
 * GET /api/practice/speed-drill/roadmap - level-by-level progress + unlock states.
 * Query params: page (default 1), pageSize (default 10).
 * Paginated: returns up to pageSize levels starting from (page-1)*pageSize.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const url = new URL(req.url);
    const page = Math.max(1, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
    const pageSize = Math.min(50, Math.max(1, Number.parseInt(url.searchParams.get("pageSize") ?? "10", 10) || 10));

    const phrases = await loadSpeedDrillPhrases();
    const completedPhases = await loadCompletedPhases(session.id);
    const { levels, currentLevel } = buildRoadmap(phrases, completedPhases);

    const total = levels.length;
    const start = (page - 1) * pageSize;
    const pageLevels = levels.slice(start, start + pageSize);
    const completedLevels = levels.filter((l) => l.status === "completed").length;

    return ok({
      totalLevels: totalLevels(),
      total,
      completedLevels,
      currentLevel,
      page,
      pageSize,
      hasMore: start + pageSize < total,
      levels: pageLevels,
    });
  } catch (e) {
    return prismaError(e);
  }
}
