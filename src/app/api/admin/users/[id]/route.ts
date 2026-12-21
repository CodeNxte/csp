import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { PLANS, type PlanId } from "@/lib/game";
import { computeProfileCompletionServer } from "@/lib/profile-completion";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import type { Prisma, UserRole } from "@prisma/client";

/** A user row exactly as /api/admin/users/:id GET fetches it (fields + relations). */
type AdminUserDetailRow = Prisma.UserGetPayload<{
  include: {
    performances: true;
    assessmentAttempts: { orderBy: { created_at: "desc" }; take: 10 };
    activities: { orderBy: { created_at: "desc" }; take: 15 };
    resumes: true;
    userSkills: { include: { skill: true } };
    careerTarget: true;
  };
}>;

/** The content JSON column of a resume, narrowed to the fields this route reads. */
type ResumeContent = {
  skills?: unknown;
  education?: unknown;
} | null;


type Ctx = { params: Promise<{ id: string }> };

function guard(session: { id: number; role: string }, req: Request) {
  return { rl: rateLimit.general(req, session.id) };
}

/** GET /api/admin/users/:id - 360-degree candidate detail (admin/super_admin). */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        performances: true,
        assessmentAttempts: { orderBy: { created_at: "desc" }, take: 10 },
        activities: { orderBy: { created_at: "desc" }, take: 15 },
        resumes: true,
        userSkills: { include: { skill: true } },
        careerTarget: true,
      },
    });
    if (!user) return fail("User not found", 404);

    // Exact payload shape of the include above, so the projections below stay
    // type-checked.
    const u: AdminUserDetailRow = user;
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

    const verifiedSkills = (u.userSkills || []).map((s) => ({
      name: s.skillName, level: s.level || null, verified: s.verified, source: s.source,
    }));
    // content is a JSON column; read the fields the UI expects from it.
    const resumeContent = ((u.resumes?.[0]?.content as ResumeContent | null) ?? null);
    const resumeSkillNames = resumeContent?.skills;
    const known = new Set(verifiedSkills.map((s) => s.name));
    const skillNames: unknown[] = Array.isArray(resumeSkillNames) ? resumeSkillNames : [];
    const extractedSkills = skillNames
      .filter((n): n is string => typeof n === "string" && !known.has(n))
      .map((n) => ({ name: n, level: null, verified: false, source: "resume_extracted" }));

    return ok({
      id: u.id,
      name: u.name,
      email: u.email,
      phone: null,
      status: u.suspended ? "suspended" : "active",
      plan: String(u.planId || "free").toUpperCase(),
      planId: u.planId || "free",
      role: u.role,
      registeredAt: u.created_at,
      lastActiveAt: u.updated_at,
      aptitudeScore: perf?.aptitudeScore || 0,
      skillScore: perf?.skillScore || 0,
      overallScore: perf?.overallScore || 0,
      testsCompleted: u.assessmentAttempts.length,
      streak: u.streak,
      dailyStreak: u.streak,
      xp: Number(u.xp) || 0,
      targetRole: u.target_role || "Full Stack Developer",
      profileCompletion: profileCompletion.pct,
      resumeStatus: u.resumes.length > 0 ? "completed" : "none",
      education: resumeContent?.education || [],
      careerInterests: u.target_role ? [u.target_role] : [],
      skills: [...verifiedSkills, ...extractedSkills],
      strengths: perf?.strengths || [],
      weaknesses: perf?.weaknesses || [],
      resume: {
        status: u.resumes.length > 0 ? "completed" : "none",
        updatedAt: u.resumes?.[0]?.updated_at || u.updated_at,
        title: u.resumes?.[0]?.title || "Standard Resume",
        atsScore: u.resumes?.[0]?.atsScore || 0,
      },
      tests: u.assessmentAttempts.map((a) => ({
        id: a.id, type: a.type, name: a.name, score: a.score, accuracy: a.accuracy,
        questions: a.questions, correct: a.correct, duration: a.duration, status: a.status, date: a.created_at,
        meta: a.meta,
      })),
      activity: u.activities.map((act) => ({
        id: act.id, type: act.type, detail: act.detail, module: act.module,
        score: act.score, duration: act.duration, status: act.status, at: act.created_at,
      })),
      performanceTrend: [],
    });
  } catch (e) {
    return prismaError(e);
  }
}

