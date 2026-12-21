import "server-only";
import crypto from "crypto";
import { prisma } from "@/server/db";
import { hashPassword } from "@/server/auth/auth";
import { env } from "@/lib/env";
import { sendEmail } from "@/lib/email";
import { renderDefaultEmailTemplate } from "@/lib/email-templates";
import {
  normalizeEmail,
  isBannedEmail,
  notifyBannedRegistrationAttempt,
  isBannedAttemptAllowed,
} from "@/server/auth/bans";

/** Registration session TTL: 10 minutes. */
export const REG_TTL_MS = 10 * 60 * 1000;
/** Resend cooldown: 30 seconds. */
export const REG_RESEND_COOLDOWN_S = 30;
/** Max verification attempts per OTP: 5. */
export const REG_MAX_ATTEMPTS = 5;

/**
 * Hash an OTP using the server JWT secret as a static pepper. Since the OTP
 * is sent via email and only the hash is stored, the salt+pepper approach
 * makes offline cracking of stored hashes impossible even if the DB leaks.
 * The seed is a server-side constant, so the same OTP always hashes the same
 * way for a given session - verification is deterministic.
 */
function hashRegistrationOtp(otp: string): string {
  return crypto.createHmac("sha256", env.jwt.secret).update(otp).digest("hex");
}

/** Timing-safe compare of a stored OTP hash against a candidate. */
function verifyRegistrationOtpHash(storedHash: string, otp: string): boolean {
  const candidate = Buffer.from(hashRegistrationOtp(otp));
  const stored = Buffer.from(storedHash);
  if (candidate.length === 0 || stored.length !== candidate.length) return false;
  return crypto.timingSafeEqual(stored, candidate);
}

/**
 * Build the registration OTP email. Uses the admin-managed template
 * "otp_verification" if available; otherwise the caller-supplied content.
 */
function buildRegistrationOtpEmail(args: { name: string; otp: string; expiresMinutes: number }) {
  const rendered = renderDefaultEmailTemplate("otp_verification", {
    name: args.name || "there",
    otp: args.otp,
    expiresMinutes: String(args.expiresMinutes),
  });
  if (rendered) return rendered;
  const greeting = args.name ? `Hi ${args.name},` : "Hi there,";
  const subject = "Your CareerSphereAI verification code";
  const text = `${greeting}\n\nYour verification code is ${args.otp}. It expires in ${args.expiresMinutes} minutes.\n\nIf you did not request this, ignore this email.`;
  const html = `<p>${greeting}</p><p>Your verification code is <strong>${args.otp}</strong>. It expires in ${args.expiresMinutes} minutes.</p><p>If you did not request this, ignore this email.</p>`;
  return { subject, text, html };
}

/** Best-effort welcome XP - never blocks registration completion. */
async function awardWelcomeXp(userId: number) {
  try {
    const { awardFlatXp } = await import("@/lib/awards");
    await awardFlatXp(userId, "account_created", `account_created:${userId}`);
  } catch { /* best-effort */ }
}

/** Strip password from a user object (mirrors session.ts stripPassword). */
function stripPasswordSafe<T extends { password?: unknown }>(user: T): Omit<T, "password"> {
  const { password: _password, ...safe } = user;
  void _password;
  return safe;
}

/**
 * Create a registration session: store the (to-be-created) user's data in the
 * temporary `registration_sessions` table. No `users` row is created here.
 * Returns `{ otp, emailDelivered, emailDeliveryFailed }`.
 */
export async function createRegistrationSession(params: {
  name: string;
  email: string;
  password: string;
  username?: string;
  target_role?: string;
}): Promise<{ otp: string; emailDelivered: boolean; emailDeliveryFailed: boolean }> {
  const normalized = normalizeEmail(params.email);

  // Check active ban - block immediately.
  if (await isBannedEmail(normalized)) {
    if (!isBannedAttemptAllowed(normalized)) {
      throw new Error("ACCOUNT_BANNED");
    }
    void notifyBannedRegistrationAttempt(normalized).catch(() => {});
    throw new Error("ACCOUNT_BANNED");
  }

  // Check if email is already registered (permanent user exists).
  const existing = await prisma.user.findUnique({
    where: { email: normalized },
    select: { id: true },
  });
  if (existing) {
    throw new Error("EMAIL_ALREADY_REGISTERED");
  }

  const passwordHash = await hashPassword(params.password);
  const otp = crypto.randomInt(0, 1000000).toString().padStart(6, "0");
  const otpHash = hashRegistrationOtp(otp);

  await prisma.registrationSession.upsert({
    where: { email: normalized },
    create: {
      email: normalized,
      name: params.name,
      passwordHash,
      username: params.username || null,
      targetRole: params.target_role || null,
      otpHash,
      expiresAt: new Date(Date.now() + REG_TTL_MS),
    },
    update: {
      name: params.name,
      passwordHash,
      username: params.username || null,
      targetRole: params.target_role || null,
      otpHash,
      expiresAt: new Date(Date.now() + REG_TTL_MS),
      consumed: false,
    },
  });

  let emailDelivered = false;
  let emailDeliveryFailed = false;
  try {
    const template = buildRegistrationOtpEmail({ name: params.name, otp, expiresMinutes: REG_TTL_MS / 60000 });
    const send = sendEmail({
      to: normalized,
      subject: template.subject,
      text: template.text,
      html: template.html,
      templateKey: "otp_verification",
      variables: { name: params.name, otp, expiresMinutes: String(REG_TTL_MS / 60000) },
    })
      .then((v) => ({ ok: v, via: "send" as const }))
      .catch(() => ({ ok: false, via: "send" as const }));
    const timeout = new Promise<{ ok: boolean; via: "timeout" }>((resolve) =>
      setTimeout(() => resolve({ ok: false, via: "timeout" }), 8000),
    );
    const result = await Promise.race([send, timeout]);
    emailDelivered = result.ok;
    if (!result.ok) emailDeliveryFailed = true;
  } catch {
    emailDeliveryFailed = true;
  }

  return { otp, emailDelivered, emailDeliveryFailed };
}

