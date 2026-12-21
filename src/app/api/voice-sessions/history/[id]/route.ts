import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { ensureVoiceBackfill, sessionDetail } from "@/app/api/voice-sessions/history/route";

/** GET /api/voice-sessions/history/:id - session detail (owner-scoped). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    await ensureVoiceBackfill(session.id).catch(() => 0);
    const row = await prisma.voiceSession.findFirst({ where: { id, userId: session.id } });
    if (!row) return notFound("Voice session not found");
    return ok({
      session: sessionDetail(row as unknown as Parameters<typeof sessionDetail>[0]),
    });
  } catch (e) {
    return prismaError(e);
  }
}

/** DELETE /api/voice-sessions/history/:id - delete own session (owner-scoped). */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const deleted = await prisma.voiceSession.deleteMany({ where: { id, userId: session.id } });
    if (deleted.count === 0) return notFound("Voice session not found");
    return ok({ message: "Voice session deleted" });
  } catch {
    return fail("Delete failed", 400);
  }
}
