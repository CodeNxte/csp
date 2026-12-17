import { prisma } from "@/lib/db";

export interface RoleScope {
  roleTitle: string;
  mustHave: string[];
  goodToHave: string[];
  coreTopics: string[];
  aptitudeTopics: string[];
}

export interface RoleCatalogLike {
  title: string;
  essentialSkills?: unknown;
  recommendedSkills?: unknown;
  advancedSkills?: unknown;
  coreTopics?: unknown;
  aptitudeTopics?: unknown;
}

function fromRoleObject(role: RoleCatalogLike | null, fallbackTitle: string): RoleScope {
  const essential = Array.isArray(role?.essentialSkills) ? (role.essentialSkills as string[]) : [];
  const recommended = Array.isArray(role?.recommendedSkills) ? (role.recommendedSkills as string[]) : [];
  const advanced = Array.isArray(role?.advancedSkills) ? (role.advancedSkills as string[]) : [];
  const coreTopics = Array.isArray(role?.coreTopics) ? (role.coreTopics as string[]) : [];
  const aptitudeTopics = Array.isArray(role?.aptitudeTopics) ? (role.aptitudeTopics as string[]) : [];

  return {
    roleTitle: role?.title ?? fallbackTitle,
    mustHave: essential.length ? essential : ["Data Structures", "Problem Solving", "APIs & Databases"],
    goodToHave: recommended.length ? recommended : advanced.slice(0, 6),
    coreTopics: coreTopics.length ? coreTopics : ["System Design", "Testing", "Debugging"],
    aptitudeTopics,
  };
}

export function extractRoleEvaluatedScope(role: RoleCatalogLike): RoleScope;
export function extractRoleEvaluatedScope(roleTitle: string): Promise<RoleScope>;
export function extractRoleEvaluatedScope(roleOrTitle: string | RoleCatalogLike): RoleScope | Promise<RoleScope> {
  if (typeof roleOrTitle !== "string") {
    return fromRoleObject(roleOrTitle, roleOrTitle?.title ?? "Software Engineer");
  }
  return prisma.roleCatalog
    .findFirst({ where: { title: { equals: roleOrTitle, mode: "insensitive" } } })
    .catch(() => null)
    .then((role) => fromRoleObject(role, roleOrTitle));
}
