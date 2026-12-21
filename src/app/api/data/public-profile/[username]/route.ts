import { prisma } from "@/server/db";
import { notFound, ok, prismaError } from "@/lib/api-response";
import { findPublicProfileUser, getPublicProfileBadges } from "@/lib/public-profile";

/** GET /api/data/public-profile/:username - public profile (no auth, safe fields only). */
export async function GET(_req: Request, ctx: { params: Promise<{ username: string }> }) {
  const username = decodeURIComponent((await ctx.params).username);
  try {
    const user = await findPublicProfileUser(username);
    if (!user) return notFound("User not found");

    const [badges, latestResume, perf] = await Promise.all([
      getPublicProfileBadges(user.id),
      prisma.resume.findFirst({
        where: { userId: user.id, published: true },
        orderBy: { updated_at: "desc" },
        select: { title: true, atsScore: true, updated_at: true },
      }),
      prisma.userPerformance.findUnique({
        where: { userId: user.id },
        select: { overallScore: true },
      }).catch(() => null),
    ]);

    const skills: string[] = [];
    const careerScore =
      perf?.overallScore && perf.overallScore > 0
        ? perf.overallScore
        : Math.min(100, Math.round(Number(user.xp ?? 0) / 50));
    return ok({
      name: user.name,
      username: user.username,
      headline: user.target_role || "CareerSphereAI Member",
      location: user.location || null,
      bio: user.bio || null,
      avatar: user.profile_image || null,
      careerScore,
      xp: Number(user.xp ?? 0),
      streak: user.streak || 0,
      badges,
      resume: latestResume
        ? { title: latestResume.title, lastUpdated: latestResume.updated_at, atsScore: latestResume.atsScore || 0 }
        : { lastUpdated: null, atsScore: 0 },
      skills: skills.slice(0, 12),
      achievements: badges,
    });
  } catch (e) {
    return prismaError(e);
  }
}
