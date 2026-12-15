import "server-only";

import { getSessionUser } from "@/lib/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { computeRoleMatches } from "@/lib/role-matching";

export const runtime = "nodejs";

const MAX_DISPLAY_SKILLS = 12;

/**
 * GET /api/roles/match
 *
 * Roles ranked by genuine overlap with the user's persisted assessment
 * evidence. Only roles with at least one demonstrated skill (persisted score
 * >= pass threshold) are listed; the user's configured target role is always
 * first, even with zero overlap.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  try {
    const url = new URL(req.url);
    const targetRoleParam = (url.searchParams.get("targetRole") || "").trim().slice(0, 120) || null;
    const matches = await computeRoleMatches(session.id, targetRoleParam);
    return ok({
      targetRole: (targetRoleParam || matches.find((m) => m.isTargetRole)?.title || null),
      count: matches.length,
      roles: matches.map((m) => ({
        title: m.title,
        category: m.category,
        isTargetRole: m.isTargetRole,
        matchScore: m.matchScore,
        matchedSkills: m.matchedSkills.slice(0, MAX_DISPLAY_SKILLS).map((s) => ({
          skill: s.skill,
          evidenceScore: s.evidenceScore,
          questions: s.questions,
        })),
        matchedSkillCount: m.matchedSkills.length,
        essentialCount: m.essentialCount,
        matchedEssentialCount: m.matchedEssentialCount,
        evidenceSource: m.evidenceSource,
      })),
    });
  } catch (e) {
    return prismaError(e);
  }
}
