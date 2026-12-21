import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const sessions = await prisma.voiceSession.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return ok({
      sessions: sessions.map((s) => ({
        id: s.id,
        type: s.type,
        title: s.title,
        durationSeconds: s.durationSeconds,
        status: s.status,
        analysis: s.analysis,
        createdAt: s.createdAt.toISOString(),
      })),
    });
  } catch (e) {
    return prismaError(e);
  }
}
