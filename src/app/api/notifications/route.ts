import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/notifications (latest 100) · POST create · DELETE clear-all. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  try {
    const rows = await prisma.notification.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return ok(rows);
  } catch (e) {
    return prismaError(e);
  }
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = await req.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.slice(0, 200) : "Notification";
  const message = typeof body?.message === "string" ? body.message.slice(0, 2000) : "";
  if (!message) return fail("Message is required", 400);
  try {
    const row = await prisma.notification.create({
      data: { userId: session.id, type: "user", title, message },
    });
    return ok(row, 201);
  } catch (e) {
    return prismaError(e);
  }
}

export async function DELETE(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  try {
    await prisma.notification.deleteMany({ where: { userId: session.id } });
    return ok({ message: "Notifications cleared" });
  } catch (e) {
    return prismaError(e);
  }
}
