import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { PLANS } from "@/lib/game";
import { rateLimit } from "@/lib/rate-limit";
import { env } from "@/lib/env";

/** GET /api/billing - subscription, usage, and plan summary for the current user. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const user = await prisma.user.findUnique({ where: { id: session.id }, select: { planId: true } });
    const [subscription, invoices, lastPayment] = await Promise.all([
      prisma.subscription.findFirst({ where: { userId: session.id }, orderBy: { created_at: "desc" } }),
      prisma.invoice.findMany({ where: { userId: session.id }, orderBy: { created_at: "desc" }, take: 20 }),
      prisma.payment.findFirst({ where: { userId: session.id }, orderBy: { created_at: "desc" } }),
    ]);
    // Real usage metres: counts since the start of the current calendar month.
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const [resumeCount, interviewCount, chatCount] = await Promise.all([
      prisma.resume.count({ where: { userId: session.id, created_at: { gte: monthStart } } }),
      prisma.assessmentAttempt.count({
        where: { userId: session.id, type: { in: ["interview", "mock_interview"] }, created_at: { gte: monthStart } },
      }),
      prisma.contentHistory.count({ where: { userId: session.id, type: "mentor_chat", created_at: { gte: monthStart } } }),
    ]);
    const planId = (user?.planId ?? "free") as keyof typeof PLANS;
    const plan = PLANS[planId] ?? PLANS.free;
    const lim = { resumes: plan.limits.resumes, chats: plan.limits.chats, interviews: plan.limits.interviews };
    const meter = (used: number, limit: number) => ({ used, limit: limit < 0 ? Infinity : limit });
    return ok({
      planId,
      plan,
      planDetails: plan,
      plans: Object.values(PLANS),
      usage: {
        resumes: meter(resumeCount, lim.resumes),
        chats: meter(chatCount, lim.chats),
        interviews: meter(interviewCount, lim.interviews),
      },
      invoices,
      lastPayment,
      subscription,
      razorpayConfigured: Boolean(env.razorpay.keyId),
    });
  } catch (e) {
    return prismaError(e);
  }
}