"use client";

import { useCallback, useState } from "react";
import { useBillingStore } from "@/stores/billing-store";
import { useAuthStore } from "@/stores/auth-store";
import api, { type CompatError } from "@/services/api";
import toast from "react-hot-toast";

const CHECKOUT_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

/** Order created by the backend; amounts are derived server-side. */
interface RazorpayOrder {
  id: string;
  amount: number;
  currency?: string;
  /** True when the backend is in test mode (no Razorpay keys configured). */
  isTest?: boolean;
  razorpayKeyId?: string;
}

export interface VerifyPaymentInput {
  orderId: string;
  paymentId: string;
  signature: string;
  planId: string;
  onSuccess?: (data: Record<string, unknown>) => void;
}

export interface OpenCheckoutInput {
  planId: string;
  onSuccess?: (data: Record<string, unknown>) => void;
}

let scriptPromise: Promise<boolean> | null = null;

function loadCheckoutScript(): Promise<boolean> {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve(true);
  if (!scriptPromise) {
    scriptPromise = new Promise<boolean>((resolve) => {
      const script = document.createElement("script");
      script.src = CHECKOUT_SCRIPT;
      script.async = true;
      script.onload = () => resolve(Boolean(window.Razorpay));
      script.onerror = () => {
        scriptPromise = null;
        resolve(false);
      };
      document.body.appendChild(script);
    });
  }
  return scriptPromise;
}

function errorMessage(err: unknown, fallback: string): string {
  const e = err as CompatError | undefined;
  const msg = e?.response?.data?.message;
  if (typeof msg === "string" && msg) return msg;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function useRazorpay() {
  const [loading, setLoading] = useState(false);
  const { setPlan, fetchBillingData } = useBillingStore();
  const user = useAuthStore((s) => s.user);

  const verifyAndActivate = useCallback(
    async ({ orderId, paymentId, signature, planId, onSuccess }: VerifyPaymentInput) => {
      try {
        const verifyRes = await api.post<{ plan?: string; alreadyVerified?: boolean }>(
          "/api/billing/verify",
          {
            razorpay_order_id: orderId,
            razorpay_payment_id: paymentId,
            razorpay_signature: signature,
            planId,
          },
        );
        const data = (verifyRes.data?.data ?? {}) as { plan?: string; alreadyVerified?: boolean };
        setPlan(data.plan || planId);
        toast.success(
          data.alreadyVerified
            ? "Payment was already recorded - plan is active."
            : `Upgraded to ${planId} plan successfully!`,
        );
        void fetchBillingData();
        onSuccess?.(data as Record<string, unknown>);
        return data as Record<string, unknown>;
      } catch (err) {
        toast.error(errorMessage(err, "Payment verification failed. Please contact support."));
        throw err;
      }
    },
    [setPlan, fetchBillingData],
  );

  const openRazorpay = useCallback(
    async ({ planId, onSuccess }: OpenCheckoutInput): Promise<void> => {
      if (!planId || planId === "free") {
        toast.error("Select a paid plan to check out.");
        return;
      }
      setLoading(true);
      try {
        // 1. Create order on backend (amount derived server-side from the plan)
        const orderRes = await api.post<RazorpayOrder>("/api/billing/create-order", { planId });
        const order = (orderRes.data?.data ?? (orderRes.data as unknown)) as RazorpayOrder;
        if (!order?.id) throw new Error("No order returned");

        // 2. Development fallback: backend is in test mode (no Razorpay keys).
        //    Complete with synthetic test ids so the flow stays exercisable.
        if (order.isTest) {
          toast("Test mode: no real charge - activating plan.", { icon: "🧪" });
          await verifyAndActivate({
            orderId: order.id,
            paymentId: `pay_TEST_${Date.now()}`,
            signature: "test_signature",
            planId,
            onSuccess,
          });
          return;
        }

        // 3. Live checkout
        const ready = await loadCheckoutScript();
        if (!ready || !window.Razorpay) {
          toast.error("Payment widget failed to load. Check your connection and retry.");
          return;
        }
        if (!order.razorpayKeyId) {
          toast.error("Payment is not configured. Contact support.");
          return;
        }
        const razorpay = new window.Razorpay({
          key: order.razorpayKeyId,
          amount: order.amount,
          currency: order.currency || "INR",
          name: "CareerSphereAI",
          description: `Upgrade to ${planId} plan`,
          order_id: order.id,
          prefill: {
            name: user?.name || "",
            email: user?.email || "",
            contact: typeof user?.phone === "string" ? user.phone : "",
          },
          theme: { color: "#2563EB" },
          handler: (response) => {
            void verifyAndActivate({
              orderId: response.razorpay_order_id,
              paymentId: response.razorpay_payment_id,
              signature: response.razorpay_signature,
              planId,
              onSuccess,
            }).catch(() => {});
          },
          modal: {
            ondismiss: () => {
              setLoading(false);
            },
          },
        });
        razorpay.on("payment.failed", () => {
          toast.error("Payment failed. No charge was made.");
          setLoading(false);
        });
        razorpay.open();
      } catch (err) {
        toast.error(errorMessage(err, "Failed to initiate payment. Please try again."));
      } finally {
        setLoading(false);
      }
    },
    [user, verifyAndActivate],
  );

  return { openRazorpay, loading };
}

export default useRazorpay;
