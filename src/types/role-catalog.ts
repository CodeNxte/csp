/** Role catalogue, gap analysis and skill-test analysis types. */

import type { Nullable } from "./common";
import type { SkillMistakeRow, SkillTestQuestionView, SkillTestReviewItem } from "./skill-tests";

// ─── Role catalogue & skill gap analysis ─────────────────────────────────────

export interface RoleSkillRequirements {
  mustHave: string[];
  goodToHave: string[];
  coreTopics: string[];
  bonusAdvanced?: string[];
}

export interface ExpertLevelRecommendations {
  targetRole: string;
  summary: string;
  bonusAdvanced: string[];
  tools: string[];
  softSkills: string[];
  certifications: string[];
  studyRecommendations: string[];
}

/** A role row as mapped by GET /api/roles and the role endpoints. */
export interface RoleCatalogEntry {
  title?: string;
  role: string;
  category: Nullable<string>;
  description: Nullable<string>;
  status?: string;
  experience_level?: Nullable<string>;
  skillRequirements?: RoleSkillRequirements;
  coreTopics?: string[];
  Tools?: string[];
  softSkills?: string[];
  certifications: string[];
  // Legacy fields preserved for backward compatibility
  normal_skills: string[];
  essential_skills: string[];
  advanced_skills: string[];
  recommended_stack: string[];
  tools: string[];
  core_topics: string[];
  languages: string[];
  frameworks_and_libraries: string[];
}

/** One missing/weak skill row of a gap analysis. */
export interface GapSkillRow {
  skill: string;
  source: string;
  currentLevel: string;
  currentScore: number;
  requiredLevel: number;
  gap: number;
  priority: number;
  evidence: string[];
  recommendedAction: string;
  actions: string[];
}

/** A role the user partially matches. */
export interface GapRecommendedRole {
  role: string;
  category: Nullable<string>;
  match: number;
  matchedSkills: string[];
}

/** Response of GET /api/skills/gap-analysis. */
export interface GapAnalysis {
  targetRole: string;
  roleFound: boolean;
  roleDescription?: Nullable<string>;
  experienceLevel?: Nullable<string>;
  skills: GapSkillRow[];
  recommendedRoles: GapRecommendedRole[];
  summary: { existing: number; missing: number; weak: number; overallReadiness: number };
}

/** Per-skill score row of the assessment analysis. */
export interface SkillAnalysisRow {
  skill: string;
  score: number;
  totalQuestions: number;
  sessions: number;
  level: string;
}

/** Response of GET /api/skill-tests/analysis. */
export interface SkillTestAnalysis {
  skillAnalysis: SkillAnalysisRow[];
  mistakeAnalysis: SkillMistakeRow[];
  targetRole?: Nullable<string>;
  totalSessions: number;
  bestScore: number;
}

// ─── Persisted gap-analysis reports & role matching ──────────────────────────

/** One persisted gap-analysis report echoed by GET /api/skill-tests/gap-analysis. */
export interface GapAnalysisReportRecord {
  id: number;
  version: number;
  type: string;
  status: string;
  masteryStatus: string | null;
  source: string;
  overallReadiness: number;
  assessmentRef: number | null;
  generatedAt: string;
  summary: string;
  items: Array<Record<string, unknown>>;
  strengths?: Array<{ skill: string; score: number; status: string; concepts?: string[] }>;
  weaknesses?: Array<{ skill: string; score: number; targetScore: number; weakConcepts: string[]; studySuggestion: string }>;
  missingRoleSkills?: Array<{ skill: string; category: string; priority: string; targetScore: number }>;
  skillPerformance: Array<Record<string, unknown>>;
  mistakeAnalysis: Array<Record<string, unknown>>;
  roleReadiness: Record<string, unknown> | null;
}

export interface GapAnalysisReportsResponse {
  targetRole: string | null;
  comprehensive: GapAnalysisReportRecord | null;
  perTest: GapAnalysisReportRecord[];
  versions?: Array<{
    id: number;
    version: number;
    type: string;
    status: string;
    masteryStatus: string | null;
    generatedAt: string;
  }>;
}

/** One genuinely-matching role from GET /api/roles/match. */
export interface RoleMatchRecord {
  title: string;
  category: string;
  isTargetRole: boolean;
  matchScore: number;
  matchedSkills: Array<{ skill: string; evidenceScore: number; questions: number }>;
  matchedSkillCount: number;
  essentialCount: number;
  matchedEssentialCount: number;
  evidenceSource: string | null;
}

export interface RoleMatchResponse {
  targetRole: string | null;
  count: number;
  roles: RoleMatchRecord[];
}

// ─── Target Role Roadmap (permanent start-to-end curriculum) ────────────────

/** The strict evaluated curriculum categories (CORE RULE 1). */
export type TargetRoleCurriculumCategory = "mustHave" | "coreTopics" | "goodToHave";

/** Practice-benchmark ledger row for one roadmap topic (50% gate). */
export interface TargetRolePracticeProgress {
  bestScore: number;
  attempts: number;
  /** bestScore reached the PRACTICE_PASS_SCORE benchmark. */
  passed: boolean;
  passedAt: string | null;
  lastScore: number | null;
  lastAttemptAt: string | null;
}

/** One topic of the permanent Target Role Roadmap with its practice state. */
export interface TargetRoleRoadmapTopic {
  key: string;
  topic: string;
  category: TargetRoleCurriculumCategory;
  /** 0-based position in the start-to-end order. */
  order: number;
  practice: TargetRolePracticeProgress;
}

export interface TargetRoleRoadmapSection {
  category: TargetRoleCurriculumCategory;
  label: string;
  description: string;
  topics: TargetRoleRoadmapTopic[];
}

/** GET /api/roadmap/target-role - the permanent, full start-to-end curriculum
 *  for the target role. Read-only: never truncated by user skills and never
 *  deleted, replaced or overwritten by a Skill Test. */
export interface TargetRoleRoadmapView {
  targetRole: string;
  topics: TargetRoleRoadmapTopic[];
  sections: TargetRoleRoadmapSection[];
  totalTopics: number;
  testedTopics: number;
  passedTopics: number;
  averageBestScore: number;
  fullEvaluation?: {
    attempted: boolean;
    passed: boolean;
    score: number;
    marksObtained: string;
    totalMarks: number;
    completedAt: string | null;
  } | null;
}

/** Practice-test start payload (untimed 10-question focus paper). */
export interface PracticeTopicStartPayload {
  sessionId: number;
  mode: "practice";
  skill: string;
  category: TargetRoleCurriculumCategory;
  config: {
    skill: string;
    role: string | null;
    difficulty: "Practice";
    totalQuestions: number;
    practice: true;
    timeLimitSec: 0;
  };
  questions: SkillTestQuestionView[];
  questionBank: {
    source: "database";
    totalValid: number;
    tiers: Array<{ tier: string; requested: number; available: number }>;
  };
}

/** Practice-test submit payload - practice never writes official scores. */
export interface PracticeTopicResult {
  sessionId: number;
  status: "submitted";
  mode: "practice";
  skill: string;
  totalQuestions: number;
  score: number;
  correct: number;
  wrong: number;
  unanswered: number;
  /** 50% benchmark decision for this attempt. */
  pass: boolean;
  review: SkillTestReviewItem[];
  practiceUpdate: TargetRolePracticeProgress | null;
  targetRole: string | null;
}
