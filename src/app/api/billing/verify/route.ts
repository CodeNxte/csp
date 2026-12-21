import crypto from "crypto";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { PLANS } from "@/lib/game";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";

function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string): boolean {
  if (!env.razorpay.keySecret || !signature) return false;
  try {
    const expected = crypto.createHmac("sha256", env.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest("hex");
    return crypto.timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(String(signature), "hex"));
  } catch {
    return false;
  }
}

/** POST /api/billing/verify - verify a completed Razorpay checkout (idempotent per order id).
 *
 * Anti-tampering: the granted plan and amount ALWAYS come from the server-created
 * pending Payment row (written by create-order). The client `planId` is ignored
 * for granting - the checkout signature only covers order|payment, so accepting
 * a client plan here would let a cheap valid payment grant any plan.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const razorpay_order_id = String(body.razorpay_order_id ?? "");
  const razorpay_payment_id = String(body.razorpay_payment_id ?? "");
  const razorpay_signature = String(body.razorpay_signature ?? "");
  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return fail("All payment verification fields are required", 400);
  }
  const isTestOrder = razorpay_order_id.startsWith("order_TEST_");
  if (isTestOrder && env.isProduction) {
    return fail("Payment processing is not configured. Contact support.", 503);
  }
  if (env.razorpay.keySecret) {
    if (!verifyCheckoutSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      return fail("Payment verification failed. Signature mismatch.", 400);
    }
  } else if (!isTestOrder) {
    return fail("Payment processing is not configured. Contact support.", 503);
  }
  try {
    const existing = await prisma.payment.findFirst({ where: { providerOrderId: razorpay_order_id, status: "success" } });
    if (existing && existing.userId === session.id) {
      const invoice = await prisma.invoice.findFirst({ where: { paymentId: existing.id } });
      return ok({ success: true, message: "Payment verified successfully", alreadyVerified: true, plan: existing.planId, invoice });
    }
    const result = await prisma.$transaction(async (tx) => {
      const current = await tx.payment.findUnique({ where: { providerOrderId: razorpay_order_id } });
      if (!current) {
        const err = new Error("Order not found. Create a checkout order first.") as Error & { statusCode?: number };
        err.statusCode = 404;
        throw err;
      }
      if (current.userId !== session.id) {
        const err = new Error("Order does not belong to this user") as Error & { statusCode?: number };
        err.statusCode = 403;
        throw err;
      }
      // Re-check inside the txn: a concurrent verify may have completed first.
      if (current.status === "success") {
        const invoice = await tx.invoice.findFirst({ where: { paymentId: current.id } });
        return { payment: current, invoice, alreadyVerified: true as const };
      }
      // Bind to the server-created row - never to client input.
      const stored = (PLANS as Record<string, { price: number }>)[current.planId];
      if (!stored || !(stored.price > 0)) {
        const err = new Error("Order has an invalid plan. Create a new checkout order.") as Error & { statusCode?: number };
        err.statusCode = 400;
        throw err;
      }
      const expectedPaise = Math.round(stored.price * 100);
      const storedPaise = Number(current.amountPaise);
      if (!Number.isSafeInteger(storedPaise) || storedPaise <= 0 || storedPaise !== expectedPaise) {
        const err = new Error("Order amount mismatch. Create a new checkout order.") as Error & { statusCode?: number };
        err.statusCode = 400;
        throw err;
      }
      const payment = await tx.payment.update({
        where: { id: current.id },
        data: { providerPaymentId: razorpay_payment_id, status: "success", idempotencyKey: `verify:${razorpay_order_id}` },
      });
      await tx.user.update({ where: { id: session.id }, data: { planId: current.planId } });
      await tx.subscription.updateMany({ where: { userId: session.id, status: "active" }, data: { status: "cancelled", cancelledAt: new Date() } });
      await tx.subscription.create({ data: { userId: session.id, planId: current.planId, status: "active" } });
      const invoice = await tx.invoice.create({
        data: { userId: session.id, paymentId: payment.id, planId: current.planId, amountPaise: storedPaise, currency: "INR", status: "paid" },
      });
      return { payment, invoice, alreadyVerified: false as const };
    });
    return ok({ success: true, message: "Payment verified successfully", alreadyVerified: result.alreadyVerified, plan: result.payment.planId, invoice: result.invoice });
  } catch (e) {
    const err = e as { statusCode?: number; message?: string; code?: string };
    if (err?.statusCode) return fail(err.message ?? "Verification failed", err.statusCode);
    // Unique-violation on a concurrent insert path means another request won - dedupe, don't 500.
    if (err?.code === "P2002") {
      return ok({ success: true, message: "Payment verified successfully", alreadyVerified: true });
    }
    return prismaError(e);
  }
}
