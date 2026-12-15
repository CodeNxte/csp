import "server-only";

import { prisma } from "@/lib/db";
import { getDerivedSkills } from "@/lib/skills";

function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}


/** Shared explorer data access - Skills derived from RoleCatalog, Roles by RoleCatalog. */
export async function getSkillsExplorerData(category?: string, search?: string) {
  const skills = await getDerivedSkills();
  const q = (search || "").trim().toLowerCase();
  const filtered = q
    ? skills.filter(
        (r) =>
          r.name.toLowerCase().includes(q) ||
          (r.description || "").toLowerCase().includes(q) ||
          r.relatedRoles.some((x) => x.toLowerCase().includes(q)),
      )
    : skills;
  const categories = [...new Set(skills.map((r) => r.category).filter(Boolean))].sort();
  if (category) {
    return {
      categories,
      skills: filtered.filter((r) => r.category === category),
      count: filtered.filter((r) => r.category === category).length,
    };
  }
  return {
    categories,
    skills: filtered,
    count: filtered.length,
  };
}

export async function getRolesExplorerData(category?: string, search?: string) {
  const q = (search || "").trim().toLowerCase();
  const rows = await prisma.roleCatalog.findMany({
    where: { status: "active", ...(category ? { category } : {}) },
    orderBy: { title: "asc" },
    take: 500,
  });
  const filtered = q
    ? rows.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          (r.description || "").toLowerCase().includes(q) ||
          [...strList(r.essentialSkills), ...strList(r.coreTopics)].some((s) => s.toLowerCase().includes(q)),
      )
    : rows;
  const categories = [...new Set(rows.map((r) => r.category).filter(Boolean))].sort();
  return {
    categories,
    roles: filtered.map((r) => ({
      role: r.title,
      category: r.category,
      description: r.description,
      experience_level: r.experienceLevel,
      essential_skills: strList(r.essentialSkills),
      advanced_skills: strList(r.advancedSkills),
      recommended_stack: strList(r.recommendedSkills),
      normal_skills: strList(r.normalSkills),
      tools: strList(r.tools),
      core_topics: strList(r.coreTopics),
      languages: strList(r.languages),
      frameworks_and_libraries: strList(r.frameworks),
      certifications: strList(r.certifications),
    })),
    count: filtered.length,
  };
}

export async function getCandidatesExplorerData(role?: string, search?: string) {
  const q = (search || "").trim();
  const rows = await prisma.user.findMany({
    where: {
      suspended: false,
      banned: false,
      ...(role ? { target_role: { contains: role, mode: "insensitive" } } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { username: { contains: q, mode: "insensitive" } },
              { target_role: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      name: true,
      username: true,
      target_role: true,
      bio: true,
      location: true,
      profile_image: true,
      college: true,
      degree: true,
      xp: true,
      streak: true,
      verified: true,
    },
    take: 100,
    orderBy: { xp: "desc" },
  });

  return {
    candidates: rows.map((u) => ({
      ...u,
      xp: Number(u.xp),
    })),
    count: rows.length,
  };
}
