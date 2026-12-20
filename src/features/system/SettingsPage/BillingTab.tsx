"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Gift,
  Receipt,
  Sparkles,
  XCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { LinearProgress } from "@/components/ui/Progress";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { apiFetch, apiFetchText } from "@/lib/http";
import { useAuthStore } from "@/stores/auth-store";

export interface BillingPlan {
  id: string;
  name: string;
  price: number;
  priceInr: number;
  priceUsd?: number;
  interval: string;
  limits: { resumes: number; chats: number; interviews: number };
  features: string[];
}

export interface BillingUsageMeter {
  used: number;
  limit: number | null;
}

export interface BillingInvoice {
  id: number;
  invoiceNo?: string;
  planId?: string;
  amount?: number;
  amountPaise?: number;
  status: string;
  created_at: string;
}

export interface BillingSnapshot {
  planId: string;
  plan: BillingPlan;
  plans: BillingPlan[];
  usage: {
    resumes: BillingUsageMeter;
    chats: BillingUsageMeter;
    interviews: BillingUsageMeter;
  };
  invoices: BillingInvoice[];
  lastPayment?: { id: number; planId?: string; status: string; amountPaise?: number; created_at: string } | null;
  subscription?: { status?: string; currentPeriodEnd?: string | null } | null;
  razorpayConfigured?: boolean;
}

interface CheckoutOrder {
  id: string;
  amount: number;
  currency: string;
  planId: string;
  isTest?: boolean;
  razorpayKeyId?: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function BillingTab() {
  const { fetchMe, user } = useAuthStore();
  const [billing, setBilling] = useState<BillingSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);
  const [canceling, setCanceling] = useState(false);

  // Test / Checkout confirmation modal
  const [pendingOrder, setPendingOrder] = useState<{ order: CheckoutOrder; plan: BillingPlan } | null>(null);
  const [verifyingOrder, setVerifyingOrder] = useState(false);

  // Printable Receipt Modal
  const [receiptModal, setReceiptModal] = useState<{ invoiceId: number; html: string } | null>(null);
  const [loadingReceiptId, setLoadingReceiptId] = useState<number | null>(null);

