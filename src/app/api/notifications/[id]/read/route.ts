import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";

/** PATCH /api/notifications/:id/read - owner-scoped mark-read. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const updated = await prisma.notification.updateMany({
      where: { id, userId: session.id },
      data: { read: true },
    });
    if (updated.count === 0) return notFound();
    return ok({ message: "Marked as read" });
  } catch (e) {
    return prismaError(e);
  }
}
