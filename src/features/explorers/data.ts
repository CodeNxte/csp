import { prisma } from "@/lib/db";

export async function getRolesExplorerData(category?: string, search?: string) {
  const all = await prisma.roleCatalog.findMany({
    where: { status: "active" },
    orderBy: { title: "asc" },
  });

  const categories = Array.from(new Set(all.map((r) => r.category).filter(Boolean))).sort();
  let roles = all;
  if (category && category !== "all") {
    const c = category.toLowerCase();
    roles = roles.filter((r) => r.category.toLowerCase() === c);
  }
  if (search?.trim()) {
    const q = search.trim().toLowerCase();
    roles = roles.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        (r.description || "").toLowerCase().includes(q),
    );
  }

  return {
    roles: roles.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      description: r.description ?? "",
      experienceLevel: r.experienceLevel ?? "Entry to Mid-Level",
      essentialSkills: Array.isArray(r.essentialSkills) ? r.essentialSkills : [],
      advancedSkills: Array.isArray(r.advancedSkills) ? r.advancedSkills : [],
      recommendedSkills: Array.isArray(r.recommendedSkills) ? r.recommendedSkills : [],
      tools: Array.isArray(r.tools) ? r.tools : [],
      frameworks: Array.isArray(r.frameworks) ? r.frameworks : [],
      languages: Array.isArray(r.languages) ? r.languages : [],
      softSkills: Array.isArray(r.softSkills) ? r.softSkills : [],
    })),
    categories,
    total: roles.length,
  };
}

export async function getSkillsExplorerData(category?: string, search?: string) {
  const all = await prisma.skillCatalog.findMany({
    where: { status: "active" },
    orderBy: { name: "asc" },
  });

  const categories = Array.from(new Set(all.map((s) => s.category).filter(Boolean))).sort();
  let skills = all;
  if (category && category !== "all") {
    const c = category.toLowerCase();
    skills = skills.filter((s) => s.category.toLowerCase() === c);
  }
  if (search?.trim()) {
    const q = search.trim().toLowerCase();
    skills = skills.filter(
      (s) => s.name.toLowerCase().includes(q) || (s.description || "").toLowerCase().includes(q),
    );
  }

  return {
    skills: skills.map((s) => ({
      id: s.id,
      name: s.name,
      category: s.category,
      description: s.description ?? "",
      relatedRoles: s.relatedRoles ?? [],
      dependsOn: s.dependsOn ?? [],
      questionTarget: s.questionTarget,
    })),
    categories,
    total: skills.length,
  };
}
