/**
 * Centralized profile completion calculation (server-side & shared).
 * 
 * Strict 100% Profile Completion Rule:
 * Profile completion reaches 100% when all 3 required core fields are filled:
 * 1. Basic Identity (Full Name or Email)
 * 2. Target Role (non-empty string)
 * 3. Existing Skills (at least 1 skill)
 *
 * Professional summary (bio) is completely removed.
 * LinkedIn and GitHub URLs, phone, location, and education fields are supplementary/optional
 * and do NOT prevent 100% completion.
 */

export type ProfileUser = {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  target_role?: string | null;
  targetRole?: string | null;
  education_status?: string | null;
  degree?: string | null;
  college?: string | null;
  graduation_year?: number | string | null;
  linkedin_url?: string | null;
  github_url?: string | null;
  current_skills?: Array<{ name: string; level?: string | null } | string> | null;
  existingSkills?: Array<{ name: string; level?: string | null } | string> | null;
  skills?: Array<{ name: string; level?: string | null } | string> | null;
  userSkills?: Array<{ id?: number; skillName?: string; skill?: { name?: string } }> | null;
  careerTarget?: { targetRole?: string | null; skills?: string[] } | null;
  [key: string]: unknown;
};

export const isFilled = (v: unknown): boolean => {
  if (v === null || v === undefined) return false;
  if (Array.isArray(v)) return v.length > 0;
  if (typeof v === "number") return v > 0;
  return String(v).trim().length > 0;
};

export interface CompletionItemDef {
  key: string;
  label: string;
  get: (u: ProfileUser) => unknown;
}

export interface CompletionResult {
  pct: number;
  totalFields: number;
  completedFields: number;
  isComplete: boolean;
  missing: { key: string; label: string }[];
}

export const CORE_PROFILE_FIELDS: CompletionItemDef[] = [
  {
    key: "name",
    label: "Full Name",
    get: (u) => (isFilled(u.name) ? u.name : u.email),
  },
  {
    key: "target_role",
    label: "Target Role",
    get: (u) => u.target_role || u.targetRole || (u.careerTarget as { targetRole?: string | null })?.targetRole,
  },
  {
    key: "current_skills",
    label: "Existing Skills",
    get: (u) => {
      const s = u.current_skills ?? u.existingSkills ?? u.skills ?? u.userSkills ?? (u.careerTarget as { skills?: string[] })?.skills;
      return Array.isArray(s) && s.length > 0 ? s : null;
    },
  },
];

export function isProfileFullyComplete(user: ProfileUser = {}): boolean {
  for (const field of CORE_PROFILE_FIELDS) {
    if (!isFilled(field.get(user))) {
      return false;
    }
  }
  return true;
}

export function computeProfileCompletionServer(user: ProfileUser = {}): CompletionResult {
  const missing: { key: string; label: string }[] = [];
  let completed = 0;

  for (const field of CORE_PROFILE_FIELDS) {
    if (isFilled(field.get(user))) {
      completed++;
    } else {
      missing.push({ key: field.key, label: field.label });
    }
  }

  const isComplete = completed === CORE_PROFILE_FIELDS.length;
  const pct = isComplete ? 100 : Math.round((completed / CORE_PROFILE_FIELDS.length) * 100);

  return {
    pct,
    totalFields: CORE_PROFILE_FIELDS.length,
    completedFields: completed,
    isComplete,
    missing,
  };
}
