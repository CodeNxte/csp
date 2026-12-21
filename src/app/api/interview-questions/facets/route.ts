import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

import { INTERVIEW_QUESTION_CATEGORIES } from "@/data/common-interview-questions";

/** GET /api/interview-questions/facets - distinct categories/difficulties/roles. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const [roles, skills, dbCategories] = await Promise.all([
      prisma.interviewQuestion.groupBy({ by: ["role"], _count: true, orderBy: { _count: { role: "desc" } }, take: 100 }).catch(() => []),
      prisma.interviewQuestion.groupBy({ by: ["skill"], _count: true, orderBy: { _count: { skill: "desc" } }, take: 100 }).catch(() => []),
      prisma.interviewQuestion.groupBy({ by: ["category"], _count: true, orderBy: { _count: { category: "desc" } }, take: 100 }).catch(() => []),
    ]);

    const allCategories = Array.from(
      new Set([...INTERVIEW_QUESTION_CATEGORIES, ...dbCategories.map((c) => c.category).filter(Boolean)])
    );

    return ok({
      roles: roles.map((r) => r.role).filter(Boolean),
      skills: skills.map((s) => s.skill).filter(Boolean),
      categories: allCategories,
      difficulties: ["Easy", "Medium", "Hard"],
      kinds: ["HR / Non-Technical", "Behavioral", "Situational"],
    });
  } catch (e) {
    return prismaError(e);
  }
}
