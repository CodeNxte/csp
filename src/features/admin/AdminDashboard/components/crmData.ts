/* ============================================================================
 * Shared taxonomy constants for admin filter dropdowns.
 * All real CRM data now comes from the backend (/api/admin/*, /api/data/*).
 * ========================================================================== */

export const DIFFICULTIES = ["Easy", "Medium", "Hard", "Pro", "Expert"] as const;
export type AdminDifficulty = (typeof DIFFICULTIES)[number];

export const APT_TOPICS = [
  "Percentages", "Time & Work", "Logical Reasoning", "Number Series",
  "Probability", "Data Interpretation", "Arrays", "Strings",
  "Recursion", "OOP Concepts",
] as const;

export const SKILL_NAMES = [
  "JavaScript", "React", "Node.js", "SQL", "Python",
  "System Design", "Git", "Docker",
] as const;

export const ROLE_NAMES = [
  "Full Stack Developer", "Frontend Developer", "Backend Developer",
  "Data Analyst", "Data Scientist", "DevOps Engineer", "Cybersecurity Engineer",
] as const;

/**
 * Drill-down props the AdminDashboard hands to every panel.
 *
 * Panels ignore the ones they do not use. `onSelectUser` is intentionally
 * wired to the same handler as `onNavigate`: selecting a user keeps the current
 * tab and additionally records the user id, which `UsersPanel` turns into the
 * detail drawer.
 */
export interface AdminPanelProps {
  onNavigate?: (tab: string, userId?: number | string | null) => void;
  onSelectUser?: (id: number | string) => void;
  selectedUserId?: number | string | null;
  onClearUser?: () => void;
}