  const loadBilling = async () => {
    try {
      const data = await apiFetch<BillingSnapshot>("/api/billing");
      setBilling(data);
    } catch {
      toast.error("Could not load subscription & billing details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadBilling();
  }, []);

  const verifyCheckout = async (orderId: string, paymentId: string, signature: string) => {
    setVerifyingOrder(true);
    try {
      await apiFetch("/api/billing/verify", {
        method: "POST",
        body: JSON.stringify({
          razorpay_order_id: orderId,
          razorpay_payment_id: paymentId,
          razorpay_signature: signature,
        }),
      });
      toast.success("Subscription activated! Your plan and invoices have been updated.");
      setPendingOrder(null);
      await Promise.all([loadBilling(), fetchMe()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payment verification failed.");
    } finally {
      setVerifyingOrder(false);
    }
  };

  const handleStartUpgrade = async (plan: BillingPlan) => {
    if (plan.id === "free" || plan.price <= 0) return;
    setProcessingPlan(plan.id);
    try {
      const order = await apiFetch<CheckoutOrder>("/api/billing/create-order", {
        method: "POST",
        body: JSON.stringify({ planId: plan.id }),
      });

      if (!order.isTest && order.razorpayKeyId && typeof window !== "undefined" && window.Razorpay) {
        const rz = new window.Razorpay({
          key: order.razorpayKeyId,
          amount: order.amount,
          currency: order.currency || "INR",
          name: "CareerSphereAI",
          description: `${plan.name} Subscription`,
          order_id: order.id,
          prefill: { name: user?.name || "", email: user?.email || "" },
          handler: (resp: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
            void verifyCheckout(resp.razorpay_order_id, resp.razorpay_payment_id, resp.razorpay_signature);
          },
        });
        rz.open();
      } else {
        setPendingOrder({ order, plan });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not initiate checkout.");
    } finally {
      setProcessingPlan(null);
    }
  };

  const handleCancelSubscription = async () => {
    setCanceling(true);
    try {
      await apiFetch("/api/billing/cancel", { method: "POST", body: JSON.stringify({}) });
      toast.success("Subscription canceled and switched back to Starter Free.");
      await Promise.all([loadBilling(), fetchMe()]);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not cancel subscription.");
    } finally {
      setCanceling(false);
    }
  };

  const handleViewReceipt = async (invoiceId: number) => {
    setLoadingReceiptId(invoiceId);
    try {
      const html = await apiFetchText(`/api/billing/invoices/${invoiceId}/receipt`);
      setReceiptModal({ invoiceId, html });
    } catch {
      toast.error("Could not load invoice receipt.");
    } finally {
      setLoadingReceiptId(null);
    }
  };

  const handleDownloadReceiptHtml = () => {
    if (!receiptModal) return;
    const blob = new Blob([receiptModal.html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `CareerSphereAI-Receipt-${receiptModal.invoiceId}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  if (loading || !billing) {
    return <LoadingSkeleton className="h-80" />;
  }

  const isPaidPlan = billing.planId !== "free";
  const usageRows = [
    { label: "Resumes Created (This Month)", meter: billing.usage.resumes },
    { label: "AI Mentor Chats (This Month)", meter: billing.usage.chats },
    { label: "Mock Interviews (This Month)", meter: billing.usage.interviews },
  ];

  return (
    <div className="space-y-6">
      {/* Current Subscription + Usage Meters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card tint="lavender" className="lg:col-span-5 flex flex-col justify-between space-y-5" padding="lg">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <Badge tone="purple">Current Subscription</Badge>
              <Badge tone={isPaidPlan ? "success" : "blue"}>
                {billing.subscription?.status ? billing.subscription.status.toUpperCase() : "ACTIVE"}
              </Badge>
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-[#111B55]">
                {billing.plan?.name || "Starter Free"}
              </h2>
              <p className="text-xs text-[#68739B] mt-1">
                {billing.plan?.priceInr > 0
                  ? `₹${billing.plan.priceInr.toLocaleString()} / ${billing.plan.interval}`
                  : "Free forever · Invite 3 peers for complimentary Pro"}
              </p>
              {billing.subscription?.currentPeriodEnd && isPaidPlan && (
                <p className="text-[11px] font-semibold text-[#7138E8] mt-1">
                  Active until {new Date(billing.subscription.currentPeriodEnd).toLocaleDateString()}
                </p>
              )}
            </div>
            <ul className="space-y-1.5 text-xs text-[#111B55]">
              {(billing.plan?.features || []).map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#16B981] shrink-0" />
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            <Link
              href="/refer"
              className="inline-flex items-center gap-1.5 rounded-full bg-brand-gradient px-4 h-9 text-xs font-semibold text-white shadow-soft"
            >
              <Gift className="h-3.5 w-3.5" />
              <span>Earn Free Pro</span>
            </Link>
            {isPaidPlan && (
              <Button size="sm" variant="danger" onClick={handleCancelSubscription} loading={canceling}>
                <XCircle className="h-3.5 w-3.5" />
                <span>Cancel Plan</span>
              </Button>
            )}
          </div>
        </Card>

        <Card className="lg:col-span-7 space-y-5" padding="lg">
          <CardHeader
            title="Monthly Workspace Quotas"
            subtitle="Live consumption tracked from the start of the current calendar month."
            icon={<Sparkles className="h-4 w-4" />}
          />
          <div className="space-y-4">
            {usageRows.map((row) => {
              const unlimited = row.meter.limit === null || !Number.isFinite(row.meter.limit) || (row.meter.limit ?? 0) < 0;
              const pct = unlimited
                ? 25
                : Math.min(100, Math.round((row.meter.used / Math.max(1, row.meter.limit || 1)) * 100));
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#111B55]">{row.label}</span>
                    <span className="text-[#68739B] tabular-nums">
                      {row.meter.used} / {unlimited ? "Unlimited" : row.meter.limit}
                    </span>
                  </div>
                  <LinearProgress value={pct} />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Plan Comparison & Razorpay Checkout */}
      <Card padding="lg" className="space-y-4">
        <CardHeader
          title="Available Plans"
          subtitle={
            billing.razorpayConfigured
              ? "Instant upgrade via Razorpay verified checkout."
              : "Test-mode checkout is active in this environment so you can verify full subscription & receipt flows."
          }
          icon={<CreditCard className="h-4 w-4" />}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {billing.plans.map((p) => {
            const isCurrent = billing.planId === p.id;
            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-4 flex flex-col justify-between space-y-4 ${
                  isCurrent
                    ? "border-[#7138E8] bg-[#F0EBFF]/40"
                    : "border-[#E1E5F5] bg-white"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-extrabold text-[#111B55]">{p.name}</p>
                    {isCurrent && <Badge tone="purple">Current</Badge>}
                  </div>
                  <p className="text-2xl font-extrabold text-[#111B55] tabular-nums">
                    {p.priceInr > 0 ? `₹${p.priceInr.toLocaleString()}` : "Free"}
                    {p.priceInr > 0 && (
                      <span className="text-xs font-medium text-[#68739B]"> / {p.interval}</span>
                    )}
                  </p>
                  <ul className="space-y-1 text-[11px] text-[#68739B]">
                    {p.features.slice(0, 4).map((feat) => (
                      <li key={feat} className="flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#3185F6] shrink-0 mt-0.5" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isCurrent ? (
                  <Button size="sm" variant="secondary" disabled className="w-full">
                    Active Plan
                  </Button>
                ) : p.priceInr <= 0 ? (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleCancelSubscription}
                    loading={canceling}
                    className="w-full"
                  >
                    Switch to Free
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => handleStartUpgrade(p)}
                    loading={processingPlan === p.id}
                    className="w-full"
                  >
                    Upgrade Now
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Invoices & Printable Receipts */}
      <Card padding="lg" className="space-y-4">
        <CardHeader
          title="Invoices & Receipts"
          subtitle="Verified billing history and downloadable receipts."
          icon={<Receipt className="h-4 w-4" />}
        />
        {!billing.invoices || billing.invoices.length === 0 ? (
          <p className="text-sm text-[#68739B] py-6 text-center">
            No paid invoices on file yet. Upgrade to a Pro plan above to generate your first verified invoice receipt.
          </p>
        ) : (
          <div className="space-y-2.5">
            {billing.invoices.map((inv) => {
              const amountInr =
                typeof inv.amount === "number"
                  ? inv.amount
                  : typeof inv.amountPaise === "number"
                    ? Math.round(inv.amountPaise / 100)
                    : 0;
              return (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E1E5F5] px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-bold text-[#111B55]">
                      {inv.invoiceNo || `Invoice #${inv.id}`}
                    </p>
                    <p className="text-xs text-[#68739B]">
                      {inv.planId ? `${inv.planId} · ` : ""}
                      {new Date(inv.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-[#111B55] tabular-nums">
                      ₹{amountInr.toLocaleString()}
                    </span>
                    <Badge tone="success">{inv.status}</Badge>
                    <Button
                      size="sm"
                      variant="secondary"
                      loading={loadingReceiptId === inv.id}
                      onClick={() => handleViewReceipt(inv.id)}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Receipt</span>
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Checkout Verification Modal (for Sandbox/Test Orders or Razorpay Fallback) */}
      <Modal
        open={Boolean(pendingOrder)}
        onClose={() => setPendingOrder(null)}
        title={`Complete Checkout — ${pendingOrder?.plan.name || ""}`}
      >
        {pendingOrder && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF] p-4 space-y-1">
              <p className="text-xs font-semibold text-[#68739B]">Order Reference</p>
              <p className="text-sm font-bold text-[#111B55] font-sans tabular-nums break-all">{pendingOrder.order.id}</p>
              <p className="text-lg font-extrabold text-[#3185F6] pt-1">
                ₹{Math.round(pendingOrder.order.amount / 100).toLocaleString()} {pendingOrder.order.currency}
              </p>
            </div>
            <p className="text-xs text-[#68739B]">
              {pendingOrder.order.isTest
                ? "Sandbox test order created. Confirm below to simulate payment authorization, activate your plan, and issue a verified invoice receipt."
                : "Razorpay script is unavailable in this iframe; you can verify an authorized payment ID or close this modal."}
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPendingOrder(null)}>
                Cancel
              </Button>
              <Button
                loading={verifyingOrder}
                onClick={() =>
                  verifyCheckout(
                    pendingOrder.order.id,
                    `pay_test_${Date.now()}`,
                    "sig_test_demo",
                  )
                }
              >
                Confirm &amp; Activate Plan
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Receipt Preview Modal */}
      <Modal
        open={Boolean(receiptModal)}
        onClose={() => setReceiptModal(null)}
        title={`Invoice Receipt #${receiptModal?.invoiceId || ""}`}
        maxWidth="max-w-3xl"
      >
        {receiptModal && (
          <div className="space-y-4">
            <iframe
              srcDoc={receiptModal.html}
              title={`Invoice Receipt ${receiptModal.invoiceId}`}
              className="w-full h-[60vh] rounded-xl border border-[#E1E5F5] bg-white"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setReceiptModal(null)}>
                Close
              </Button>
              <Button onClick={handleDownloadReceiptHtml}>
                <Download className="h-4 w-4" />
                <span>Download Receipt</span>
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
