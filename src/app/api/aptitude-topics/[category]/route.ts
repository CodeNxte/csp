import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * GET /api/aptitude-topics/:category - topics for one aptitude category.
 *
 * Authenticated, matching GET /api/aptitude-topics: the same admin-curated tree,
 * reached through `dataService.getAptitudeTopicsByCategory()`. Its consumers are
 * /aptitude and /explorers - prefixes `src/proxy.ts` already gates.
 */
export async function GET(req: Request, ctx: { params: Promise<{ category: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const { category } = await ctx.params;
  try {
    const categories = await prisma.aptitudeTopicCategory.findMany({
      include: { topics: { include: { levels: true }, orderBy: { name: "asc" } } },
      orderBy: { name: "asc" },
    });
    const tree: Record<string, { topics: Record<string, { levels: Record<string, string[]> }> }> = {};
    for (const cat of categories) {
      const topics: Record<string, { levels: Record<string, string[]> }> = {};
      for (const topic of cat.topics) {
        const levels: Record<string, string[]> = {};
        for (const lvl of topic.levels) levels[lvl.level] = lvl.subtopics || [];
        topics[topic.name] = { levels };
      }
      tree[cat.name] = { topics };
    }
    const key = category.toLowerCase();
    if (key === "quantitative") {
      return ok(tree["quantitative_aptitude"]?.topics ?? tree["Aptitude"]?.topics ?? {});
    }
    if (key === "logical") {
      return ok(tree["logical_reasoning"]?.topics ?? {});
    }
    if (key === "verbal") {
      return ok(tree["verbal_ability"]?.topics ?? {});
    }
    const match = Object.keys(tree).find(
      (k) => k.toLowerCase() === key || k.toLowerCase().includes(key),
    );
    return ok(match ? (tree[match].topics ?? {}) : {});
  } catch (e) {
    return prismaError(e);
  }
}
