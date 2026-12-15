// src/lib/skill-engine/crossRoleMatcher.ts

export interface RoleSkillSchema {
  id: string;
  roleName: string;
  mustHave: string[];
  goodToHave: string[];
  coreTopics: string[];
}

export interface DirectorySkillItem {
  skillName: string;
  category: "mustHave" | "goodToHave" | "coreTopics";
  sourceRoleName: string;
  matchType: "DIRECT_ROLE" | "CROSS_ROLE_COMPETENCY";
}

/**
 * Aggregates direct skills from the selected role + cross-role competency skills
 * from any of the 76 roles that correlate with the user's existing profile skills.
 * Strictly uses ONLY mustHave, goodToHave, and coreTopics.
 */
export function buildCrossRoleSkillDirectory(
  targetRoleId: string,
  userProfileSkills: string[],
  all76Roles: RoleSkillSchema[]
): DirectorySkillItem[] {
  const normalizedUserSkills = new Set(
    userProfileSkills.map((s) => s.toLowerCase().trim()).filter(Boolean)
  );

  const skillMap = new Map<string, DirectorySkillItem>();
  const targetRole = all76Roles.find(
    (r) =>
      r.id === targetRoleId ||
      r.roleName.toLowerCase() === targetRoleId.toLowerCase()
  );

  const validCategories = ["mustHave", "goodToHave", "coreTopics"] as const;

  // 1. Add all direct skills from the selected Target Role
  if (targetRole) {
    for (const category of validCategories) {
      for (const skill of targetRole[category] || []) {
        const key = skill.toLowerCase().trim();
        if (key && !skillMap.has(key)) {
          skillMap.set(key, {
            skillName: skill,
            category,
            sourceRoleName: targetRole.roleName,
            matchType: "DIRECT_ROLE",
          });
        }
      }
    }
  }

  // 2. Cross-Role Competency: Find related roles among the 76 roles that share
  // any skill with the user's existing profile skills (e.g., Python -> AI / Data roles)
  for (const role of all76Roles) {
    if (role.id === targetRoleId || (targetRole && role.id === targetRole.id)) {
      continue;
    }

    const roleSkillsCombined = [
      ...(role.mustHave || []),
      ...(role.goodToHave || []),
      ...(role.coreTopics || []),
    ];

    const sharesCompetencyWithUser = roleSkillsCombined.some((s) =>
      normalizedUserSkills.has(s.toLowerCase().trim())
    );

    if (sharesCompetencyWithUser) {
      for (const category of validCategories) {
        for (const skill of role[category] || []) {
          const key = skill.toLowerCase().trim();
          if (key && !skillMap.has(key)) {
            skillMap.set(key, {
              skillName: skill,
              category,
              sourceRoleName: role.roleName,
              matchType: "CROSS_ROLE_COMPETENCY",
            });
          }
        }
      }
    }
  }

  return Array.from(skillMap.values());
}

