import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, toIntId, unauthorized } from "@/lib/api-response";

/**
 * GET /api/content/vocabulary/:id - single word ({} when missing, like legacy).
 *
 * Authenticated: admin-curated content with no public reader. Its only reader is
 * `contentService.getVocabularyById()`, which has no importer outside
 * `services/content.service.ts` - nothing renders it on a public page.
 */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return ok({});
  try {
    const row = await prisma.vocabularyWord.findUnique({ where: { id } });
    return ok(row ?? {});
  } catch {
    return ok({});
  }
}
