import { prisma } from "@/server/db";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";

const CATEGORY_MAP: Record<string, string> = {
  quantitative: "quantitative_aptitude",
  logical: "logical_reasoning",
  verbal: "verbal_ability",
  analytical: "analytical_and_data_reasoning",
  general: "general_aptitude",
  placement: "placement_priority_topics",
  Aptitude: "Aptitude",
};

/**
 * GET /api/data/aptitude-topics/:category - topics for one category (short-key aliases supported).
 *
 * Authenticated, matching GET /api/aptitude-topics: the same admin-curated tree.
 * Its only reader is `dataService.getAptitudeTopicsByCategory()`, whose consumers
 * live on /aptitude and /explorers - prefixes `src/proxy.ts` already gates.
 */
export async function GET(req: Request, ctx: { params: Promise<{ category: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const raw = (await ctx.params).category;
  try {
    const categories = await prisma.aptitudeTopicCategory.findMany({
      include: { topics: { include: { levels: true }, orderBy: { name: "asc" } } },
      orderBy: { name: "asc" },
    });
    const aptitude: Record<string, { topics: unknown }> = {};
    for (const cat of categories) {
      const topics: Record<string, unknown> = {};
      for (const topic of cat.topics) {
        const levels: Record<string, unknown> = {};
        for (const lvl of topic.levels) levels[lvl.level] = lvl.subtopics || [];
        topics[topic.name] = { levels };
      }
      aptitude[cat.name] = { topics };
    }
    const key = CATEGORY_MAP[raw] || raw;
    return ok(aptitude[key]?.topics || aptitude[raw]?.topics || {});
  } catch {
    return ok({});
  }
}
