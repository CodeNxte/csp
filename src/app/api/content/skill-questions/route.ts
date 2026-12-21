import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { resolveSkillAliases } from "@/lib/question-bank";

/**
 * GET /api/content/skill-questions - catalog; correct answers are never exposed.
 *
 * Authenticated: admin-curated content with no public reader. Its only reader is
 * `contentService.getSkillQuestions()`, which has no importer outside
 * `services/content.service.ts` - nothing renders it on a public page.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const skillId = (new URL(req.url).searchParams.get("skillId") || "").trim();
  try {
    const candidates = skillId ? resolveSkillAliases(skillId) : [];
    const skillWhere = skillId
      ? candidates.length === 1
        ? { skillName: { equals: candidates[0], mode: "insensitive" as const } }
        : { OR: candidates.map((c) => ({ skillName: { equals: c, mode: "insensitive" as const } })) }
      : {};

    const rows = await prisma.skillQuestion.findMany({
      where: {
        status: "active",
        ...skillWhere,
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });
    return ok(
      rows.map(({ correctAnswer: _answer, ...question }) => question),
    );
  } catch {
    return ok([]);
  }
}
