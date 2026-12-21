import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized, toIntId } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

type Ctx = { params: Promise<{ id: string }> };

function normalizeName(v: string): string {
  return v.toLowerCase().trim().replace(/[^a-z0-9+#. ]/g, "").replace(/\s+/g, " ").trim();
}

/**
 * GET /api/users/:id/skills - get user's skills with skill catalog references.
 */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return fail("Invalid user id", 400);

  // Only allow self or admin
  if (id !== session.id && session.role !== "admin" && session.role !== "super_admin") {
    return forbidden("Access denied");
  }

  try {
    const userSkills = await prisma.userSkill.findMany({
      where: { userId: id },
      include: { skill: true },
    });

    const skills = (userSkills).map((us) => ({
      id: us.skill.id,
      name: us.skill.name,
      level: us.level,
      source: us.source,
      verified: us.verified,
    }));

    return ok({ skills });
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * PUT /api/users/:id/skills - replace user's skills.
 * Body: { skills: Array<{ name: string; level?: string }> }
 */
export async function PUT(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return fail("Invalid user id", 400);

  // Only allow self or admin
  if (id !== session.id && session.role !== "admin" && session.role !== "super_admin") {
    return forbidden("Access denied");
  }

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const body = (await req.json().catch(() => null)) as {
      skills?: Array<{ name: string; level?: string | null }>;
    } | null;

    if (!body || !Array.isArray(body.skills)) {
      return fail("Invalid request body: skills array required", 400);
    }

    // Validate skill names
    for (const s of body.skills) {
      if (typeof s.name !== "string" || !s.name.trim()) {
        return fail("Each skill must have a valid name", 400);
      }
    }

    // Process in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Find or create all skills
      const skillRecords: { skillId: number; name: string; level: string | null }[] = [];
      const seenNames = new Set<string>();

      for (const s of body.skills!) {
        const trimmedName = s.name.trim();
        const normalized = normalizeName(trimmedName);

        if (seenNames.has(normalized)) continue;
        seenNames.add(normalized);

        // Find existing skill by normalizedName
        let skill = await tx.skill.findUnique({
          where: { normalizedName: normalized },
          select: { id: true, name: true },
        });

        if (!skill) {
          // Create new skill
          skill = await tx.skill.create({
            data: { name: trimmedName, normalizedName: normalized },
            select: { id: true, name: true },
          });
        }

        skillRecords.push({
          skillId: skill.id,
          name: skill.name,
          level: s.level || null,
        });
      }

      // 2. Delete all existing user_skills for this user
      await tx.userSkill.deleteMany({ where: { userId: id } });

      // 3. Create new user_skill associations
      if (skillRecords.length > 0) {
        await tx.userSkill.createMany({
          data: skillRecords.map((s) => ({
            userId: id,
            skillId: s.skillId,
            skillName: s.name,
            level: s.level,
            source: "manual",
          })),
        });
      }

      // 4. Fetch updated skills
      const updated = await tx.userSkill.findMany({
        where: { userId: id },
        include: { skill: true },
      });

      return (updated).map((us) => ({
        id: us.skill.id,
        name: us.skill.name,
        level: us.level,
        source: us.source,
        verified: us.verified,
      }));
    });

    return ok({ skills: result });
  } catch (e) {
    return prismaError(e);
  }
}