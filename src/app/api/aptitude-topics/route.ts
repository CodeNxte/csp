import { prisma } from "@/server/db";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * GET /api/aptitude-topics - full aptitude topics tree (DB-driven).
 *
 * Authenticated: this is admin-curated content, and every consumer lives behind
 * the workspace prefixes the proxy protects (/aptitude, /explorers). It was
 * previously unauthenticated, which leaked the whole content tree to anonymous
 * callers. The same data is reachable by admins through
 * /api/admin/content/aptitudeTopics.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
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
    return ok(tree);
  } catch (e) {
    return prismaError(e);
  }
}
