import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { PLANS } from "@/lib/game";
import { rateLimit } from "@/lib/rate-limit";

/** POST /api/billing/subscribe - free downgrade only (paid upgrades need verified checkout). */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const planId = String(body.planId ?? "");
  if (!planId || !(PLANS as Record<string, unknown>)[planId]) {
    return fail("Valid planId is required", 400);
  }
  if (planId !== "free") {
    return fail("Paid plan upgrades require payment verification. Please use the checkout flow.", 400);
  }
  try {
    await prisma.$transaction([
      prisma.subscription.updateMany({ where: { userId: session.id, status: "active" }, data: { status: "cancelled", cancelledAt: new Date() } }),
      prisma.user.update({ where: { id: session.id }, data: { planId: "free" } }),
    ]);
    return ok({ message: "Switched to free plan", plan: "free" });
  } catch (e) {
    return prismaError(e);
  }
}
