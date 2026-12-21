import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";

/** GET /api/interview/:id - full report detail (owner-scoped). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const row = await prisma.resumeInterview.findFirst({ where: { id, userId: session.id } });
    if (!row) return notFound("Interview session not found");
    return ok({ report: row });
  } catch (e) {
    return prismaError(e);
  }
}

/** DELETE /api/interview/:id - delete own session. */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const deleted = await prisma.resumeInterview.deleteMany({ where: { id, userId: session.id } });
    if (deleted.count === 0) return notFound("Interview session not found");
    return ok({ message: "Interview deleted" });
  } catch {
    return fail("Delete failed", 400);
  }
}
