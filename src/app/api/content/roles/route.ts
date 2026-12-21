import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { fail, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { extractRoleEvaluatedScope } from "@/lib/target-role-curriculum";

/**
 * GET /api/content/roles - role catalog (cached 300s).
 *
 * Authenticated: admin-curated content with no public reader. Its only reader is
 * `contentService.getRoles()`, which has no importer outside
 * `services/content.service.ts` - nothing renders it on a public page.
 */

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const rows = await prisma.roleCatalog.findMany({ orderBy: { id: "asc" }, take: 200 });
    return NextResponse.json(
      {
        success: true,
        data: rows.map((r) => {
          const scope = extractRoleEvaluatedScope(r);
          return {
            role: r.title,
            category: r.category,
            description: r.description,
            experience_level: r.experienceLevel,
            mustHave: scope.mustHave,
            goodToHave: scope.goodToHave,
            coreTopics: scope.coreTopics,
            normal_skills: scope.goodToHave,
            essential_skills: scope.mustHave,
            advanced_skills: scope.coreTopics,
            recommended_stack: scope.goodToHave,
            tools: r.tools || [],
            core_topics: scope.coreTopics,
            languages: r.languages || [],
            frameworks_and_libraries: r.frameworks || [],
            certifications: r.certifications || [],
          };
        }),
      },
      { headers: { "Cache-Control": "public, max-age=300" } },
    );
  } catch {
    return NextResponse.json({ success: true, data: [] });
  }
}
