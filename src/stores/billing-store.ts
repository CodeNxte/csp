"use client";

import { create } from "zustand";
import { apiFetch } from "@/lib/http";

export interface BillingSummary {
  planId: string;
  status: string;
  invoices: Array<{
    id: number;
    planId: string;
    amountPaise: number;
    currency: string;
    status: string;
    created_at: string;
  }>;
}

interface BillingState {
  summary: BillingSummary | null;
  loading: boolean;
  fetchBilling: () => Promise<BillingSummary | null>;
}

export const useBillingStore = create<BillingState>((set) => ({
  summary: null,
  loading: false,
  async fetchBilling() {
    set({ loading: true });
    try {
      const data = await apiFetch<BillingSummary>("/api/billing");
      set({ summary: data, loading: false });
      return data;
    } catch {
      set({ loading: false });
      return null;
    }
  },
}));
