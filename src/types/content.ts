/** Admin-managed content collection row shapes (per admin panel). */

import type { ISODateString, Nullable } from "./common";

// ─── Admin-managed content ───────────────────────────────────────────────────

/**
 * A row from one of the database-backed admin content collections
 * (skills, topics, roles, challenges, questions, …). The concrete fields vary
 * per collection, so extras are allowed; `id` is the common key every panel
 * relies on for update/delete.
 */
export interface ContentItem {
  id: number;
  [key: string]: unknown;
}

/** Optional filters forwarded to GET /api/admin/content/:type. */
export type ContentQueryParams = Record<
  string,
  string | number | boolean | null | undefined
>;

// ─── Admin content collections ───────────────────────────────────────────────
//
// Every admin panel renders one database-backed collection. These row shapes
// are the *narrowed* view of those collections (the fields each panel actually
// reads). They extend `ContentItem`, so they are usable as the `useContent`
// type argument and keep the generic `{ id, ... }` index signature for the
// pass-through fields the server also returns.

/** A career role managed from the Admin → Roles panel. */
export interface RoleContentItem extends ContentItem {
  title: string;
  category: string;
  description?: string;
  experienceLevel?: string;
  normalSkills: string[];
  essentialSkills: string[];
  advancedSkills: string[];
  recommendedSkills: string[];
  tools: string[];
  coreTopics: string[];
  languages: string[];
  frameworks: string[];
  certifications: string[];
  status: string;
  users?: number;
  assessments?: number;
  /** Backward-compat alias of essentialSkills. */
  skills?: string[];
  /** Backward-compat alias of aptitudeTopics. */
  aptitudeTopics?: string[];
}

/** A vocabulary word managed from the Admin → Vocabulary panel. */
export interface VocabularyContentItem extends ContentItem {
  word: string;
  meaning: string;
  pronunciation?: string;
  example?: string;
  synonyms?: string;
  antonyms?: string;
  difficulty?: string;
  category?: string;
  status?: string;
}

/** A skill-test question managed from the Admin → Skill Tests panel. */
export interface SkillQuestionContentItem extends ContentItem {
  question: string;
  options: string[];
  correctAnswer: string;
  difficulty?: string;
  enabled?: boolean;
  /** Topic (skill_catalog.name) this test question belongs to. */
  skillName?: string;
  /** Alias of skillName the list endpoint returns. */
  skillId?: string;
  topic?: string;
  status?: string;
}

/** An achievement/badge managed from the Admin → Achievements panel. */
export interface BadgeContentItem extends ContentItem {
  name: string;
  icon?: string;
  desc?: string;
  points?: number;
  status?: string;
}

/** A daily-challenge question managed from the Admin → Challenges panel. */
export interface ChallengeContentItem extends ContentItem {
  question: string;
  title?: string;
  description?: string;
  difficulty?: string;
  category?: string;
  type?: string;
  status?: string;
  explanation?: string;
  xpReward?: number;
  day?: number;
  date?: string;
  instructions?: string;
}

/** A pronunciation phrase managed from the Admin → Speed Drills panel. */
export interface SpeedDrillContentItem extends ContentItem {
  phrase: string;
  title?: string;
  category?: string;
  difficulty?: string;
  focusSounds?: string[];
  tip?: string;
  timeLimitSec?: number;
  sortOrder?: number;
  status?: string;
}

/** A scenario managed from the Admin → Speaking Mock panel. */
export interface SpeakingScenarioContentItem extends ContentItem {
  /** Stable string id (`speaking-001`) used by drafts + completions. */
  scenarioNo?: string;
  title: string;
  category?: string;
  difficulty?: string;
  situation: string;
  objective?: string;
  instructions?: string[];
  conversationGoal?: string;
  estimatedDuration?: string;
  timeLimit?: number;
  sortOrder?: number;
  status?: string;
}

/** An aptitude question managed from the Admin → Aptitude panel. */
export interface AptitudeContentItem extends ContentItem {
  question: string;
  options: string[];
  correctAnswer?: string;
  topic?: string;
  subtopic?: string;
  difficulty?: string;
  category?: string;
  status?: string;
  explanation?: string;
}

/** A curriculum topic managed from the Admin → Topics panel. */
export interface TopicContentItem extends ContentItem {
  name: string;
  title?: string;
  description?: string;
  module?: string;
  subtopics?: string[];
  questionCount?: number;
  order?: number;
  status?: string;
}

/** An interview question-bank row. */
export interface InterviewBankContentItem extends ContentItem {
  question: string;
  category?: string;
  difficulty?: string;
  expectedAnswer?: string;
  skills?: string[];
  status?: string;
}

/** An interview session/report row. */
export interface InterviewSessionContentItem extends ContentItem {
  userId?: number;
  userName?: string;
  role?: string;
  mode?: string;
  score?: number;
  status?: string;
  completedAt?: Nullable<ISODateString>;
}

/** One row of the admin platform-activity feed (GET /api/admin/activity). */
export interface AdminActivityRow {
  id: number;
  userId?: number;
  userName?: string;
  /** login | logout | aptitude_test | skill_test | … */
  type: string;
  module?: string;
  detail?: string;
  score?: Nullable<number>;
  duration?: Nullable<string>;
  status?: string;
  at?: ISODateString;
  createdAt?: ISODateString;
}

/** The admin notification item derived from `AdminActivityRow`. */
export interface AdminNotificationItem {
  id: number;
  type: "user" | "flag" | "assessment" | "system";
  title: string;
  message: string;
  time: ISODateString;
  read: boolean;
}
