import "server-only";

import { prisma } from "@/server/db";
import { getOrLoad, CACHE_TTL } from "@/lib/cache";
import type { RoleCatalog } from "@prisma/client";

/**
 * CareerSphereAI - Role catalog read surface (server-only).
 *
 * The role catalog is admin-curated, read-heavy content: every roles/listing,
 * explorer page and skill-test submission resolves it. Row payloads are large
 * (many Json columns), so read paths hit a process-local cache keyed on
 * `rs:roles:*` and are invalidated by admin content writes + TTL. Repeat reads
 * resolve in <2ms with zero database round-trips.
 *
 * Two shapes, both cached:
 *  - Mapped wire views (`getRoleCatalogViews`) - exactly what GET /api/roles
 *    and /api/roles/:name return (payload stripped once, on load).
 *  - Full Prisma rows (`getRoleRowByTitle`) - for evaluation engines that rely
 *    on the raw RoleCatalog type (mastery, gap analysis, roadmap builds).
 */

type MappedRoleView = ReturnType<typeof mapRole>;

function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

function mapRole(r: RoleCatalog) {
  const sr = (r.skillRequirements && typeof r.skillRequirements === "object") ? (r.skillRequirements as Record<string, unknown>) : {};
  const mustHave = strList(sr.mustHave || r.essentialSkills);
  const goodToHave = strList(sr.goodToHave || r.recommendedSkills);
  const bonusAdvanced = strList(sr.bonusAdvanced || r.advancedSkills);
  const coreTopics = strList(r.coreTopics);
  const tools = strList(r.tools);
  const softSkills = strList(r.softSkills || r.normalSkills);
  const certifications = strList(r.certifications);

  return {
    title: r.title,
    category: r.category,
    description: r.description,
    status: r.status,
    skillRequirements: {
      mustHave,
      goodToHave,
      coreTopics,
      bonusAdvanced,
    },
    coreTopics,
    Tools: tools,
    softSkills,
    certifications,
    // Legacy mapped fields for backward compatibility
    role: r.title,
    experience_level: r.experienceLevel,
    normal_skills: softSkills,
    essential_skills: mustHave,
    advanced_skills: bonusAdvanced,
    recommended_stack: goodToHave,
    tools,
    core_topics: coreTopics,
    languages: strList(r.languages),
    frameworks_and_libraries: strList(r.frameworks),
  };
}

/**
 * All active roles as mapped wire views, ordered by title. Cache hit returns
 * the shared (immutable-by-convention) array - handlers must not mutate it.
 */
export async function getRoleCatalogViews(): Promise<MappedRoleView[]> {
  return getOrLoad("rs:roles:all", CACHE_TTL.roles, async () => {
    const rows = await prisma.roleCatalog.findMany({
      where: { status: "active" },
      orderBy: { title: "asc" },
    });
    return rows.map(mapRole);
  });
}

/** Full active RoleCatalog row by title (case-insensitive), cached by title. */
export async function getRoleRowByTitle(title: string): Promise<RoleCatalog | null> {
  const needle = title.trim();
  const key = `rs:roles:row:${needle.toLowerCase()}`;
  return getOrLoad(key, CACHE_TTL.roles, () =>
    prisma.roleCatalog.findFirst({
      where: { title: { equals: needle, mode: "insensitive" }, status: "active" },
    }),
  );
}
