/**
 * Target Role Curriculum planner - the permanent, complete start-to-end
 * roadmap for a RoleCatalog blueprint (CORE RULE 2 of the Skill Engine domain
 * split).
 *
 * The plan is derived ONLY from the role blueprint and is never truncated,
 * reordered, or overwritten by a user's test results:
 *   - evaluated scope is strictly `mustHave`, `coreTopics`, `goodToHave`
 *     (CORE RULE 1); every other category (bonusAdvanced, tools, softSkills,
 *     certifications, …) is excluded completely;
 *   - prerequisite dependencies are repositioned so foundations sit before
 *     dependants inside the fixed start-to-end order
 *     (mustHave → coreTopics → goodToHave).
 *
 * Pure leaf module (no Prisma, no server-only): the assessment engines and
 * the unit tests both consume it.
 */

import { normKey, strList } from "./normalization";
import { applyPrereqOrdering } from "./skill-prereqs";

export { normKey, strList };

export interface EvaluatedRoleScope {
  mustHave: string[];
  goodToHave: string[];
  coreTopics: string[];
}

/** Evaluated scope of a role: MUST be only mustHave / goodToHave / coreTopics. */
export function extractRoleEvaluatedScope(role: unknown): EvaluatedRoleScope {
  if (!role || typeof role !== "object") {
    return { mustHave: [], goodToHave: [], coreTopics: [] };
  }
  const r = role as Record<string, unknown>;
  const sr = (r.skillRequirements && typeof r.skillRequirements === "object")
    ? (r.skillRequirements as Record<string, unknown>)
    : null;
  const mustHave = sr?.mustHave ? strList(sr.mustHave) : strList(r.essentialSkills);
  const goodToHave = sr?.goodToHave ? strList(sr.goodToHave) : strList(r.recommendedSkills);
  const coreTopics = strList(r.coreTopics);
  return { mustHave, goodToHave, coreTopics };
}

// ─── Curriculum planning ──────────────────────────────────────────────────

export type TargetRoleCurriculumCategory = "mustHave" | "coreTopics" | "goodToHave";

/** Fixed start-to-end section order. */
export const TARGET_ROLE_CATEGORY_ORDER: readonly TargetRoleCurriculumCategory[] = [
  "mustHave",
  "coreTopics",
  "goodToHave",
] as const;

export const CATEGORY_PRESENTATION: Record<TargetRoleCurriculumCategory, { label: string; description: string }> = {
  mustHave: {
    label: "Must-Have Skills",
    description: "Core competencies required on day one for the target role.",
  },
  coreTopics: {
    label: "Core Role Topics",
    description: "The working topics the role is practised around.",
  },
  goodToHave: {
    label: "Good-to-Have Skills",
    description: "Recommended additions that round out the profile.",
  },
};

export interface TargetRoleCurriculumTopic {
  /** Static, dot/word-normalised key (stable join across DB progress rows). */
  key: string;
  /** Display string as curated in the role blueprint. */
  topic: string;
  category: TargetRoleCurriculumCategory;
  /** 0-based position in the start-to-end order. */
  order: number;
}

export interface TargetRoleCurriculumSection {
  category: TargetRoleCurriculumCategory;
  label: string;
  description: string;
  topics: TargetRoleCurriculumTopic[];
}

export interface TargetRoleCurriculum {
  targetRole: string;
  /** Flat start-to-end list (prerequisite-ordered, deduped). */
  topics: TargetRoleCurriculumTopic[];
  sections: TargetRoleCurriculumSection[];
  totalTopics: number;
}

/**
 * Build the complete start-to-end curriculum for a role blueprint. Nothing
 * about the user (skills, scores, progress) is consulted - this is the
 * permanent reference the Skill Engine's dynamic gap loop must never modify.
 */
export function planTargetRoleCurriculum(role: unknown): TargetRoleCurriculum {
  const scope = extractRoleEvaluatedScope(role);
  const title =
    role && typeof role === "object" && typeof (role as { title?: unknown }).title === "string"
      ? (role as { title: string }).title
      : "";

  const lists: Array<{ list: string[]; category: TargetRoleCurriculumCategory }> = [
    { list: scope.mustHave, category: "mustHave" },
    { list: scope.coreTopics, category: "coreTopics" },
    { list: scope.goodToHave, category: "goodToHave" },
  ];

  // Deduped (case-insensitive), first occurrence keeps its section category.
  const seen = new Set<string>();
  const tagged: Array<{ skillName: string; category: TargetRoleCurriculumCategory }> = [];
  for (const { list, category } of lists) {
    for (const raw of list) {
      const key = normKey(raw);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      tagged.push({ skillName: raw, category });
    }
  }

  // Foundations first: pull prerequisites in front of their dependants.
  applyPrereqOrdering(tagged);

  const topics: TargetRoleCurriculumTopic[] = tagged.map((t, order) => ({
    key: normKey(t.skillName),
    topic: t.skillName,
    category: t.category,
    order,
  }));

  const sections: TargetRoleCurriculumSection[] = TARGET_ROLE_CATEGORY_ORDER.map((category) => {
    const p = CATEGORY_PRESENTATION[category];
    return {
      category,
      label: p.label,
      description: p.description,
      topics: topics.filter((t) => t.category === category),
    };
  });

  return {
    targetRole: title,
    topics,
    sections,
    totalTopics: topics.length,
  };
}
