/** Skill engine v2: sessions, roadmap objects, performance overview. */

import type { Nullable } from "./common";
import type { SkillPerformanceRow } from "./skill-tests";

// ─── Skill engine ────────────────────────────────────────────────────────────

export interface SkillTestQuestion {
  id: number;
  question: string;
  options?: string[];
  difficulty?: string;
  topic?: string;
  [key: string]: unknown;
}

export interface SkillTestSessionRecord {
  sessionId: number;
  questions: SkillTestQuestion[];
  totalSeconds?: number;
  [key: string]: unknown;
}

export interface StartSkillTestInput {
  skill?: string;
  role?: string;
  difficulty?: string;
  count?: number;
}

export interface SubmitSkillTestInput {
  answers: Record<string, string | number> | unknown[];
  /** Wall-clock seconds spent, or null when the client has no start epoch. */
  timeSpent?: number | null;
}

/** Response of GET /api/performance - the stored performance row plus totals. */
export interface PerformanceOverview {
  overallScore?: number;
  resumeScore?: number;
  skillScore?: number;
  aptitudeScore?: number;
  interviewScore?: number;
  roadmapScore?: number;
  /** Last N weeks of overall scores, oldest first. */
  weeklyHistory?: number[];
  strengths?: string[];
  weaknesses?: string[];
  skillPerformance?: SkillPerformanceRow[];
  targetRole?: Nullable<string>;
  totalXp?: number;
  careerScore?: number;
  [key: string]: unknown;
}

/** Filters accepted by GET /api/history. */
export interface HistoryQuery {
  type?: string;
  from?: string;
  to?: string;
  search?: string;
  limit?: number;
  offset?: number;
}
