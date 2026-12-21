import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";

/**
 * GET /api/content/speaking-scenarios - active Speaking Mock scenarios (ordered).
 *
 * Authenticated: the only consumer is `contentService.getSpeakingScenarios()`
 * (`features/workspace/VoicePractice/components/speaking/SpeakingMockSection.tsx:119`),
 * which renders on /voice - a prefix `src/proxy.ts` already gates.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const scenarios = prisma as unknown as {
      speakingScenario: { findMany: (args: unknown) => Promise<unknown[]> };
    };
    const rows = await scenarios.speakingScenario.findMany({
      where: { status: "active" },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      take: 1000,
    });
    return ok(rows);
  } catch {
    // Table not migrated yet: caller falls back to the static library.
    return ok([]);
  }
}
