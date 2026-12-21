import crypto from "crypto";
import { prisma } from "@/server/db";
import { env } from "@/lib/env";
import { fail, ok, prismaError } from "@/lib/api-response";
import { formatZodError, schemas } from "@/lib/validation";
import { buildPasswordResetEmail, sendEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

/** POST /api/auth/forgot-password - generic success; 1h token; 503 on SMTP fail. */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schemas.forgotPassword.safeParse(body);
  if (!parsed.success) return fail("Validation failed", 400, formatZodError(parsed.error));
  const rl = rateLimit.auth(req, parsed.data.email.toLowerCase());
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const generic = { message: "If the account exists, a reset link has been sent." };
  try {
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      select: { id: true, name: true, email: true },
    });
    if (!user) return ok(generic);

    const token = crypto.randomBytes(32).toString("hex");
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");
    await prisma.$transaction([
      prisma.passwordReset.deleteMany({ where: { userId: user.id, used: false } }),
      prisma.passwordReset.create({
        data: { userId: user.id, tokenHash, expiresAt: new Date(Date.now() + 3600 * 1000), used: false },
      }),
    ]);

    const resetUrl = `${env.clientUrl}/reset-password/${token}`;
    const template = buildPasswordResetEmail({ name: user.name, resetUrl });
    const sent = await sendEmail({
      to: user.email,
      subject: template.subject,
      text: template.text,
      html: template.html,
      templateKey: "password_reset",
      variables: { name: user.name, resetUrl },
    });
    if (!sent) return fail("Email service unavailable. Try again later.", 503);
    return ok({ ...generic, ...(env.isProduction ? {} : { devInfo: "reset link sent" }) });
  } catch (e) {
    return prismaError(e);
  }
}
