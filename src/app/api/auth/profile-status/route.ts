import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { ok, unauthorized, prismaError } from "@/lib/api-response";
import { computeProfileCompletionServer } from "@/lib/profile-completion";

/** GET /api/auth/profile-status - completion signal driving the profile-completion flow. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: {
        name: true,
        email: true,
        phone: true,
        location: true,
        target_role: true,
        education_status: true,
        degree: true,
        college: true,
        graduation_year: true,
        careerTarget: { select: { targetRole: true, skills: true } },
        userSkills: { select: { id: true, skillName: true } },
      },
    });

    const completion = computeProfileCompletionServer(user || {});
    return ok({
      profileComplete: completion.isComplete,
      isProfileComplete: completion.isComplete,
      is_profile_complete: completion.isComplete,
      profileCompletion: completion.pct,
      missing: completion.missing,
    });
  } catch (e) {
    return prismaError(e);
  }
}
