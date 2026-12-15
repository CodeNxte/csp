"use client";
/**
 * Shared constants for the email-OTP verification flow.
 * OTP_TTL_MS must match the backend OTP lifetime (server auth routes).
 */
export const PENDING_STORAGE_KEY = "pendingVerification";
export const OTP_TTL_MS = 10 * 60 * 1000;
export const RESEND_COOLDOWN_S = 30;
export const OTP_LENGTH = 6;
