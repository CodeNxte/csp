import "server-only";
import crypto from "crypto";
import { prisma } from "./db";
import { env } from "./env";
import { buildOtpEmail, sendEmail } from "./email";

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_EXPIRES_MINUTES = 10;
export const OTP_MAX_ATTEMPTS = 5;
const OTP_SEND_TIMEOUT_MS = 8000;

export function hashOtp(otp: string): string {
  const pepper = env.otp.pepper;
  if (pepper) return crypto.createHmac("sha256", pepper).update(otp).digest("hex");
  return crypto.createHash("sha256").update(otp).digest("hex");
}

/**
 * Timing-safe compare of a stored OTP hash against `otp`.
 *
 * The candidate digest is produced by `hashOtp`, i.e. with the hashing mode that is
 * configured right now: plain sha256 when no pepper is set, HMAC-SHA256 keyed with the
 * pepper when one is. A stored hash is therefore only accepted when it was produced
 * with that same mode - a peppered (HMAC) hash never matches a plain-sha256 candidate,
 * and a legacy plain-sha256 hash never matches an HMAC candidate. Setting
 * `OTP_PEPPER` on a deployment consequently invalidates every code issued before it
 * was set, which is bounded by the 10-minute OTP TTL (`OTP_TTL_MS`).
 */
export function otpHashMatches(storedHash: string, otp: string): boolean {
  const candidate = Buffer.from(hashOtp(otp));
  const stored = Buffer.from(storedHash);
  if (candidate.length === 0 || stored.length !== candidate.length) return false;
  return crypto.timingSafeEqual(stored, candidate);
}

export function createOtp(): string {
  return String(crypto.randomInt(0, 1000000)).padStart(6, "0");
}

/** Issue OTP: wipe previous codes of that type, store hashed, email best-effort (8s race). */
export async function issueOtp(email: string, type: string): Promise<{ emailDelivered: boolean }> {
  const otp = createOtp();
  const normalizedEmail = email.toLowerCase();
  const previous = await prisma.otpVerification.findFirst({
    where: { email: normalizedEmail, type, verified: false },
    orderBy: { createdAt: "desc" },
  });
  await prisma.otpVerification.deleteMany({ where: { email: normalizedEmail, type } });
  const owner = await prisma.user.findUnique({ where: { email: normalizedEmail }, select: { id: true } });
  await prisma.otpVerification.create({
    data: {
      email: normalizedEmail,
      userId: owner?.id ?? null,
      type,
      otpHash: hashOtp(otp),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      attempts: previous?.attempts ?? 0,
    },
  });

  let name = "";
  try {
    const u = await prisma.user.findUnique({ where: { email: normalizedEmail }, select: { name: true } });
    if (u?.name) name = u.name;
  } catch { /* greeting fallback */ }

  const template = buildOtpEmail({ name, otp, type, expiresMinutes: OTP_EXPIRES_MINUTES });
  const send = sendEmail({
    to: normalizedEmail,
    subject: template.subject,
    text: template.text,
    html: template.html,
    templateKey: "otp_verification",
    variables: { name, otp, expiresMinutes: String(OTP_EXPIRES_MINUTES) },
    userId: owner?.id,
  })
    .then((v) => ({ ok: v, via: "send" as const }))
    .catch(() => ({ ok: false, via: "send" as const }));
  const timeout = new Promise<{ ok: boolean; via: "timeout" }>((resolve) =>
    setTimeout(() => resolve({ ok: false, via: "timeout" }), OTP_SEND_TIMEOUT_MS),
  );
  const result = await Promise.race([send, timeout]);
  return { emailDelivered: result.ok };
}
