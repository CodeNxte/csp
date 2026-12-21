import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/admin/audit - admin action audit log (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const entries = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
    return ok(
      entries.map((e) => ({
        id: e.id,
        admin: e.adminName,
        action: e.action,
        target: e.target || "-",
        time: e.createdAt,
        severity: e.severity,
      })),
    );
  } catch (e) {
    return prismaError(e);
  }
}
