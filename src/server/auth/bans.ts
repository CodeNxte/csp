import "server-only";
import crypto from "crypto";
import { prisma } from "@/server/db";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email";
import { renderDefaultEmailTemplate } from "@/lib/email-templates";

/** Short-lived notification debounce: one banned email within this window only gets notified once. */
const BAN_NOTIFY_DEBOUNCE_MS = 10 * 60 * 1000; // 10 minutes

/** Short-lived rate-limit for repeated registration attempts from a banned email. */
const BAN_ATTEMPT_WINDOW_MS = 60 * 60 * 1000; // 1 hour
const MAX_BAN_ATTEMPTS_PER_HOUR = 3;

/** In-memory registry of when each banned email was last notified. */
const banNotifyLog = new Map<string, number>();
/** In-memory registry of recent banned-email registration attempts: email -> [timestamps]. */
const banAttemptLog = new Map<string, number[]>();

/**
 * Check whether a normalized email has an active ban.
 * Returns the ban record or null. This is the single source of truth for
 * "is this email banned?" - called by registration, login, OTP verify, and
 * session/auth guards.
 */
export async function isBannedEmail(email: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;
  const row = await prisma.bannedUser.findUnique({
    where: { email: normalized },
    select: { isActive: true },
  });
  return !!(row && row.isActive);
}

/** The full ban record for an email (admin notes excluded - not for the client). */
export async function getBanRecord(email: string): Promise<{
  id: number;
  email: string;
  reason: string;
  bannedAt: Date;
  unbannedAt: Date | null;
  isActive: boolean;
} | null> {
  const normalized = email.trim().toLowerCase();
  const row = await prisma.bannedUser.findUnique({
    where: { email: normalized },
    select: {
      id: true,
      email: true,
      reason: true,
      bannedAt: true,
      unbannedAt: true,
      isActive: true,
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    reason: row.reason,
    bannedAt: row.bannedAt,
    unbannedAt: row.unbannedAt,
    isActive: row.isActive,
  };
}

/**
 * Per-hour attempt counter for a banned email. Returns whether the attempt
 * is allowed (under the cap). Used to throttle repeated registration attempts
 * against the same banned email.
 */
export function isBannedAttemptAllowed(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  const now = Date.now();
  const cutoff = now - BAN_ATTEMPT_WINDOW_MS;
  const attempts = banAttemptLog.get(normalized) ?? [];
  const fresh = attempts.filter((t) => t > cutoff);
  if (fresh.length >= MAX_BAN_ATTEMPTS_PER_HOUR) return false;
  fresh.push(now);
  banAttemptLog.set(normalized, fresh);
  return true;
}

/**
 * Send the "Banned Account Registration Attempt" notification to a banned email.
 * Deduplicated per-email within a short window so repeated attempts don't
 * generate unlimited emails. Never throws - if delivery fails the ban stays
 * enforced. Returns whether a notification was sent (not whether delivery
 * ultimately succeeded).
 */
export async function notifyBannedRegistrationAttempt(email: string, reason?: string): Promise<boolean> {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return false;

  // Per-email debounce: skip if notified within the window.
  const lastNotified = banNotifyLog.get(normalized) ?? 0;
  if (Date.now() - lastNotified < BAN_NOTIFY_DEBOUNCE_MS) return false;
  banNotifyLog.set(normalized, Date.now());

  // Look up the ban record for the reason (never expose adminNotes to the user).
  const ban = await getBanRecord(normalized);
  const supportEmail = env.email.from; // configured application contact (FROM_EMAIL)
  const rendered = renderDefaultEmailTemplate("banned_account_registration_attempt", {
    name: "",
    email: normalized,
    supportEmail,
  });

  try {
    await sendEmail({
      to: normalized,
      subject: rendered?.subject ?? "Account Access Restricted",
      text: rendered?.text ?? `Hello,\n\nWe are unable to proceed with your registration because the email address associated with this request is currently restricted from using CareerSphereAI.\n\nIf you believe this restriction has been applied incorrectly, please contact our support team at ${supportEmail}.\n\nRegards,\nCareerSphereAI Support Team`,
      html: rendered?.html ?? `<p>Hello,</p><p>We are unable to proceed with your registration because the email address associated with this request is currently restricted from using CareerSphereAI.</p><p>If you believe this restriction has been applied incorrectly, please contact our support team at <a href="mailto:${supportEmail}">${supportEmail}</a>.</p><p>Regards,<br/>CareerSphereAI Support Team</p>`,
      templateKey: "banned_account_registration_attempt",
      variables: {
        name: "",
        email: normalized,
        reason: reason || ban?.reason || "",
        supportEmail: supportEmail,
      },
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Normalize an email address consistently: trim whitespace and lowercase.
 * This is the canonical normalization used everywhere emails are compared.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Hash an OTP using a per-registration-session token pepper for additional
 * entropy. Returns hex digest.
 */
export function hashOtpSeed(otp: string, seed: string): string {
  return crypto.createHmac("sha256", seed).update(otp).digest("hex");
}

/**
 * Timing-safe compare of a hashed OTP against a candidate.
 */
export function safeOtpCompare(stored: string, otp: string, seed: string): boolean {
  const candidate = Buffer.from(hashOtpSeed(otp, seed));
  const storedBuf = Buffer.from(stored);
  if (candidate.length === 0 || storedBuf.length !== candidate.length) return false;
  return crypto.timingSafeEqual(storedBuf, candidate);
}
