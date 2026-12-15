"use client";

import { create } from "zustand";
import api, { type CompatError } from "@/services/api";
import toast from "react-hot-toast";
import type { BillingPlan, Invoice } from "@/types";

/** Per-feature usage meter (used / limit). */
export interface UsageMeter {
  used: number;
  limit: number;
}

export interface BillingUsage {
  resumes: UsageMeter;
  chats: UsageMeter;
  interviews: UsageMeter;
}

export interface BillingState {
  plan: string;
  planDetails: Record<string, unknown> | null;
  plans: BillingPlan[];
  usage: BillingUsage;
  invoices: Invoice[];
  lastPayment: Record<string, unknown> | null;
  subscription: Record<string, unknown> | null;
  razorpayConfigured: boolean;
  isLoading: boolean;
  cancelling: boolean;
  loadError: boolean;
  loaded: boolean;

  fetchBillingData: () => Promise<void>;
  fetchPlans: () => Promise<void>;
  setPlan: (plan: string) => void;
  cancelSubscription: () => Promise<boolean>;
  downloadReceipt: (invoice: Invoice | string | number) => Promise<void>;
}

const DEFAULT_USAGE: BillingUsage = {
  resumes: { used: 0, limit: 3 },
  chats: { used: 0, limit: 50 },
  interviews: { used: 0, limit: 3 },
};

export const useBillingStore = create<BillingState>((set, get) => ({
  plan: "free",
  planDetails: null,
  plans: [],
  usage: DEFAULT_USAGE,
  invoices: [],
  lastPayment: null,
  subscription: null,
  razorpayConfigured: false,
  isLoading: false,
  cancelling: false,
  loadError: false,
  loaded: false,

  fetchBillingData: async () => {
    set({ isLoading: true, loadError: false });
    try {
      const res = await api.get<Record<string, unknown>>("/api/billing");
      const data = (res.data?.data ?? (res.data as unknown)) as Record<string, unknown>;
      set({
        plan: (data.plan as string) || "free",
        planDetails: (data.planDetails as Record<string, unknown>) || null,
        plans: (data.plans as BillingPlan[]) || [],
        usage: (data.usage as BillingUsage) || get().usage,
        invoices: (data.invoices as Invoice[]) || [],
        lastPayment: (data.lastPayment as Record<string, unknown>) || null,
        subscription: (data.subscription as Record<string, unknown>) || null,
        razorpayConfigured: Boolean(data.razorpayConfigured),
        isLoading: false,
        loadError: false,
        loaded: true,
      });
    } catch {
      set({ isLoading: false, loadError: true });
    }
  },

  fetchPlans: async () => {
    try {
      const res = await api.get<{ plans?: BillingPlan[] }>("/api/billing/plans");
      const data = (res.data?.data ?? {}) as { plans?: BillingPlan[] };
      if (Array.isArray(data.plans)) set({ plans: data.plans });
    } catch {
      /* plans stay as-is; catalog constants remain the fallback */
    }
  },

  setPlan: (plan) => set({ plan }),

  cancelSubscription: async () => {
    set({ cancelling: true });
    try {
      const res = await api.post<{ message?: string }>("/api/billing/cancel");
      const data = (res.data?.data ?? {}) as { message?: string };
      toast.success(data.message || "Subscription cancelled.");
      await get().fetchBillingData();
      return true;
    } catch (err) {
      const e = err as CompatError | undefined;
      toast.error(e?.response?.data?.message || "Cancellation failed. Please try again.");
      return false;
    } finally {
      set({ cancelling: false });
    }
  },

  downloadReceipt: async (invoice) => {
    const invoiceId = typeof invoice === "object" ? invoice.id : invoice;
    // Receipt reference is derived from the invoice id (no stored invoiceNo).
    const invoiceNo = `INV-${String(invoiceId).padStart(6, "0")}`;
    try {
      const res = await api.get<unknown>(`/api/billing/invoices/${invoiceId}/receipt`);
      // Non-JSON responses arrive as the raw Blob in the envelope's `data`
      // (see `readRawBody` in `@/lib/http`); JSON ones keep `{ data }`. The
      // receipt route answers `text/html`, so the payload is the HTML and its
      // own content type decides the file extension.
      const payload = (res.data?.data ?? res.data) as Blob | ArrayBuffer | string | null | undefined;
      if (payload === null || payload === undefined) throw new Error("Empty receipt body");
      const type = payload instanceof Blob ? payload.type : "";
      const blob = new Blob([payload as BlobPart], { type });
      const ext = type.includes("wordprocessingml")
        ? "docx"
        : type.includes("html")
          ? "html"
          : /pdf/.test(type)
            ? "pdf"
            : "html";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `receipt-${invoiceNo}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch {
      toast.error("Could not download the receipt.");
    }
  },
}));
