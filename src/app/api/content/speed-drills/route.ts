import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";

/**
 * GET /api/content/speed-drills - active drill phrases (ordered).
 *
 * Authenticated: the only consumer is `contentService.getSpeedDrills()`
 * (`features/workspace/VoicePractice/index.tsx:29`), which renders on /voice -
 * a prefix `src/proxy.ts` already gates.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const drills = prisma as unknown as {
      speedDrill: { findMany: (args: unknown) => Promise<unknown[]> };
    };
    const rows = await drills.speedDrill.findMany({
      where: { status: "active" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      take: 1000,
    });
    return ok(rows);
  } catch {
    return ok([]);
  }
}
