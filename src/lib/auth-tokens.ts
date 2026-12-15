"use client";

/**
 * Legacy token-storage cleanup.
 *
 * Sessions are httpOnly-cookie-only now: the server sets `token` /
 * `refreshToken` cookies (see lib/session.ts), the API client sends them via
 * `credentials: "same-origin"`, and refresh falls back to the cookie - no
 * session material is ever readable from JS, so XSS cannot exfiltrate it.
 *
 * This module keeps `clearTokens()` so login/logout/refresh flows wipe any
 * pre-migration localStorage copies. Do not store new tokens here.
 */

const KEYS = ["token", "refreshToken"];

const isBrowser = () => typeof window !== "undefined" && typeof window.localStorage !== "undefined";

/** Remove any legacy localStorage session copies. */
export function clearTokens(): void {
  if (!isBrowser()) return;
  try {
    for (const k of KEYS) window.localStorage.removeItem(k);
  } catch {
    /* noop */
  }
}
