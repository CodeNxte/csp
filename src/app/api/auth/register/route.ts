import { fail, ok, prismaError } from "@/lib/api-response";
import { formatZodError, schemas } from "@/lib/validation";
import { createRegistrationSession } from "@/server/auth/registration";
import { rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/auth/register - secure OTP-based registration.
 *
 * Flow:
 *   1. Validate input + normalize email.
 *   2. Rate-limit by IP + email.
 *   3. Check for active ban → ACCOUNT_BANNED + notification email (best-effort).
 *   4. Check for existing permanent User → EMAIL_ALREADY_REGISTERED.
 *   5. Hash password, generate a cryptographically secure 6-digit OTP,
 *      store it (hashed) + registration data in `registration_sessions`.
 *      NO `users` row is created here.
 *   6. Send OTP email (best-effort via existing email service).
 *   7. Return { verificationRequired: true } - no session tokens issued.
 *
 * The permanent User record is created only after OTP verification succeeds
 * in POST /api/auth/otp/verify.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schemas.register.safeParse(body);
  if (!parsed.success) return fail("Validation failed", 400, formatZodError(parsed.error));
  const { name, email, password, username, target_role } = parsed.data;

  const normalizedEmail = email.toLowerCase().trim();
  const rl = rateLimit.auth(req, normalizedEmail);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const result = await createRegistrationSession({ name, email: normalizedEmail, password, username, target_role });
    return ok({
      verificationRequired: true,
      email: normalizedEmail,
      emailDelivered: result.emailDelivered,
      emailDeliveryFailed: result.emailDeliveryFailed,
    });
  } catch (e) {
    const msg = (e as Error)?.message ?? "";
    if (msg === "ACCOUNT_BANNED") {
      return fail("Your account is banned. You cannot register or access this application.", 403, { errorCode: "ACCOUNT_BANNED" });
    }
    if (msg === "EMAIL_ALREADY_REGISTERED") {
      return fail("An account with this email already exists. Please sign in instead.", 409, { errorCode: "EMAIL_ALREADY_REGISTERED" });
    }
    return prismaError(e);
  }
}
