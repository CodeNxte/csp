import { prisma } from "@/server/db";
import { fail, ok, prismaError, serverError } from "@/lib/api-response";
import { formatZodError, schemas } from "@/lib/validation";
import { OTP_MAX_ATTEMPTS, otpHashMatches } from "@/server/auth/otp";
import { createSession } from "@/server/auth/auth";
import { setSessionCookies, stripPassword } from "@/server/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { isBannedEmail, normalizeEmail } from "@/server/auth/bans";
import { verifyRegistrationOtp } from "@/server/auth/registration";

/**
 * POST /api/auth/otp/verify - handles two OTP types:
 *
 *   email_verification (registration):
 *     - Checks ban status.
 *     - Looks up the temporary RegistrationSession (not a User row).
 *     - Validates the OTP hash + expiry + attempt limit.
 *     - On success: creates the permanent User in a transaction, issues
 *       the session (access + refresh JWT), sets httpOnly cookies.
 *     - No session is ever issued before the User is created.
 *
 *   password_reset:
 *     - Existing behavior: validates OTP against OtpVerification row,
 *       returns 200 so the caller can proceed to the reset form.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schemas.otpVerify.safeParse(body);
  if (!parsed.success) return fail("Validation failed", 400, formatZodError(parsed.error));
  const { email, otp, type } = parsed.data;
  const normalizedEmail = normalizeEmail(email);

  const rl = rateLimit.otp(req, normalizedEmail);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    if (type === "email_verification") {
      // Ban check - blocks banned emails even during OTP verification.
      if (await isBannedEmail(normalizedEmail)) {
        return fail(
          "Your account is banned. You cannot register or access this application.",
          403,
          { errorCode: "ACCOUNT_BANNED" },
        );
      }

      // Delegate to the registration service which handles the full
      // session lookup, OTP hash verification, expiry, attempt limits,
      // and permanent User creation in a transaction.
      const result = await verifyRegistrationOtp(normalizedEmail, otp);

      if (!result.success) {
        const msg = result.message ?? "";
        if (msg.startsWith("OTP_INVALID")) {
          if (msg.includes("attempts remaining")) {
            return fail(msg, 400, { errorCode: "OTP_INVALID" });
          }
          return fail("Invalid verification code. Please try again.", 400, { errorCode: "OTP_INVALID" });
        }
        if (msg === "OTP_EXPIRED") {
          return fail("Your verification code has expired. Please request a new one.", 400, { errorCode: "OTP_EXPIRED" });
        }
        if (msg === "OTP_RATE_LIMITED") {
          return fail("Too many invalid attempts. Please request a new code.", 429, { errorCode: "OTP_RATE_LIMITED" });
        }
        return fail("Account creation failed. Please try again.", 400, { errorCode: "REGISTRATION_FAILED" });
      }

      // Permanent User created successfully - issue the session now.
      const user = result.user as { id: number; email: string; role: string; planId: string; name: string; username: string; verified: boolean; suspended: boolean; banned: boolean; password?: unknown };
      if (!user) {
        return serverError("Account creation failed. Please try again.");
      }

      const { accessToken, refreshToken } = await createSession({
        id: user.id,
        email: user.email,
        role: user.role,
        planId: user.planId,
      });

      const safeUser = stripPassword(user);
      const res = ok({
        message: "Verification successful",
        user: safeUser,
      });
      return setSessionCookies(res, accessToken, refreshToken, req);
    }

    // -- password_reset flow (unchanged behavior) --

    const record = await prisma.otpVerification.findFirst({
      where: { email: normalizedEmail, type, verified: false },
      orderBy: { createdAt: "desc" },
    });
    if (!record) return fail("Invalid or expired verification code. Please request a new one.", 400);
    if (record.expiresAt < new Date()) return fail("This verification code has expired. Please request a new one.", 400);

    // Atomically claim one attempt slot (prevents concurrent guesses from
    // racing past the OTP_MAX_ATTEMPTS limit via read-then-write).
    const claimed = await prisma.otpVerification.updateMany({
      where: { id: record.id, attempts: { lt: OTP_MAX_ATTEMPTS } },
      data: { attempts: { increment: 1 } },
    });
    if (claimed.count === 0) return fail("Too many invalid attempts. Please request a new code.", 429);

    const matches = otpHashMatches(record.otpHash, otp);
    if (!matches) {
      const attempts = record.attempts + 1;
      const remaining = OTP_MAX_ATTEMPTS - attempts;
      return fail(
        remaining > 0
          ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Invalid verification code. Please request a new one.",
        400,
      );
    }

    await prisma.otpVerification.update({ where: { id: record.id }, data: { verified: true } });

    return ok({ message: "OTP verified successfully. You can now reset your password." });
  } catch (e) {
    return prismaError(e);
  }
}
