import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

type Ctx = { params: Promise<{ id: string }> };

/**
 * GET /api/admin/banned-users/:id/history - audit trail for a ban record.
 *
 * The `banned_users` table is a single mutable row: reactivations update the
 * same row rather than inserting duplicates (so email uniqueness is preserved).
 * The full change history is therefore in `audit_logs`, which every admin
 * write already records. This endpoint surfaces that trail for a given
 * ban record, keyed by the entity id.
 */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return ok([]);

  try {
    const logs = await prisma.auditLog.findMany({
      where: { entity: "BannedUser", entityId: String(id) },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        action: true,
        target: true,
        entity: true,
        entityId: true,
        beforeData: true,
        afterData: true,
        adminName: true,
        ipAddress: true,
        severity: true,
        createdAt: true,
      },
    });

    return ok(logs);
  } catch (e) {
    return prismaError(e);
  }
}
