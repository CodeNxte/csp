/** Secure, server-scored skill tests: setup, scored attempts and session recovery. */

import type { GamifyProgress } from "@/services/gamify.service";
import type { ISODateString } from "./common";

// ─── Skill tests (secure, server-scored) ─────────────────────────────────────

/** Setup metadata for the skill-test builder (GET /api/skill-tests/meta). */
export interface SkillTestMeta {
  skills: string[];
  roles: string[];
  difficulties: string[];
}

/** One served question - the answer key is never sent to the client. */
export interface SkillTestQuestionView {
  id: number;
  /** Position in the served set. */
  index?: number;
  question: string;
  options: string[];
  difficulty?: string;
  topic?: string;
  skillName?: string;
}

/** Per-skill roll-up of a scored attempt. */
export interface SkillPerformanceRow {
  skill: string;
  level?: string;
  overallScore: number;
  correct: number;
  totalQuestions: number;
  basicScore?: number | null;
  intermediateScore?: number | null;
  advancedScore?: number | null;
}

/** Per-skill mistake roll-up. */
export interface SkillMistakeRow {
  skill: string;
  weakTopics: { topic: string; mistakes: number }[];
}

/** Role-readiness block of a scored attempt. */
export interface RoleReadiness {
  targetRole?: string;
  overallReadiness?: number;
  essentialCoverage?: number;
  roleSkills?: { skill: string; gap: number }[];
  /** Per-essential skill coverage snapshot (final assessment). */
  essentialRows?: Array<{
    skill: string;
    score: number;
    requiredLevel: number;
    gap: number;
    level?: string;
  }>;
}

/** One row of the server's post-submission answer review. */
export interface SkillTestReviewItem {
  questionId: number;
  index?: number;
  question: string;
  options?: string[];
  difficulty?: string;
  topic?: string;
  /** Skill the question belongs to (sequential / final payloads). */
  skill?: string;
  /** Topic-level skill tag (submit review rows). */
  skillName?: string;
  /** Index the user picked, or null when the question was skipped. */
  selected?: number | null;
  /** Option text the user picked, or null when skipped (submit review rows). */
  selectedText?: string;
  /** Option-text correct answer, or its index, depending on the path. */
  correctAnswer?: number | string;
  isCorrect?: boolean;
  /** Shown under a wrong answer when the server supplies one. */
  explanation?: string;
}

/** Scored attempt: the response of the submit endpoint and of a stored session. */
export interface SkillTestResult {
  sessionId?: number;
  status?: string;
  /** Attempt identity echoed by the submission report (test + stage linkage). */
  testId?: number;
  testCode?: string;
  attemptNo?: number;
  stageId?: number | null;
  stageCode?: string | null;
  stageNumber?: number | null;
  skill?: string | null;
  role?: string | null;
  difficulty?: string;
  score?: number;
  correct?: number;
  wrong?: number;
  unanswered?: number;
  totalQuestions?: number;
  xpEarned?: number;
  timeSpent?: number | null;
  alreadySubmitted?: boolean;
  /** Server-set fields echoed on stored sessions (GET /api/skill-tests/session/:id). */
  startedAt?: string | null;
  deadline?: string | null;
  extensionUsed?: boolean;
  extensionSeconds?: number;
  /** Sequential-test linkage (recovery payload). */
  roadmapId?: number | null;
  itemOrder?: number | null;
  review?: SkillTestReviewItem[];
  skillPerformance?: SkillPerformanceRow[];
  difficultyScores?: Record<string, number>;
  mistakeAnalysis?: SkillMistakeRow[];
  roleReadiness?: RoleReadiness;
  /** True when this was the 50-question final assessment. */
  isFinal?: boolean;
  /** Session domain: "official" (Skill Test Area scoring) or "practice" (unset on legacy responses). */
  mode?: "official" | "practice";
  /** True when the submission happened after the authoritative deadline. */
  deadlinePassed?: boolean;
  /** Server-side loop decision: official = the 100-score item mastery gate;
   *  practice = the 50% Target Role Roadmap benchmark. */
  pass?: boolean;
  /** Practice-only additions (returned when mode = "practice").
   *  Structurally TargetRolePracticeProgress - practice tests write ONLY
   *  this additive benchmark ledger. */
  practiceUpdate?: {
    bestScore: number;
    attempts: number;
    passed: boolean;
    passedAt: string | null;
    lastScore: number | null;
    lastAttemptAt: string | null;
  } | null;
  /** Persisted interactive gap analysis record created by this submission. */
  gapAnalysis?: { id: number; version: number; type: string; masteryStatus: string | null; summary: string } | null;
  /** 90% mastery-cycle evaluation (final assessments only). */
  masteryCycle?: {
    achieved: boolean;
    evaluated: boolean;
    threshold: number;
    finalScore: number;
    finalMet: boolean;
    essentialsMet: boolean;
    essentialStatus: Array<{ skill: string; score: number | null; questions: number | null; qualifies: boolean }>;
    reasons: string[];
    adaptiveRoadmap: { created: boolean; version: number | null; roadmapId: number | null; skippedReason: string | null } | null;
  } | null;
  /** Roadmap item completion applied by this submission (individual tests). */
  roadmapUpdate?: { applied: boolean; itemId: number | null; itemStatus: string | null; pass: boolean } | null;
  /** Adaptive custom skill-test roadmap regenerated by this attempt (the
   *  gap-loop roadmap shown exclusively inside the Skill Test Area). */
  adaptiveRoadmap?: { created: boolean; version: number | null; roadmapId: number | null; skippedReason: string | null } | null;
  /** Backend AI suggestions persisted with this submission's gap report:
   *  exact errors + weak concepts to focus next. */
  aiGapSuggestions?: {
    focusPlan: Array<{ concept: string; skill: string; status: string; wrong: number; score: number; priority: number; reason: string }>;
    recommendations: Array<{ skill: string; concept: string; whyNeedsAttention: string; whatToFocusOn: string; howToDemonstrateImprovement: string }>;
    usedAI: boolean;
  } | null;
  /** Authoritative progress snapshot, applied to the gamify store. */
  progress?: GamifyProgress;
}

