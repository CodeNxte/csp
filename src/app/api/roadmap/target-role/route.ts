import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => null)) as { targetRole?: string } | null;
  const targetRole = String(body?.targetRole || "").trim();
  if (!targetRole) return fail("targetRole is required", 400);

  try {
    await prisma.user.update({
      where: { id: session.id },
      data: { target_role: targetRole },
    });
    return ok({ targetRole, updated: true });
  } catch (e) {
    return prismaError(e);
  }
}
