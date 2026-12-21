import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getRolesExplorerData } from "@/modules/explorers/data";

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { target_role: true, userSkills: true },
    });
    const owned = new Set((user?.userSkills ?? []).map((s) => s.skillName.toLowerCase()));
    const data = await getRolesExplorerData();

    const matchedRoles = data.roles.map((role) => {
      const reqSkills = [...role.essentialSkills, ...role.recommendedSkills].map(String);
      const unique = Array.from(new Set(reqSkills));
      const matched = unique.filter((s) => owned.has(s.toLowerCase()));
      const missing = unique.filter((s) => !owned.has(s.toLowerCase()));
      const fitScore = unique.length ? Math.round((matched.length / unique.length) * 100) : 65;
      return {
        ...role,
        fitScore,
        matchedSkills: matched,
        missingSkills: missing.slice(0, 6),
        isTargetRole:
          Boolean(user?.target_role) &&
          role.title.toLowerCase() === user!.target_role!.toLowerCase(),
      };
    });

    matchedRoles.sort((a, b) => Number(b.isTargetRole) - Number(a.isTargetRole) || b.fitScore - a.fitScore);
    return ok({ roles: matchedRoles, categories: data.categories, ownedSkillsCount: owned.size });
  } catch (e) {
    return prismaError(e);
  }
}
