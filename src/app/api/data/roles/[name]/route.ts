import { prisma } from "@/server/db";
import { fail, ok, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { extractRoleEvaluatedScope } from "@/lib/target-role-curriculum";

/**
 * GET /api/data/roles/:name - single role by title ({} when missing, like legacy).
 *
 * Authenticated, matching GET /api/roles: the same admin-curated role catalog.
 * Its only reader is `dataService.getRoleByName()`, which has no importer outside
 * `services/roles.service.ts` - nothing renders it on a public page.
 */
export async function GET(req: Request, ctx: { params: Promise<{ name: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const name = decodeURIComponent((await ctx.params).name);
  try {
    const rows = await prisma.roleCatalog.findMany({ where: { status: "active" }, orderBy: { title: "asc" } });
    const list = rows.map((r) => {
      const scope = extractRoleEvaluatedScope(r);
      const sr = (r.skillRequirements && typeof r.skillRequirements === "object") ? (r.skillRequirements as Record<string, unknown>) : {};
      const bonusAdvanced = (Array.isArray(sr.bonusAdvanced) ? sr.bonusAdvanced : r.advancedSkills || []) as string[];
      const softSkills = (Array.isArray(r.softSkills) ? r.softSkills : r.normalSkills || []) as string[];
      const tools = (Array.isArray(r.tools) ? r.tools : []) as string[];
      const certifications = (Array.isArray(r.certifications) ? r.certifications : []) as string[];

      return {
        title: r.title,
        category: r.category,
        description: r.description,
        status: r.status,
        skillRequirements: {
          mustHave: scope.mustHave,
          goodToHave: scope.goodToHave,
          coreTopics: scope.coreTopics,
          bonusAdvanced,
        },
          coreTopics: scope.coreTopics,
          Tools: tools,
        softSkills,
        certifications,
        role: r.title,
        experience_level: r.experienceLevel,
        normal_skills: scope.goodToHave,
        essential_skills: scope.mustHave,
        advanced_skills: scope.coreTopics,
        recommended_stack: scope.goodToHave,
        tools,
        core_topics: scope.coreTopics,
        languages: r.languages || [],
        frameworks_and_libraries: r.frameworks || [],
        aptitude_topics: r.aptitudeTopics || [],
      };
    });
    return ok(list.find((r) => r.role === name) || {});
  } catch {
    return ok({});
  }
}
