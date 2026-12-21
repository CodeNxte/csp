import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { ok, prismaError, unauthorized } from "@/lib/api-response";

/** POST /api/notifications/read-all - mark all as read. */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  try {
    await prisma.notification.updateMany({ where: { userId: session.id, read: false }, data: { read: true } });
    return ok({ message: "All notifications marked as read" });
  } catch (e) {
    return prismaError(e);
  }
}
