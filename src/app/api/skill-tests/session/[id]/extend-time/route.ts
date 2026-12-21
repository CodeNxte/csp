import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { FINAL_ASSESSMENT_EXTENSION_SEC, SKILL_TEST_EXTENSION_SEC, SKILL_TEST_PACE_SEC } from "@/lib/testConfig";

export const runtime = "nodejs";

/** POST /api/skill-tests/session/:id/extend-time (owner-scoped)
 *
 * Extends an in-progress assessment exactly once, atomically. The update is
 * a conditional `updateMany` so concurrent double-clicks or duplicate
 * requests cannot grant two extensions: only the first row matching
 * `extensionUsed: false` and `userId: session.id` is updated.
 *
 * +15 minutes for individual tests, +25 minutes for the final assessment.
 */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Test session not found");

  try {
    const row = await prisma.skillTestSession.findFirst({
      where: { id, userId: session.id },
      select: { id: true, userId: true, status: true, totalQuestions: true, deadline: true, extensionUsed: true, skill: true },
    });
    if (!row) return notFound("Test session not found");
    if (row.status !== "in_progress") {
      return fail("Only an in-progress session can be extended.", 409);
    }
    if (row.extensionUsed) {
      return fail("This session has already been extended once.", 409);
    }

    const isFinal = row.skill === "final-assessment";
    const perQuestionSec = SKILL_TEST_PACE_SEC; // 30s
    const addedSeconds = isFinal
      ? FINAL_ASSESSMENT_EXTENSION_SEC
      : Math.max((row.totalQuestions || 0) * perQuestionSec, SKILL_TEST_EXTENSION_SEC);

    // Atomic claim: zero rows updated == another request already extended it.
    const now = Date.now();
    const baseDeadline = row.deadline ? new Date(row.deadline).getTime() : now;
    const newDeadline = new Date(Math.max(baseDeadline, now) + addedSeconds * 1000);

    const claimed = await prisma.skillTestSession.updateMany({
      where: { id, userId: session.id, status: "in_progress", extensionUsed: false },
      data: { extensionUsed: true, extensionSeconds: addedSeconds, deadline: newDeadline },
    });

    if (claimed.count === 0) {
      return fail("This session has already been extended once.", 409);
    }

    const extended = await prisma.skillTestSession.findFirst({
      where: { id, userId: session.id },
      select: { deadline: true, extensionUsed: true, extensionSeconds: true },
    });

    return ok({
      sessionId: id,
      extensionUsed: extended?.extensionUsed ?? true,
      extensionSeconds: extended?.extensionSeconds ?? addedSeconds,
      deadline: extended?.deadline ?? newDeadline,
      timeLimitSec: (row.totalQuestions || 0) * SKILL_TEST_PACE_SEC + addedSeconds,
      message: `Extended by ${addedSeconds} seconds.`,
    });
  } catch (e) {
    return prismaError(e);
  }
}
