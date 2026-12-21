import { prisma } from "@/server/db";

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
    roles: roles.map((r) => {
      const essential = Array.isArray(r.essentialSkills) ? (r.essentialSkills as string[]) : [];
      const advanced = Array.isArray(r.advancedSkills) ? (r.advancedSkills as string[]) : [];
      const recommended = Array.isArray(r.recommendedSkills) ? (r.recommendedSkills as string[]) : [];
      const normal = Array.isArray(r.normalSkills) ? (r.normalSkills as string[]) : [];
      const tools = Array.isArray(r.tools) ? (r.tools as string[]) : [];
      const coreTopics = Array.isArray(r.coreTopics) ? (r.coreTopics as string[]) : [];
      const languages = Array.isArray(r.languages) ? (r.languages as string[]) : [];
      const frameworks = Array.isArray(r.frameworks) ? (r.frameworks as string[]) : [];
      const certifications = Array.isArray(r.certifications) ? (r.certifications as string[]) : [];
      const softSkills = Array.isArray(r.softSkills) ? (r.softSkills as string[]) : [];
      const experienceLevel = r.experienceLevel ?? "Entry to Mid-Level";
      return {
        id: r.id,
        title: r.title,
        role: r.title,
        category: r.category,
        description: r.description ?? "",
        experienceLevel,
        experience_level: experienceLevel,
        essentialSkills: essential,
        essential_skills: essential,
        advancedSkills: advanced,
        advanced_skills: advanced,
        recommendedSkills: recommended,
        recommended_stack: recommended,
        normal_skills: normal,
        tools,
        core_topics: coreTopics,
        languages,
        frameworks,
        frameworks_and_libraries: frameworks,
        certifications,
        softSkills,
      };
    }),
    categories,
    total: roles.length,
    count: roles.length,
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
