import { prisma } from "@/server/db";
import { otpHashMatches } from "@/server/auth/otp";
import { hashPassword, verifyPassword } from "@/server/auth/auth";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { formatZodError, schemas } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";

/** POST /api/auth/password/change - OTP-based password change for authenticated users. */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.auth(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = await req.json().catch(() => null);
  const { currentPassword, newPassword, otp } = body as {
    currentPassword?: string;
    newPassword?: string;
    otp?: string;
  };

  // Validate input based on flow
  if (!newPassword) return fail("New password is required", 400);
  const parsed = schemas.resetPassword.safeParse({ newPassword });
  if (!parsed.success) return fail("Validation failed", 400, formatZodError(parsed.error));

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { id: true, password: true, email: true, suspended: true },
    });
    if (!user) return unauthorized();
    if (user.suspended) return fail("Account suspended. Contact support.", 403);

    // If OTP is provided, verify it for password reset flow
    if (otp) {
      if (!currentPassword) return fail("Current password verification required with OTP", 400);
      
      const normalizedEmail = user.email.toLowerCase();
      const record = await prisma.otpVerification.findFirst({
        where: { email: normalizedEmail, type: "password_reset", verified: false },
        orderBy: { createdAt: "desc" },
      });
      if (!record) return fail("Invalid or expired verification code. Please request a new one.", 400);
      if (record.expiresAt < new Date()) return fail("This verification code has expired. Please request a new one.", 400);
      if (record.attempts >= 5) return fail("Too many invalid attempts. Please request a new code.", 429);

      const matches = otpHashMatches(record.otpHash, otp);
      if (!matches) {
        const attempts = record.attempts + 1;
        await prisma.otpVerification.update({ where: { id: record.id }, data: { attempts } });
        const remaining = 5 - attempts;
        return fail(
          remaining > 0
            ? `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
            : "Invalid verification code. Please request a new one.",
          400,
        );
      }

      await prisma.otpVerification.update({ where: { id: record.id }, data: { verified: true } });
    } else {
      // If no OTP, require current password verification (traditional password change)
      if (!currentPassword) return fail("Current password is required for password change", 400);
      const valid = await verifyPassword(currentPassword, user.password);
      if (!valid) return fail("Current password is incorrect", 401);
    }

    // Verify new password is different from current
    const isSamePassword = await verifyPassword(newPassword, user.password);
    if (isSamePassword) return fail("New password must be different from current password", 400);

    // Update password + revoke all existing sessions (refresh tokens)
    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { password: await hashPassword(newPassword) } }),
      prisma.refreshToken.deleteMany({ where: { userId: user.id } }),
    ]);
    
    return ok({ message: "Password updated successfully" });
  } catch (e) {
    return prismaError(e);
  }
}