/** A stored (submitted) attempt from the history endpoint. */
export interface SkillTestHistoryEntry {
  sessionId: number;
  testId?: number;
  /** Padded test code assigned to the attempt (e.g. "TST-000021"). */
  testCode?: string;
  /** 1-based attempt number per (user, skill, roadmap). */
  attemptNo?: number;
  /** Stage (roadmap) this attempt belongs to, when linked. */
  stageId?: number | null;
  stageCode?: string | null;
  stageNumber?: number | null;
  status?: string;
  skill?: string | null;
  skillName?: string | null;
  role?: string | null;
  difficulty?: string;
  totalQuestions?: number;
  totalMarks?: number;
  marksObtained?: string;
  score?: number;
  percentageScore?: string;
  passStatus?: string;
  testType?: string;
  weakTopicsIdentified?: string[];
  correct?: number;
  wrong?: number;
  unanswered?: number;
  timeSpent?: number | null;
  xpEarned?: number;
  submittedAt?: ISODateString;
  completedAt?: ISODateString;
  [key: string]: unknown;
}

/** Session configuration echoed back by the start endpoint. */
export interface SkillTestConfig {
  skill?: string | null;
  role?: string | null;
  difficulty?: string;
  totalQuestions?: number;
  personalized?: boolean;
  targetRole?: string | null;
  currentSkills?: string[];
  index?: number;
  total?: number;
  /** Total time limit in seconds for the test. 0 = untimed. */
  timeLimitSec?: number;
  /** Authoritative deadline (ISO string) set by the backend. */
  deadline?: string | null;
  /** Whether the time extension has already been used. */
  extensionUsed?: boolean;
  /** Seconds added by the extension. */
  extensionSeconds?: number;
  /** Final-assessment markers echoed by POST /api/skill-tests/final-assessment. */
  isFinal?: boolean;
  finalAssessment?: boolean;
  skillsCovered?: string[];
  paceSec?: number;
  testType?: string;
  isCustom?: boolean;
  roadmapEvaluation?: boolean;
}

/** Response of POST /api/skill-tests/personalized. */
export interface SkillTestStartPayload {
  sessionId: number;
  config?: SkillTestConfig;
  questions: SkillTestQuestionView[];
  questionDistribution?: { basic: number; intermediate: number; advanced: number };
}

/** Response of GET /api/skill-tests/session/:id (used to recover a session). */
export interface SkillTestSessionPayload {
  session: SkillTestResult & { sessionId: number; status: string };
  questions?: SkillTestQuestionView[];
  /** Authoritative deadline set by the backend. */
  deadline?: string | null;
  /** Whether the time extension has already been used. */
  extensionUsed?: boolean;
  /** Seconds added by the extension. */
  extensionSeconds?: number;
  /** True when the server-side deadline has passed but answers remain scorable. */
  expired?: boolean;
  /** In-flight selections persisted by PATCH before a refresh/crash. */
  savedAnswers?: Array<{ questionId: number; selected: number }>;
}
