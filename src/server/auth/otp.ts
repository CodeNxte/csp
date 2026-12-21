import "server-only";
import crypto from "crypto";
import { prisma } from "@/server/db";
import { env } from "@/lib/env";
import { sendEmail, buildOtpEmail } from "@/lib/email";

export const OTP_MAX_ATTEMPTS = 5;
export const OTP_TTL_MINUTES = 10;

export function generateOtp(): string {
  const num = crypto.randomInt(100000, 1000000);
  return String(num);
}

export function hashOtp(email: string, otp: string): string {
  const secret = env.jwtSecret || "careersphere-dev-otp-secret";
  return crypto
    .createHmac("sha256", secret)
    .update(`${email.toLowerCase().trim()}:${otp.trim()}`)
    .digest("hex");
}

export function otpHashMatches(storedHash: string, otp: string, email?: string): boolean {
  const candidates = email
    ? [hashOtp(email, otp)]
    : [
        crypto.createHash("sha256").update(otp.trim()).digest("hex"),
        crypto
          .createHmac("sha256", env.jwtSecret || "careersphere-dev-otp-secret")
          .update(otp.trim())
          .digest("hex"),
      ];

  for (const candidate of candidates) {
    const a = Buffer.from(storedHash, "utf8");
    const b = Buffer.from(candidate, "utf8");
    if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
      return true;
    }
  }
  return storedHash === otp.trim();
}

export async function issueOtp(
  email: string,
  type: "email_verification" | "password_reset" = "password_reset",
): Promise<{ emailDelivered: boolean; otp?: string }> {
  const normalizedEmail = email.toLowerCase().trim();
  const otp = generateOtp();
  const otpHash = hashOtp(normalizedEmail, otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  await prisma.otpVerification.create({
    data: {
      email: normalizedEmail,
      type,
      otpHash,
      expiresAt,
      verified: false,
      attempts: 0,
    },
  });

  const tpl = buildOtpEmail({ email: normalizedEmail, otp, type });
  const emailDelivered = await sendEmail({
    to: normalizedEmail,
    subject: tpl.subject,
    text: tpl.text,
    html: tpl.html,
    templateKey: type === "password_reset" ? "password_reset_otp" : "email_verification_otp",
  });

  return {
    emailDelivered,
    ...(process.env.NODE_ENV !== "production" ? { otp } : {}),
  };
}
