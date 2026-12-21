import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/admin/referrals - list all referral codes and performance metrics (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const [referrals, totalCount, completedCount] = await Promise.all([
      prisma.referral.findMany({
        orderBy: { createdAt: "desc" },
        take: 200,
        include: {
          referrer: { select: { id: true, name: true, email: true, username: true } },
          referee: { select: { id: true, name: true, email: true, username: true } },
        },
      }),
      prisma.referral.count(),
      prisma.referral.count({ where: { status: "completed" } }),
    ]);

    const totalXpAwarded = completedCount * 200;

    return ok({
      metrics: {
        totalReferrals: totalCount,
        completedReferrals: completedCount,
        pendingReferrals: totalCount - completedCount,
        conversionRate: totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0,
        totalXpAwarded,
      },
      items: referrals.map((r) => ({
        id: r.id,
        code: r.code,
        status: r.status,
        rewardXp: r.rewardXp,
        rewardMonths: r.rewardMonths,
        referrerId: r.referrerId,
        referrerName: r.referrer?.name || "Unknown",
        referrerEmail: r.referrer?.email || "",
        refereeId: r.refereeId,
        refereeName: r.referee?.name || null,
        refereeEmail: r.referee?.email || null,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
    });
  } catch (e) {
    return prismaError(e);
  }
}

/** PATCH /api/admin/referrals - update referral reward amount or status. */
export async function PATCH(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const body = (await req.json().catch(() => ({}))) as {
      id?: number;
      rewardXp?: number;
      status?: string;
    };

    if (!body.id) return fail("Referral ID is required", 400);

    const updated = await prisma.referral.update({
      where: { id: Number(body.id) },
      data: {
        ...(body.rewardXp !== undefined ? { rewardXp: Number(body.rewardXp) } : {}),
        ...(body.status ? { status: String(body.status) } : {}),
      },
    });

    return ok(updated);
  } catch (e) {
    return prismaError(e);
  }
}
