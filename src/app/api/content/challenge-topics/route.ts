import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";

/**
 * GET /api/content/challenge-topics - unique challenge types and categories.
 *
 * Authenticated: admin-curated content with no public reader. Its only reader is
 * `contentService.getChallengeTopics()`, which has no importer outside
 * `services/content.service.ts` - nothing renders it on a public page.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const daily = await prisma.dailyChallenge.findMany({
      where: { status: "active" },
      select: { type: true, category: true },
    });
    const fallback = new Set<string>();
    for (const row of daily) {
      if (row.type) fallback.add(row.type);
      if (row.category) fallback.add(row.category);
    }
    return ok([...fallback].sort());
  } catch {
    return ok([]);
  }
}
