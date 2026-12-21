import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";

/**
 * GET /api/content/vocabulary - active vocabulary list.
 *
 * Authenticated: admin-curated content with no public reader. Its only reader is
 * `contentService.getVocabulary()`, which has no importer outside
 * `services/content.service.ts` - nothing renders it on a public page.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const rows = await prisma.vocabularyWord.findMany({
      where: { status: "active" },
      orderBy: { word: "asc" },
      take: 1000,
    });
    return ok(rows);
  } catch {
    return ok([]);
  }
}
