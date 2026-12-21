import crypto from "crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/server/db";
import { fail, ok } from "@/lib/api-response";
import { logApplicationError } from "@/lib/error-log";
import { PLANS } from "@/lib/game";
import { env } from "@/lib/env";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

function verifyWebhookSignature(rawBody: Buffer, signature: string | null): boolean {
  const secret = env.razorpay.webhookSecret || env.razorpay.keySecret;
  if (!secret || !signature) return false;
  try {
    const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
    return crypto.timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(String(signature), "hex"));
  } catch {
    return false;
  }
}

/** PII-ish keys never stored in the webhook audit log. */
const AUDIT_DROP_KEYS = new Set(["email", "contact", "notes", "phone"]);

function redactForAudit(value: unknown): Prisma.InputJsonValue {
  if (Array.isArray(value)) return value.map(redactForAudit) as unknown as Prisma.InputJsonValue;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (AUDIT_DROP_KEYS.has(k)) continue;
      out[k] = redactForAudit(v);
    }
    return out as Prisma.InputJsonValue;
  }
  return value as Prisma.InputJsonValue;
}

async function handleCapturedPayment(opts: { orderId?: string; paymentId?: string; userId?: number | null; amountPaise?: number }) {
  const { orderId, paymentId, userId, amountPaise } = opts;
  if (!orderId || !paymentId) return { ignored: true as const };
  return prisma.$transaction(async (tx) => {
    const done = await tx.payment.findFirst({ where: { providerOrderId: orderId, status: "success" } });
    if (done) return { alreadyVerified: true as const, plan: done.planId };
    // Bind to the server-created pending row - never to webhook notes/client input.
    // Unknown orders and amount mismatches grant nothing (fail-closed).
    const pending = await tx.payment.findUnique({ where: { providerOrderId: orderId } });
    if (!pending) return { ignored: true as const };
    const ownerId = typeof userId === "number" && Number.isSafeInteger(userId) ? userId : pending.userId;
    if (ownerId !== pending.userId) return { ignored: true as const };
    const stored = (PLANS as Record<string, { price: number }>)[pending.planId];
    if (!stored || !(stored.price > 0)) return { ignored: true as const };
    const expectedPaise = Math.round(stored.price * 100);
    const storedPaise = Number(pending.amountPaise);
    if (!Number.isSafeInteger(storedPaise) || storedPaise <= 0 || storedPaise !== expectedPaise) return { ignored: true as const };
    if (typeof amountPaise === "number" && amountPaise > 0 && amountPaise !== storedPaise) {
      return { ignored: true as const };
    }
    const payment = await tx.payment.update({
      where: { id: pending.id },
      data: { providerPaymentId: paymentId, status: "success", idempotencyKey: `webhook:${orderId}` },
    });
    await tx.user.update({ where: { id: ownerId }, data: { planId: pending.planId } });
    await tx.subscription.updateMany({ where: { userId: ownerId, status: "active" }, data: { status: "cancelled", cancelledAt: new Date() } });
    await tx.subscription.create({ data: { userId: ownerId, planId: pending.planId, status: "active" } });
    await tx.invoice.create({
      data: { userId: ownerId, paymentId: payment.id, planId: pending.planId, amountPaise: storedPaise, currency: "INR", status: "paid" },
    });
    return { alreadyVerified: false as const, plan: pending.planId };
  });
}

/** POST /api/billing/webhooks/razorpay - payment.captured handler (public, HMAC-verified raw body). */
export async function POST(req: Request) {
  const rl = rateLimit.general(req);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const signature = req.headers.get("x-razorpay-signature");
  let rawText = "";
  try {
    rawText = await req.text();
  } catch {
    return fail("Invalid payload", 400);
  }
  const rawBody = Buffer.from(rawText, "utf8");
  const signatureValid = verifyWebhookSignature(rawBody, signature);
  let event: Record<string, unknown>;
  try {
    event = JSON.parse(rawText || "{}") as Record<string, unknown>;
  } catch {
    return fail("Invalid payload", 400);
  }
  const providerEventId = typeof event?.id === "string" || typeof event?.id === "number" ? String(event.id) : null;
  try {
    await prisma.billingWebhookEvent.create({
      data: {
        providerEventId,
        eventType: String((event?.event as string) ?? "unknown"),
        payload: redactForAudit(event),
        signatureValid,
      },
    });
  } catch {
    // audit-log failure (incl. duplicate delivery) must not block acknowledgement
  }
  if (!signatureValid) return fail("Invalid signature", 400);
  if (event?.event === "payment.captured") {
    // Atomic claim: only the first delivery processes; redeliveries ack without side effects.
    if (providerEventId) {
      const claimed = await prisma.billingWebhookEvent.updateMany({
        where: { providerEventId, processed: false },
        data: { processed: true, processedAt: new Date() },
      }).catch(() => null);
      if (claimed && claimed.count === 0) return ok({ received: true, duplicate: true });
    }
    const payload = event.payload as Record<string, unknown> | undefined;
    const entity = payload?.payment as Record<string, unknown> | undefined;
    const inner = (entity?.entity ?? entity) as Record<string, unknown> | undefined;
    if (inner) {
      const notes = (inner.notes ?? {}) as Record<string, unknown>;
      const rawUser = notes.userId;
      const userId = typeof rawUser === "number" ? rawUser : typeof rawUser === "string" && /^\d+$/.test(rawUser) ? parseInt(rawUser, 10) : null;
      try {
        await handleCapturedPayment({
          orderId: typeof inner.order_id === "string" ? inner.order_id : undefined,
          paymentId: typeof inner.id === "string" ? inner.id : undefined,
          userId,
          amountPaise: typeof inner.amount === "number" ? inner.amount : Number(inner.amount ?? 0),
        });
      } catch (e) {
        const err = e as { code?: string };
        // Lost the insert race with a concurrent delivery - already handled, ack cleanly.
        if (err?.code !== "P2002") {
          // Processing failed after the idempotency claim. Release the claim so
          // the provider's guaranteed redelivery can retry, record it on the
          // admin error-log surface, and ack with a structured 5xx - a rethrow
          // would surface as an opaque framework 500 instead of this envelope.
          if (providerEventId) {
            await prisma.billingWebhookEvent
              .updateMany({ where: { providerEventId, processed: true }, data: { processed: false, processedAt: null } })
              .catch(() => null);
          }
          logApplicationError({
            errorCode: "WEBHOOK_PROCESSING_FAILED",
            route: "/api/billing/webhooks/razorpay",
            method: "POST",
            error: e,
            category: "billing",
          });
          return fail("Webhook processing failed", 500);
        }
      }
    }
  }
  return ok({ received: true });
}
