import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { ok, prismaError } from "@/lib/api-response";
import { clearSessionCookies } from "@/lib/session";

/**
 * POST /api/auth/logout - revoke all refresh tokens, clear cookies.
 *
 * Logout is idempotent: an unauthenticated caller still gets its cookies
 * cleared, and a database failure must never leave the browser holding a
 * stale session, so the error response is also cookie-clearing.
 */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser(req);
    if (user) {
      await prisma.refreshToken.deleteMany({ where: { userId: user.id } });
    }
    const res = ok({ message: "Logged out successfully" });
    return clearSessionCookies(res, req);
  } catch (e) {
    return clearSessionCookies(prismaError(e), req);
  }
}
