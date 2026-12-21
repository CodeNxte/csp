import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/billing/invoices - newest first. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const invoices = await prisma.invoice.findMany({ where: { userId: session.id }, orderBy: { created_at: "desc" } });
    return ok({ invoices });
  } catch (e) {
    return prismaError(e);
  }
}
