import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/admin/activity - system-wide activity log (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const activities = await prisma.userActivity.findMany({
      orderBy: { created_at: "desc" },
      take: 100,
      include: { user: { select: { id: true, name: true } } },
    });
    return ok(
      activities.map((act) => ({
        id: act.id,
        userId: act.userId,
        userName: act.user?.name || "User",
        type: act.type,
        detail: act.detail,
        score: act.score,
        duration: act.duration,
        module: act.module || "System",
        status: act.status,
        at: act.created_at,
      })),
    );
  } catch (e) {
    return prismaError(e);
  }
}
