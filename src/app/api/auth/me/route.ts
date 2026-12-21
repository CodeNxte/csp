import { getSessionUser } from "@/server/auth/auth";
import { ok, unauthorized, prismaError } from "@/lib/api-response";
import { stripPassword } from "@/server/auth/session";
import { computeProfileCompletionServer } from "@/lib/profile-completion";
import type { Prisma } from "@prisma/client";

/** The exact user payload `GET /api/auth/me` reads (fields + relations). */
type SessionUserRow = Prisma.UserGetPayload<{
  include: { userSkills: { include: { skill: true } }; careerTarget: true };
}>;

/** GET /api/auth/me - current session profile. */
export async function GET(req: Request) {
  try {
    const user = await getSessionUser<SessionUserRow>(req, {
      include: {
        userSkills: { include: { skill: true } },
        careerTarget: true,
      },
    });
    if (!user) return unauthorized();

    const u: SessionUserRow = user;
    const stripped = stripPassword(u);

    // Build current_skills for frontend compatibility
    const currentSkills = (u.userSkills || []).map((us) => ({
      name: us.skill.name,
      level: us.level,
    }));
    const skillNames = currentSkills.map((s) => s.name);
    const targetRole = u.target_role || u.careerTarget?.targetRole || null;

    const completion = computeProfileCompletionServer({
      ...stripped,
      target_role: targetRole,
      targetRole: targetRole,
      current_skills: currentSkills,
      existingSkills: skillNames,
      skills: currentSkills,
    });

    return ok({
      ...stripped,
      target_role: targetRole,
      targetRole: targetRole,
      current_skills: currentSkills,
      existingSkills: skillNames,
      skills: currentSkills,
      profileCompletion: completion.pct,
      onboarded: completion.isComplete,
      isProfileComplete: completion.isComplete,
      is_profile_complete: completion.isComplete,
    });
  } catch (e) {
    return prismaError(e);
  }
}
