import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { toMockReport } from "@/app/api/mock-interview/route";

/** GET /api/mock-interview/:id - report detail (owner-scoped). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const row = await prisma.mockInterview.findFirst({ where: { id, userId: session.id } });
    if (!row) return notFound("Mock interview not found");
    return ok({ report: toMockReport(row) });
  } catch (e) {
    return prismaError(e);
  }
}

/** DELETE /api/mock-interview/:id - delete own session. */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const deleted = await prisma.mockInterview.deleteMany({ where: { id, userId: session.id } });
    if (deleted.count === 0) return notFound("Mock interview not found");
    return ok({ message: "Mock interview deleted" });
  } catch {
    return fail("Delete failed", 400);
  }
}