/**
 * Resend OTP for a pending registration session. Same checks as create:
 * banned emails are blocked, existing users are rejected.
 */
export async function resendRegistrationOtp(email: string): Promise<{ emailDelivered: boolean; emailDeliveryFailed: boolean }> {
  const normalized = normalizeEmail(email);

  if (await isBannedEmail(normalized)) {
    throw new Error("ACCOUNT_BANNED");
  }

  const existing = await prisma.user.findUnique({
    where: { email: normalized },
    select: { id: true },
  });
  if (existing) {
    throw new Error("EMAIL_ALREADY_REGISTERED");
  }

  const session = await prisma.registrationSession.findUnique({
    where: { email: normalized },
  });

  if (!session || session.consumed || session.expiresAt <= new Date()) {
    throw new Error("OTP_EXPIRED");
  }

  const otp = crypto.randomInt(0, 1000000).toString().padStart(6, "0");
  const otpHash = hashRegistrationOtp(otp);

  await prisma.registrationSession.update({
    where: { email: normalized },
    data: {
      otpHash,
      expiresAt: new Date(Date.now() + REG_TTL_MS),
      consumed: false,
    },
  });

  let emailDelivered = false;
  let emailDeliveryFailed = false;
  try {
    const template = buildRegistrationOtpEmail({ name: session.name, otp, expiresMinutes: REG_TTL_MS / 60000 });
    const send = sendEmail({
      to: normalized,
      subject: template.subject,
      text: template.text,
      html: template.html,
      templateKey: "otp_verification",
      variables: { name: session.name, otp, expiresMinutes: String(REG_TTL_MS / 60000) },
    })
      .then((v) => ({ ok: v, via: "send" as const }))
      .catch(() => ({ ok: false, via: "send" as const }));
    const timeout = new Promise<{ ok: boolean; via: "timeout" }>((resolve) =>
      setTimeout(() => resolve({ ok: false, via: "timeout" }), 8000),
    );
    const result = await Promise.race([send, timeout]);
    emailDelivered = result.ok;
    if (!result.ok) emailDeliveryFailed = true;
  } catch {
    emailDeliveryFailed = true;
  }

  return { emailDelivered, emailDeliveryFailed };
}

interface VerifyResult {
  success: boolean;
  user?: Record<string, unknown>;
  message?: string;
}

/**
 * Verify a registration OTP and create the permanent User in a transaction.
 * Returns the user on success, or an error code on failure.
 */
export async function verifyRegistrationOtp(email: string, otp: string): Promise<VerifyResult> {
  const normalized = normalizeEmail(email);

  if (await isBannedEmail(normalized)) {
    throw new Error("ACCOUNT_BANNED");
  }

  const session = await prisma.registrationSession.findUnique({
    where: { email: normalized },
  });

  if (!session) {
    return { success: false, message: "OTP_INVALID" };
  }
  if (session.consumed) {
    return { success: false, message: "OTP_INVALID" };
  }
  if (session.expiresAt < new Date()) {
    return { success: false, message: "OTP_EXPIRED" };
  }
  if (session.attempts >= REG_MAX_ATTEMPTS) {
    return { success: false, message: "OTP_RATE_LIMITED" };
  }

  if (!session.otpHash || !verifyRegistrationOtpHash(session.otpHash, otp)) {
    await prisma.registrationSession.update({
      where: { email: normalized },
      data: { attempts: session.attempts + 1 },
    });
    const remaining = REG_MAX_ATTEMPTS - (session.attempts + 1);
    return {
      success: false,
      message: remaining > 0
        ? `OTP_INVALID (${remaining} attempts remaining)`
        : "OTP_RATE_LIMITED",
    };
  }

  // OTP is valid - mark consumed, then create the permanent User in a txn.
  await prisma.registrationSession.update({
    where: { email: normalized },
    data: { consumed: true },
  });

  const finalUsername = session.username || normalized.split("@")[0];

  try {
    const existingUsername = await prisma.user.findUnique({
      where: { username: finalUsername },
      select: { id: true },
    });
    if (existingUsername) {
      return { success: false, message: "REGISTRATION_FAILED" };
    }

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name: session.name,
          email: session.email,
          password: session.passwordHash,
          username: finalUsername,
          role: "user",
          planId: "free",
          target_role: session.targetRole || null,
          verified: true,
          suspended: false,
          banned: false,
          xp: 0,
          streak: 0,
        },
      });

      try {
        await tx.userPerformance.create({ data: { userId: created.id } });
      } catch { /* ignored */ }

      return created;
    });

    void awardWelcomeXp(user.id);
    try {
      const { notifyWelcome } = await import("@/lib/notifications");
      void notifyWelcome(user.id, user.name);
    } catch { /* best-effort notification */ }
    return { success: true, user: stripPasswordSafe(user) };

  } catch {
    return { success: false, message: "REGISTRATION_FAILED" };
  }
}
