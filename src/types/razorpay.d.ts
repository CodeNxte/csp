/**
 * Ambient declarations for third-party browser globals that have no bundled
 * types. Kept in one place so the rest of the app can use them safely.
 *
 * This file deliberately has no top-level import/export: that keeps it a global
 * script, so the interfaces below are visible project-wide.
 */

interface RazorpayPaymentResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayPrefill {
  name?: string;
  email?: string;
  contact?: string;
}

interface RazorpayTheme {
  color?: string;
}

interface RazorpayModal {
  ondismiss?: () => void;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency?: string;
  name?: string;
  description?: string;
  order_id?: string;
  prefill?: RazorpayPrefill;
  theme?: RazorpayTheme;
  handler?: (response: RazorpayPaymentResponse) => void;
  modal?: RazorpayModal;
}

/** Minimal surface of the Razorpay checkout instance that this app uses. */
interface RazorpayInstance {
  open: () => void;
  on: (event: string, handler: (payload?: unknown) => void) => void;
}

interface RazorpayConstructor {
  new (options: RazorpayCheckoutOptions): RazorpayInstance;
}

interface Window {
  Razorpay?: RazorpayConstructor;
}
