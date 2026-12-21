import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getOrLoad, CACHE_TTL } from "@/lib/cache";

export const runtime = "nodejs";

/** GET /api/skill-tests/meta - test engine metadata from the question bank. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    // The three aggregate reads (bank size, skill names, active role titles)
    // are user-independent admin-curated data → one process-local read on
    // repeat (<2ms), invalidated by admin content writes and by TTL. Only the
    // per-user claim lists stay live.
    const staticMeta = await getOrLoad("rs:skillmeta:v1", CACHE_TTL.meta, async () => {
      const [totalQuestions, skills, roles] = await Promise.all([
        prisma.skillQuestion.count(),
        prisma.skillQuestion.groupBy({ by: ["skillName"] }),
        prisma.roleCatalog.findMany({ where: { status: "active" }, select: { title: true } }),
      ]);
      return {
        totalQuestions,
        skillNames: skills.map((c) => c.skillName),
        roleTitles: roles.map((r) => r.title),
      };
    });

    const userSkills = await prisma.userSkill.findMany({
      where: { userId: session.id },
      select: { id: true, skillName: true },
    });
    const claimedSkills = userSkills.map((us) => us.skillName);
    const items = userSkills.map((us, idx) => ({
      id: us.id,
      itemOrder: idx,
      skillName: us.skillName,
      displayStatus: idx === 0 ? "available" : "locked",
    }));

    return ok({
      totalQuestions: staticMeta.totalQuestions,
      categories: staticMeta.skillNames,
      skills: staticMeta.skillNames,
      roles: staticMeta.roleTitles,
      difficulties: ["easy", "medium", "hard"],
      claimedSkills,
      items,
    });
  } catch (e) {
    return prismaError(e);
  }
}
