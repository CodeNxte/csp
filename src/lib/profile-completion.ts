export interface ProfileCompletionInput {
  name?: string | null;
  email?: string | null;
  username?: string | null;
  bio?: string | null;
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
  profile_image?: string | null;
  current_skills?: unknown;
  existingSkills?: string[];
  skills?: unknown;
  careerTarget?: { targetRole?: string | null; skills?: unknown } | null;
  userSkills?: Array<{ id?: number; skillName?: string }> | null;
  [key: string]: unknown;
}

export interface ProfileCompletionResult {
  pct: number;
  isComplete: boolean;
  missing: string[];
  completedCount: number;
  totalCount: number;
}

export function computeProfileCompletionServer(user: ProfileCompletionInput): ProfileCompletionResult {
  const checks: Array<{ key: string; label: string; ok: boolean }> = [
    { key: "name", label: "Full Name", ok: Boolean(user.name && user.name.trim().length >= 2) },
    { key: "email", label: "Email Address", ok: Boolean(user.email && user.email.includes("@")) },
    {
      key: "target_role",
      label: "Target Role",
      ok: Boolean(
        (user.target_role && user.target_role.trim()) ||
          (user.targetRole && user.targetRole.trim()) ||
          (user.careerTarget?.targetRole && user.careerTarget.targetRole.trim()),
      ),
    },
    { key: "location", label: "Location", ok: Boolean(user.location && user.location.trim()) },
    {
      key: "education",
      label: "Education / Degree",
      ok: Boolean(user.education_status?.trim() || user.degree?.trim() || user.college?.trim()),
    },
    {
      key: "skills",
      label: "Skills",
      ok: Boolean(
        (Array.isArray(user.userSkills) && user.userSkills.length > 0) ||
          (Array.isArray(user.current_skills) && user.current_skills.length > 0) ||
          (Array.isArray(user.existingSkills) && user.existingSkills.length > 0) ||
          (Array.isArray(user.skills) && user.skills.length > 0) ||
          (Array.isArray(user.careerTarget?.skills) && user.careerTarget.skills.length > 0),
      ),
    },
  ];

  const missing = checks.filter((c) => !c.ok).map((c) => c.label);
  const completedCount = checks.length - missing.length;
  const pct = Math.round((completedCount / checks.length) * 100);
  // Per PROJECT_MEMORY / AGENTS: do not gate features behind strict profile completeness;
  // complete when core name + email + role exist (or >= 50%).
  const isComplete = pct >= 50;

  return {
    pct,
    isComplete,
    missing,
    completedCount,
    totalCount: checks.length,
  };
}

export function isProfileFullyComplete(user: ProfileCompletionInput): boolean {
  return computeProfileCompletionServer(user).pct === 100;
}
