/** Billing (plans and invoices) domain types. */

import type { ISODateString } from "./common";

export interface BillingPlan {
  id: string;
  name: string;
  priceMonthly?: number;
  /** Rupees; the pricing page reads this. */
  price?: number;
  /** 'month' | 'year' - drives the "/mo" vs "/yr" suffix. */
  interval?: 'month' | 'year' | string;
  features?: string[];
  priceLabel?: string;
  desc?: string;
  badge?: string | null;
  popular?: boolean;
  [key: string]: unknown;
}

export interface Invoice {
  id: string;
  amount: number;
  status: string;
  issuedAt: ISODateString;
  [key: string]: unknown;
}
