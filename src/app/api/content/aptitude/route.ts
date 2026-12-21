import { prisma } from "@/server/db";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/content/aptitude - question catalog (answers stripped, like legacy).
 *
 * Authenticated: admin-curated content with no public reader. Its only readers are
 * `contentService.getAptitudeQuestions()` / `getAptitudeByTopic()` /
 * `getAptitudeByDifficulty()`, none of which has an importer outside
 * `services/content.service.ts` - nothing renders it on a public page.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const url = new URL(req.url);
  const topic = (url.searchParams.get("topic") ?? "").trim();
  const difficulty = (url.searchParams.get("difficulty") ?? "").trim();
  try {
    const rows = await prisma.aptitudeQuestion.findMany({
      where: {
        status: "active",
        ...(topic ? { OR: [{ topic: { contains: topic, mode: "insensitive" as const } }, { category: { contains: topic, mode: "insensitive" as const } }] } : {}),
        ...(difficulty ? { difficulty } : {}),
      },
      orderBy: [{ topic: "asc" }, { id: "asc" }],
      take: 500,
    });
    const safe = rows.map((q) => {
      const { correctAnswer: _omit, ...rest } = q;
      void _omit;
      return rest;
    });
    return ok(safe);
  } catch {
    return ok([]);
  }
}
