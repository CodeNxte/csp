import crypto from "crypto";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { created, fail, prismaError, unauthorized } from "@/lib/api-response";
import { PLANS } from "@/lib/game";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";

/** POST /api/billing/create-order - checkout order for a paid plan (amount server-derived). */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const planId = String(body.planId ?? "");
  const plan = (PLANS as Record<string, { price: number }>)[planId];
  if (!planId || !plan) return fail("Invalid plan selected", 400);
  if (planId === "free" || !(plan.price > 0)) return fail("The Free plan needs no checkout", 400);
  const amountPaise = Math.round(plan.price * 100);
  try {
    if (env.razorpay.keyId && env.razorpay.keySecret) {
      try {
        const mod = (await import("razorpay")) as unknown as {
          default: new (opts: { key_id: string; key_secret: string }) => {
            orders: { create: (o: unknown) => Promise<Record<string, unknown>> };
          };
        };
        const razorpay = new mod.default({ key_id: env.razorpay.keyId, key_secret: env.razorpay.keySecret });
        const order = await razorpay.orders.create({
          amount: amountPaise,
          currency: "INR",
          receipt: `csp_${crypto.randomBytes(4).toString("hex")}`,
          notes: { planId, userId: String(session.id) },
        });
        const orderId = String(order.id);
        await prisma.payment.create({
          data: { userId: session.id, providerOrderId: orderId, planId, amountPaise, status: "pending" },
        });
        return created({ ...order, planId, razorpayKeyId: env.razorpay.keyId, isTest: false });
      } catch {
        return fail("Payment service unavailable. Please try again later.", 503);
      }
    }
    if (env.isProduction) {
      return fail("Payment service unavailable. Please try again later.", 503);
    }
    const order = {
      id: `order_TEST_${crypto.randomBytes(6).toString("hex")}`,
      amount: amountPaise,
      currency: "INR",
      planId,
      status: "created",
      isTest: true,
      createdAt: new Date().toISOString(),
    };
    await prisma.payment.create({
      data: { userId: session.id, providerOrderId: order.id, planId, amountPaise, status: "pending" },
    });
    return created(order);
  } catch (e) {
    return prismaError(e);
  }
}