/** PATCH /api/admin/users/:id - update plan, role, or status (self-demote guarded). */
export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  if (!guard(session, req).rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return fail("Invalid user id", 400);

  const body = (await req.json().catch(() => null)) as { role?: unknown; plan?: unknown; planId?: unknown; suspended?: unknown } | null;
  const { role, plan, planId, suspended } = body ?? {};
  const nextPlan = planId ?? plan;

  // FIELD ALLOW-LISTS - prevent mass assignment of sensitive fields
  const allowedRoleValues = ["user", "admin", "super_admin", "content_admin"];
  const allowedSensitiveFields = new Set(["role", "planId", "suspended"]);

  if (role !== undefined && !allowedRoleValues.includes(String(role))) {
    return fail("Role must be user, admin, super_admin or content_admin", 400);
  }
  if (nextPlan !== undefined && !(PLANS as Record<string, unknown>)[String(nextPlan).toLowerCase()]) {
    return fail("Invalid plan", 400);
  }
  if (id === session.id && (role === "user" || suspended === true)) {
    return fail("You cannot demote or suspend your own admin account", 400);
  }
  if (role === "user") {
    const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (target?.role === "admin" || target?.role === "super_admin") {
      const adminCount = await prisma.user.count({ where: { role: { in: ["admin", "super_admin"] }, suspended: false } });
      if (adminCount <= 1) return fail("At least one active admin is required", 400);
    }
  }

  const data: { role?: UserRole; planId?: string; suspended?: boolean } = {};
  // Only allow role change if explicitly provided and valid
  if (role !== undefined && allowedSensitiveFields.has("role")) {
    data.role = String(role) as UserRole;
  }
  // Only allow planId change if explicitly provided
  if (nextPlan !== undefined && allowedSensitiveFields.has("planId")) {
    data.planId = String(nextPlan).toLowerCase() as PlanId;
  }
  // Only allow suspended change if explicitly provided
  if (suspended !== undefined && allowedSensitiveFields.has("suspended")) {
    data.suspended = Boolean(suspended);
  }

  try {
    const before = await prisma.user.findUnique({
      where: { id },
      select: { role: true, planId: true, suspended: true },
    });
    const updated = await prisma.user.update({ where: { id }, data });
    await writeAdminAudit({
      actor: session,
      action: "Updated user (role/plan/suspension)",
      target: "users",
      entity: "User",
      entityId: id,
      before: before ?? null,
      after: { role: updated.role, planId: updated.planId, suspended: updated.suspended },
      req,
      severity: data.role !== undefined ? "critical" : "warning",
    });
    const { password: _pw, ...safe } = updated;
    void _pw;
    return ok(safe);
  } catch (e) {
    return prismaError(e);
  }
}

/** DELETE /api/admin/users/:id - delete user (self-delete and last-admin guarded). */
export async function DELETE(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  if (!guard(session, req).rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return fail("Invalid user id", 400);
  if (id === session.id) return fail("You cannot delete your own admin account", 400);
  try {
    const target = await prisma.user.findUnique({ where: { id }, select: { role: true } });
    if (!target) return fail("User not found", 404);
    if (target.role === "admin" || target.role === "super_admin") {
      const adminCount = await prisma.user.count({ where: { role: { in: ["admin", "super_admin"] }, suspended: false } });
      if (adminCount <= 1) return fail("At least one active admin is required", 400);
    }
    const deleted = await prisma.user.delete({ where: { id }, select: { email: true, name: true } });
    await writeAdminAudit({
      actor: session,
      action: "Deleted user account",
      target: "users",
      entity: "User",
      entityId: id,
      before: { email: deleted.email, name: deleted.name, role: target.role },
      req,
      severity: "critical",
    });
    return ok({ message: "User deleted successfully" });
  } catch (e) {
    return prismaError(e);
  }
}
