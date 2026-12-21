import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";

/**
 * GET /api/content/topics - flattened aptitude-topic list (DB with fallback).
 *
 * Authenticated: admin-curated content with no public reader. Its only reader is
 * `contentService.getTopics()`, which has no importer outside
 * `services/content.service.ts` - nothing renders it on a public page.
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
    const list: unknown[] = [];
    for (const cat of categories) {
      for (const topic of cat.topics) {
        const subtopics: Array<{ name: string; level: string }> = [];
        for (const level of topic.levels) {
          for (const s of level.subtopics) subtopics.push({ name: s, level: level.level });
        }
        list.push({
          id: topic.id,
          name: topic.name,
          module: cat.name,
          categoryId: cat.id,
          subtopics,
          levels: topic.levels.map((l) => l.level),
        });
      }
    }
    return ok(list);
  } catch {
    return ok([]);
  }
}
