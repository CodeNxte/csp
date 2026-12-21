import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { ok, prismaError, unauthorized } from "@/lib/api-response";

/** GET /api/mentor/history - ContentHistory mentor_chat asc 50 → messages[]. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  try {
    const rows = await prisma.contentHistory.findMany({
      where: { userId: session.id, type: "mentor_chat" },
      orderBy: { created_at: "asc" },
      take: 50,
    });
    const messages = rows.flatMap((r) => {
      const input = r.input as { message?: string } | null;
      return [
        ...(input?.message ? [{ role: "user", content: input.message }] : []),
        ...(r.output ? [{ role: "assistant", content: r.output }] : []),
      ];
    });
    return ok({ messages });
  } catch (e) {
    return prismaError(e);
  }
}
