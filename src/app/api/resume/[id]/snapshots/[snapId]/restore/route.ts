import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

type Ctx = { params: Promise<{ id: string; snapId: string }> };

/** POST /api/resume/:id/snapshots/:snapId/restore - restore an owned snapshot (owner-scoped). */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return notFound();
  const { id: rawId, snapId: rawSnapId } = await ctx.params;
  const id = toIntId(rawId);
  const snapId = toIntId(rawSnapId);
  if (id === null || snapId === null) return notFound("Snapshot not found");
  try {
    const snapshot = await prisma.resumeSnapshot.findFirst({
      where: { id: snapId, resume: { id, userId: session.id } },
    });
    if (!snapshot) return notFound("Snapshot not found");
    await prisma.resume.updateMany({
      where: { id, userId: session.id },
      data: { content: snapshot.content ?? {} },
    });
    const updated = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    return ok({ resume: updated });
  } catch (e) {
    return prismaError(e);
  }
}
