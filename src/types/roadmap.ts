/** Skill roadmaps: initial generation and the phase-3 sequential flow. */

// ─── Initial Skill Roadmap ────────────────────────────────────────────────────

export type RoadmapItemPriority = "high" | "medium" | "low";
export type RoadmapItemSource = "essential" | "advanced" | "general" | "tool" | "language" | "framework" | "recommended";
export type RecommendedDifficulty = "Easy" | "Medium" | "Hard" | "Mixed";

export interface SkillRoadmapItem {
  id: string;
  skill: string;
  source: string;
  priority: RoadmapItemPriority;
  requiredLevel: number;
  currentScore: number;
  assessed: boolean;
  gap: number;
  recommendedDifficulty: RecommendedDifficulty;
  estimatedHours: number;
  description: string;
}

export interface InitialSkillRoadmap {
  roadmapId: number;
  title: string;
  targetRole: string;
  version: number;
  generatedAt: string;
  totalSkills: number;
  assessedCount: number;
  unassessedCount: number;
  highPriorityCount: number;
  estimatedTotalHours: number;
  items: SkillRoadmapItem[];
}

// ─── Phase-3 skill engine: roadmap-driven sequential flow ────────────────────

/** Derived display state of one roadmap item (backend-derived, never a UI flag). */
export type RoadmapItemDisplayStatus = "completed" | "in_progress" | "available" | "locked";

/** One persisted roadmap item as returned by GET /api/skill-roadmap. */
export interface SkillRoadmapItemRecord {
  id: number;
  itemOrder: number;
  skillName: string;
  dbStatus: string;
  displayStatus: RoadmapItemDisplayStatus;
  requiredLevel: number;
  currentScore: number;
  gap: number;
  priority: string;
  estimatedHours: number;
  assessmentSessionId: number | null;
  completedAt: string | null;
  tier?: "Basic" | "Intermediate" | "Advanced";
  studyInfo?: {
    whatToStudy: string;
    keyConcepts: string[];
    subTopics: string[];
    actionableNotes: string;
    htmlContent: string;
  };
}

/** Sequential gating derived from the persisted item rows. */
export interface SkillRoadmapGating {
  nextItemOrder: number | null;
  nextSkill: string | null;
  remaining: number;
  allCompleted: boolean;
}

/** GET /api/skill-roadmap payload. */
export interface SkillRoadmapView {
  roadmapId: number;
  title: string;
  targetRole: string;
  version: number;
  status: string;
  generationSource: string;
  generationStatus: string;
  evidenceHash: string | null;
  generatedAt: string;
  totalItems: number;
  completedItems: number;
  /** Overall loop score: mean of every item's current score. Reaches 100
   *  exactly when each item hit the master score - the Final Test unlock.
   *  Optional for older cached payloads. */
  overallScore?: number;
  items: SkillRoadmapItemRecord[];
  /**
   * Sequential gating derived from the persisted item rows. Optional on
   * purpose: a non-null roadmap payload can predate this block (e.g. a cached
   * response from before the redesign), so every consumer must guard - see
   * the `gating` fallback in TestSection.
   */
  sequentialGating?: SkillRoadmapGating;
}

export interface GetSkillRoadmapResponse {
  roadmap: SkillRoadmapView | null;
  needsGeneration: boolean;
  created?: boolean;
  adaptive?: { created: boolean; skippedReason: string | null; version: number | null };
}

/** Input for POST /api/skill-tests/sequential (phase-3 contract). */
export interface StartSequentialTestInput {
  targetRole?: string;
  roadmapId?: number;
  itemOrder?: number;
  skill?: string;
  skillName?: string;
  skillId?: number;
}
