"use client";
/**
 * Extended profile completion (pure client-side).
 *
 * Strict 100% Profile Completion Rule:
 * Reaches 100% as soon as all 3 required core fields are filled:
 * 1. Full Name (or Email)
 * 2. Target Role (non-empty string)
 * 3. Existing Skills (at least 1 skill)
 *
 * Professional summary (bio) is completely removed.
 * Phone, Location, Education, and Links (LinkedIn/GitHub) are supplementary/optional
 * and do NOT prevent 100% completion.
 */

/** The user object these checks read from (the API's /me payload). */
export type ProfileUser = Record<string, unknown>;

export const isFilled = (v: unknown): boolean => {
  if (v === null || v === undefined) return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "number") return v > 0;
  return String(v).trim().length > 0;
};

export type CompletionSection = 'personal' | 'roleAndSkills' | 'education' | 'links';

export interface CompletionItemDef {
  key: string;
  label: string;
  required?: boolean;
  get: (u: ProfileUser) => unknown;
}

export interface CompletionGroup {
  section: CompletionSection;
  items: CompletionItemDef[];
}

export const COMPLETION_GROUPS: CompletionGroup[] = [
  {
    section: 'personal',
    items: [
      { key: 'name', label: 'Full name', required: true, get: (u) => (isFilled(u.name) ? u.name : u.email) },
      { key: 'phone', label: 'Phone', required: false, get: (u) => u.phone },
      { key: 'location', label: 'Location', required: false, get: (u) => u.location },
    ],
  },
  {
    section: 'roleAndSkills',
    items: [
      {
        key: 'target_role',
        label: 'Target role',
        required: true,
        get: (u) => u.target_role || u.targetRole || ((u.careerTarget as Record<string, unknown> | null)?.targetRole),
      },
      {
        key: 'current_skills',
        label: 'Existing skills',
        required: true,
        get: (u) => {
          const s = u.current_skills ?? u.existingSkills ?? u.skills ?? u.userSkills ?? ((u.careerTarget as Record<string, unknown> | null)?.skills);
          return Array.isArray(s) && s.length > 0 ? s : null;
        },
      },
    ],
  },
  {
    section: 'education',
    items: [
      { key: 'education_status', label: 'Education level', required: false, get: (u) => u.education_status },
      { key: 'degree', label: 'Degree', required: false, get: (u) => u.degree },
      { key: 'college', label: 'College / University', required: false, get: (u) => u.college },
      { key: 'graduation_year', label: 'Graduation year', required: false, get: (u) => u.graduation_year },
    ],
  },
  {
    section: 'links',
    items: [
      { key: 'linkedin_url', label: 'LinkedIn (Optional)', required: false, get: (u) => u.linkedin_url },
      { key: 'github_url', label: 'GitHub (Optional)', required: false, get: (u) => u.github_url },
    ],
  },
];

export interface CompletionItemResult {
  section: CompletionSection;
  key: string;
  label: string;
  required: boolean;
  done: boolean;
}

export interface ProfileCompletionResult {
  pct: number;
  isComplete: boolean;
  items: CompletionItemResult[];
  missing: CompletionItemResult[];
}

export function computeProfileCompletion(user: ProfileUser = {}): ProfileCompletionResult {
  const items: CompletionItemResult[] = [];

  for (const group of COMPLETION_GROUPS) {
    for (const item of group.items) {
      let done = false;
      try {
        done = Boolean(isFilled(item.get(user)));
      } catch {
        // leave incomplete on unreadable data
      }
      items.push({
        section: group.section,
        key: item.key,
        label: item.label,
        required: Boolean(item.required),
        done,
      });
    }
  }

  // Required core items only (Basic Identity, Target Role, Existing Skills) decide 100% completion
  const requiredItems = items.filter((i) => i.required);
  const doneRequiredCount = requiredItems.filter((i) => i.done).length;
  const isComplete = requiredItems.length > 0 && doneRequiredCount === requiredItems.length;
  const pct = isComplete ? 100 : Math.round((doneRequiredCount / (requiredItems.length || 1)) * 100);

  return {
    pct,
    isComplete,
    items,
    missing: requiredItems.filter((i) => !i.done),
  };
}

const profileCompletion = { COMPLETION_GROUPS, computeProfileCompletion };

export default profileCompletion;
