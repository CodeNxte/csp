import { prisma } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import { isBannedEmail, normalizeEmail } from "@/lib/bans";
import { buildOtpEmail, sendEmail } from "@/lib/email";
import { generateOtp, hashOtp, OTP_MAX_ATTEMPTS, OTP_TTL_MINUTES, otpHashMatches } from "@/lib/otp";

export async function createRegistrationSession(input: {
  name: string;
  email: string;
  password: string;
  username?: string | null;
  target_role?: string | null;
}): Promise<{ emailDelivered: boolean; emailDeliveryFailed: boolean }> {
  const normalizedEmail = normalizeEmail(input.email);

  if (await isBannedEmail(normalizedEmail)) {
    throw new Error("ACCOUNT_BANNED");
  }

  const existing = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existing) {
    throw new Error("EMAIL_ALREADY_REGISTERED");
  }

  const passwordHash = await hashPassword(input.password);
  const otp = generateOtp();
  const otpHash = hashOtp(normalizedEmail, otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);
  const username =
    input.username?.trim() ||
    `${normalizedEmail.split("@")[0].replace(/[^a-z0-9_]/gi, "_")}_${Math.floor(100 + Math.random() * 900)}`;

  await prisma.registrationSession.upsert({
    where: { email: normalizedEmail },
    create: {
      email: normalizedEmail,
      name: input.name.trim(),
      username,
      passwordHash,
      targetRole: input.target_role ?? null,
      otpHash,
      expiresAt,
      attempts: 0,
    },
    update: {
      name: input.name.trim(),
      username,
      passwordHash,
      targetRole: input.target_role ?? null,
      otpHash,
      expiresAt,
      attempts: 0,
    },
  });

  const tpl = buildOtpEmail({ email: normalizedEmail, otp, type: "email_verification" });
  const delivery = await sendEmail({
    to: normalizedEmail,
    subject: tpl.subject,
    text: tpl.text,
    html: tpl.html,
    templateKey: "email_verification",
  });

  return {
    emailDelivered: delivery.sent,
    emailDeliveryFailed: !delivery.sent,
  };
}

export async function resendRegistrationOtp(
  email: string,
): Promise<{ emailDelivered: boolean; emailDeliveryFailed: boolean }> {
  const normalizedEmail = normalizeEmail(email);

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });
  if (existingUser) {
    throw new Error("EMAIL_ALREADY_REGISTERED");
  }

  const session = await prisma.registrationSession.findUnique({
    where: { email: normalizedEmail },
  });
  if (!session) {
    throw new Error("OTP_EXPIRED");
  }

  const otp = generateOtp();
  const otpHash = hashOtp(normalizedEmail, otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

  await prisma.registrationSession.update({
    where: { email: normalizedEmail },
    data: { otpHash, expiresAt, attempts: 0 },
  });

  const tpl = buildOtpEmail({ email: normalizedEmail, otp, type: "email_verification" });
  const delivery = await sendEmail({
    to: normalizedEmail,
    subject: tpl.subject,
    text: tpl.text,
    html: tpl.html,
    templateKey: "email_verification",
  });

  return {
    emailDelivered: delivery.sent,
    emailDeliveryFailed: !delivery.sent,
  };
}

export async function verifyRegistrationOtp(
  email: string,
  otp: string,
): Promise<{ success: boolean; message?: string; user?: unknown }> {
  const normalizedEmail = normalizeEmail(email);
  const reg = await prisma.registrationSession.findUnique({
    where: { email: normalizedEmail },
  });

  if (!reg) {
    return { success: false, message: "OTP_EXPIRED" };
  }
  if (reg.expiresAt < new Date()) {
    return { success: false, message: "OTP_EXPIRED" };
  }
  if (reg.attempts >= OTP_MAX_ATTEMPTS) {
    return { success: false, message: "OTP_RATE_LIMITED" };
  }

  const valid =
    otpHashMatches(reg.otpHash, otp, normalizedEmail) || otpHashMatches(reg.otpHash, otp);

  if (!valid) {
    const nextAttempts = reg.attempts + 1;
    await prisma.registrationSession.update({
      where: { email: normalizedEmail },
      data: { attempts: nextAttempts },
    });
    const remaining = OTP_MAX_ATTEMPTS - nextAttempts;
    return {
      success: false,
      message:
        remaining > 0
          ? `OTP_INVALID: Invalid code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "OTP_RATE_LIMITED",
    };
  }

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        name: reg.name,
        email: reg.email,
        username: reg.username || `user_${Date.now()}`,
        password: reg.passwordHash,
        target_role: reg.targetRole ?? "Full Stack Developer",
        verified: true,
        role: "user",
        planId: "free",
        xp: BigInt(0),
        streak: 1,
      },
    });
    await tx.userPerformance.create({
      data: { userId: created.id },
    });
    await tx.registrationSession.delete({ where: { email: normalizedEmail } });
    return created;
  });

  return { success: true, user };
}
