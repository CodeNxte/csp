import { fail, ok, prismaError } from "@/lib/api-response";
import { formatZodError, schemas } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { isBannedEmail, normalizeEmail } from "@/server/auth/bans";
import { resendRegistrationOtp } from "@/server/auth/registration";

/** POST /api/auth/resend-verification - re-issue OTP for pending registration. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schemas.otpRequest.safeParse({ ...(typeof body === "object" && body ? body : {}), type: "email_verification" });
  if (!parsed.success) return fail("Validation failed", 400, formatZodError(parsed.error));
  const normalizedEmail = normalizeEmail(parsed.data.email);
  const rl = rateLimit.otp(req, normalizedEmail);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    if (await isBannedEmail(normalizedEmail)) {
      return fail(
        "Your account is banned. You cannot register or access this application.",
        403,
        { errorCode: "ACCOUNT_BANNED" },
      );
    }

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
        return fail("Your verification code has expired. Please register again.", 400, { errorCode: "OTP_EXPIRED" });
      }
      if (msg === "EMAIL_ALREADY_REGISTERED") {
        return ok({ message: "If the account can be verified, a code has been sent." });
      }
      throw e;
    }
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
