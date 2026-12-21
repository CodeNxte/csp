import { fail, ok, prismaError } from "@/lib/api-response";
import { formatZodError, schemas } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { isBannedEmail, normalizeEmail } from "@/server/auth/bans";
import { resendRegistrationOtp } from "@/server/auth/registration";

/** POST /api/auth/otp/request - issue or resend an OTP. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schemas.otpRequest.safeParse(body);
  if (!parsed.success) return fail("Validation failed", 400, formatZodError(parsed.error));
  const { email, type } = parsed.data;
  const normalizedEmail = normalizeEmail(email);
  const rl = rateLimit.otp(req, normalizedEmail);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    if (type === "email_verification") {
      // Ban check: blocked emails cannot request or resend verification.
      if (await isBannedEmail(normalizedEmail)) {
        return fail(
          "Your account is banned. You cannot register or access this application.",
          403,
          { errorCode: "ACCOUNT_BANNED" },
        );
      }

      // Try the registration-session flow first (new secure path).
      try {
        const result = await resendRegistrationOtp(normalizedEmail);
        return ok({
          message: "If the account can be verified, a code has been sent.",
          emailDelivered: result.emailDelivered,
          emailDeliveryFailed: result.emailDeliveryFailed,
        });
      } catch (e) {
        const msg = (e as Error)?.message ?? "";
        if (msg === "OTP_EXPIRED") {
          return fail("Your verification code has expired. Please request a new one.", 400, { errorCode: "OTP_EXPIRED" });
        }
        if (msg === "EMAIL_ALREADY_REGISTERED") {
          return ok({ message: "If the account can be verified, a code has been sent." });
        }
        throw e;
      }
    }

    // -- password_reset flow (unchanged) --
    if (type === "password_reset") {
      const user = await (await import("@/server/db")).prisma.user.findUnique({
        where: { email: normalizedEmail },
        select: { id: true },
      });
      if (!user) {
        return ok({ message: "If the account exists, a code has been sent." });
      }
      const { issueOtp } = await import("@/server/auth/otp");
      const result = await issueOtp(normalizedEmail, type);
      return ok({
        message: "If the account exists, a code has been sent.",
        ...(result.emailDelivered ? {} : { emailDeliveryFailed: true }),
      });
    }

    return fail("Invalid OTP type", 400);
  } catch (e) {
    if ((e as Error)?.message === "ACCOUNT_BANNED") {
      return fail(
        "Your account is banned. You cannot register or access this application.",
        403,
        { errorCode: "ACCOUNT_BANNED" },
      );
    }
    return prismaError(e);
  }
}
