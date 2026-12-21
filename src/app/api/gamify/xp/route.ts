import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { awardFlatXp } from "@/lib/awards";
import { rateLimit } from "@/lib/rate-limit";
import { prisma } from "@/server/db";

/** GET /api/gamify/xp - user's XP ledger history and total balance. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const url = new URL(req.url);
    const limit = Math.min(Math.max(1, parseInt(url.searchParams.get("limit") ?? "50", 10) || 50), 200);
    const [events, user] = await Promise.all([
      prisma.xpEvent.findMany({
        where: { userId: session.id },
        orderBy: { created_at: "desc" },
        take: limit,
      }),
      prisma.user.findUnique({
        where: { id: session.id },
        select: { xp: true, streak: true },
      }),
    ]);

    const totalXp = Number(user?.xp ?? 0);
    const transactions = events.map((e) => ({
      id: e.id,
      type: e.type,
      amount: e.amount,
      idempotencyKey: e.idempotencyKey,
      createdAt: e.created_at.toISOString(),
    }));

    return ok({
      totalXp,
      streak: user?.streak ?? 0,
      count: transactions.length,
      transactions,
    });
  } catch (e) {
    return prismaError(e);
  }
}

/** POST /api/gamify/xp - award XP. Server-side amounts only; client sends type + idempotency key. */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const type = String(body.type ?? "");
  const idempotencyKey =
    typeof body.idempotencyKey === "string" && body.idempotencyKey ? body.idempotencyKey : null;

  // Only flat-amount event types are allowed here. Formula-based activity types
  // (tests, voice, challenges) award through their own completion endpoints.
  try {
    const result = await awardFlatXp(session.id, type, idempotencyKey);
    if ("error" in result) return fail("Invalid event type", 400);
    return ok({
      xp: result.progress.xp,
      level: result.progress.level,
      earned: result.awarded,
      event: type,
      duplicate: result.duplicate,
      progress: result.progress,
    });
  } catch (e) {
    return prismaError(e);
  }
}
