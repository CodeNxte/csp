import "server-only";

import { prisma } from "@/lib/db";
import type { RoleCatalog } from "@prisma/client";

const SKILL_ARRAY_FIELDS = ["normalSkills", "essentialSkills", "advancedSkills", "recommendedSkills"] as const;

function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
}

export interface DerivedSkill {
  name: string;
  category: string;
  description: string;
  levels: Record<string, string[]>;
  relatedRoles: string[];
  prerequisites: string[];
  resources: unknown;
}

export async function getDerivedSkills(): Promise<DerivedSkill[]> {
  const roles = await prisma.roleCatalog.findMany({
    where: { status: "active" },
    orderBy: { title: "asc" },
  });

  const skillMap = new Map<string, DerivedSkill>();

  for (const role of roles) {
    const allSkills: Array<{ name: string; source: string }> = [];
    for (const field of SKILL_ARRAY_FIELDS) {
      for (const s of strList(role[field])) {
        allSkills.push({ name: s, source: field });
      }
    }

    for (const { name, source } of allSkills) {
      const key = name.toLowerCase();
      if (!skillMap.has(key)) {
        const levels: Record<string, string[]> = {};
        levels[source] = [name];
        skillMap.set(key, {
          name,
          category: role.category || "General",
          description: `Skill referenced by role ${role.title}.`,
          levels,
          relatedRoles: [role.title],
          prerequisites: [],
          resources: null,
        });
      } else {
        const existing = skillMap.get(key)!;
        if (!existing.relatedRoles.includes(role.title)) existing.relatedRoles.push(role.title);
        if (!existing.levels[source]) existing.levels[source] = [];
        if (!existing.levels[source].includes(name)) existing.levels[source].push(name);
      }
    }
  }

  return Array.from(skillMap.values());
}

export async function getDerivedSkillCategories(): Promise<string[]> {
  const skills = await getDerivedSkills();
  const cats = [...new Set(skills.map((s) => s.category))];
  return cats.sort();
}

export function getRolesExplorerSkills(): RoleCatalog[] {
  return [];
}
