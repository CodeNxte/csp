import crypto from "crypto";
import { prisma } from "@/server/db";
import { hashPassword } from "@/server/auth/auth";
import { fail, ok, prismaError } from "@/lib/api-response";
import { formatZodError, schemas } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";

/** POST /api/auth/reset-password/:token - single-use, 1h expiry, bcrypt(12). */
export async function POST(req: Request, ctx: { params: Promise<{ token: string }> }) {
  const rl = rateLimit.auth(req);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = await req.json().catch(() => null);
  const parsed = schemas.resetPassword.safeParse(body);
  if (!parsed.success) return fail("Validation failed", 400, formatZodError(parsed.error));

  try {
    const tokenHash = crypto.createHash("sha256").update((await ctx.params).token).digest("hex");
    const row = await prisma.passwordReset.findFirst({ where: { tokenHash, used: false } });
    if (!row || row.expiresAt < new Date()) return fail("Invalid or expired reset link.", 400);

    const hashedPassword = await hashPassword(parsed.data.newPassword);
    await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: row.userId }, data: { password: hashedPassword } });
      await tx.passwordReset.update({ where: { id: row.id }, data: { used: true } });
      await tx.refreshToken.deleteMany({ where: { userId: row.userId } });
    });
    return ok({ message: "Password updated. You can sign in now." });
  } catch (e) {
    return prismaError(e);
  }
}
