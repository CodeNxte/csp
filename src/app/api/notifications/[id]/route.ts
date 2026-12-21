import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";

/** DELETE /api/notifications/:id - atomic owner-scoped deletion of one notification. */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const deleted = await prisma.notification.deleteMany({
      where: { id, userId: session.id },
    });
    if (deleted.count === 0) return notFound("Notification not found");
    return ok({ message: "Notification deleted" });
  } catch (e) {
    return prismaError(e);
  }
}
