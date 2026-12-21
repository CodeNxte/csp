import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** POST /api/billing/cancel - cancel subscription, immediate free downgrade. */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    await prisma.$transaction([
      prisma.subscription.updateMany({ where: { userId: session.id, status: "active" }, data: { status: "cancelled", cancelledAt: new Date() } }),
      prisma.user.update({ where: { id: session.id }, data: { planId: "free" } }),
    ]);
    return ok({ plan: "free", message: "Subscription cancelled. You are now on the Free plan." });
  } catch (e) {
    return prismaError(e);
  }
}
