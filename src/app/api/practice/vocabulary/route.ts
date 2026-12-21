import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/practice/vocabulary - studied words for the current user. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const rows = await prisma.vocabularyProgress.findMany({
      where: { userId: session.id },
      orderBy: { studiedAt: "desc" },
      take: 500,
      select: { word: true, studiedAt: true },
    });
    return ok({ studied: rows.map((r) => r.word), count: rows.length });
  } catch (e) {
    return prismaError(e);
  }
}
