import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { stripPassword } from "@/server/auth/session";
import { computeProfileCompletionServer } from "@/lib/profile-completion";
import type { Prisma } from "@prisma/client";

/** A user row exactly as /api/admin/users fetches it (fields + relations). */
type AdminUserRow = Prisma.UserGetPayload<{
  include: {
    userSkills: { include: { skill: true } };
    performances: true;
    careerTarget: true;
  };
}>;

/** GET /api/admin/users - user management list (search + pagination). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const url = new URL(req.url);
  const search = url.searchParams.get("search") ?? "";
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("pageSize") ?? "20", 10) || 20));
  const where = search
    ? { OR: [{ email: { contains: search, mode: "insensitive" as const } }, { name: { contains: search, mode: "insensitive" as const } }, { username: { contains: search, mode: "insensitive" as const } }] }
    : {};

  try {
    const [rows, total] = await Promise.all([
      prisma.user.findMany({
        where,
        orderBy: { id: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          userSkills: { include: { skill: true } },
          performances: true,
          careerTarget: true,
        },
      }),
      prisma.user.count({ where }),
    ]);

    const data = rows.map((u: AdminUserRow) => {
      // `performances` is a one-to-one relation (not a list).
      const perf = u.performances;
      const profileCompletion = computeProfileCompletionServer({
        name: u.name,
        phone: u.phone,
        location: u.location,
        target_role: u.target_role,
        bio: u.bio,
        current_skills: (u.userSkills || []).map((us) => ({ name: us.skill.name, level: us.level })),
        education_status: u.education_status,
        degree: u.degree,
        college: u.college,
        graduation_year: u.graduation_year,
        linkedin_url: u.linkedin_url,
        github_url: u.github_url,
      });

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        username: u.username,
        phone: u.phone,
        status: u.suspended ? "suspended" : "active",
        role: u.role,
        planId: u.planId,
        targetRole: u.target_role,
        overallScore: perf?.overallScore || 0,
        lastActiveAt: u.lastLoginAt ?? u.updated_at,
        dailyStreak: u.streak || 0,
        xp: Number(u.xp) || 0,
        profileCompletion: profileCompletion.pct,
        skills: (u.userSkills || []).map((us) => ({ id: us.skill.id, name: us.skill.name, level: us.level })),
        createdAt: u.created_at,
      };
    });

    // The projected row above has no password, so stripPassword is a no-op here;
    // the explicit type argument keeps the call type-checked without a cast.
    return ok(data.map((u) => stripPassword<Record<string, unknown>>(u)), 200, { pagination: { page, pageSize, total } });
  } catch (e) {
    return prismaError(e);
  }
}