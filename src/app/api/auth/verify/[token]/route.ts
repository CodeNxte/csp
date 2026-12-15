import { fail } from "@/lib/api-response";

/**
 * GET /api/auth/verify/:token - legacy stub. Email verification now
 * happens through the OTP flow (/api/auth/otp/verify), so this
 * token-based endpoint is obsolete. Return 404 rather than a
 * misleading 200 "Verification processed" for any token.
 */
export async function GET() {
  return fail("Email verification link is no longer supported. Use the OTP flow.", 404);
}
