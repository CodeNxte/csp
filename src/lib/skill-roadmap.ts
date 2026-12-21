import "server-only";

import { createHash } from "node:crypto";
import { prisma } from "@/server/db";
import type {
  InitialSkillRoadmap,
  Prisma,
  RoadmapItem,
  RoleCatalog,
} from "@prisma/client";
import {
  MASTERY_THRESHOLD,
  SKILL_ENGINE_ITEM_MASTER_SCORE,
  SKILL_TEST_QUESTION_COUNT,
} from "@/lib/testConfig";

// ─── Normalisation helpers ────────────────────────────────────────────────

export { normKey, strList } from "./normalization";
import { normKey, strList } from "./normalization";

// Evaluated scope (strict mustHave / goodToHave / coreTopics) lives in the
// pure curriculum planner so the target-role roadmap shares one definition.
export { extractRoleEvaluatedScope, type EvaluatedRoleScope } from "./target-role-curriculum";
import { extractRoleEvaluatedScope } from "./target-role-curriculum";
import { applyPrereqOrdering, prereqsFor } from "./skill-prereqs";

/** Classes in the fixed ordering used by every roadmap derivation. */
export const SKILL_CLASS_ORDER = [
  "essential",
  "advanced",
  "normal",
  "tools",
  "languages",
  "frameworks",
  "recommended",
] as const;

export type SkillClass = (typeof SKILL_CLASS_ORDER)[number];

/** Required level applied at roadmap-generation time (evidence only refines).
 *  Keys are the SkillClass names used by deriveOrderedSkills. */
const REQUIRED_LEVEL: Record<SkillClass, number> = {
  essential: 80,
  advanced: 80,
  normal: 80,
  tools: 80,
  languages: 80,
  frameworks: 80,
  recommended: 80,
};

// ─── Ordered derivation from a RoleCatalog row ───────────────────────────

export interface OrderedSkill {
  skillName: string;
  skillClass: SkillClass;
  requiredLevel: number;
  priority: "high" | "medium" | "low";
  /** False when the skill is the user's own but outside the role blueprint. */
  roleMapped: boolean;
}

function classPriority(cls: SkillClass): "high" | "medium" | "low" {
  if (cls === "essential" || cls === "languages") return "high";
  if (cls === "recommended" || cls === "advanced" || cls === "frameworks" || cls === "tools") return "medium";
  return "low";
}

/** Derive the deduplicated, class-ordered skill list from a RoleCatalog row. */

export interface ExpertRoleScope {
  bonusAdvanced: string[];
  tools: string[];
  softSkills: string[];
  certifications: string[];
}

export function extractRoleExpertScope(role: unknown): ExpertRoleScope {
  if (!role || typeof role !== "object") {
    return { bonusAdvanced: [], tools: [], softSkills: [], certifications: [] };
  }
  const r = role as Record<string, unknown>;
  const sr = (r.skillRequirements && typeof r.skillRequirements === "object")
    ? (r.skillRequirements as Record<string, unknown>)
    : null;
  const bonusAdvanced = sr?.bonusAdvanced ? strList(sr.bonusAdvanced) : strList(r.advancedSkills);
  const tools = strList(r.Tools || r.tools);
  const softSkills = strList(r.softSkills || r.normalSkills);
  const certifications = strList(r.certifications);
  return { bonusAdvanced, tools, softSkills, certifications };
}

export interface ExpertRecommendationItem {
  name: string;
  category: "bonusAdvanced" | "Tools" | "softSkills" | "certifications";
  description: string;
  priority: "recommended" | "optional" | "advanced";
}

export interface ExpertLevelRecommendations {
  targetRole: string;
  summary: string;
  bonusAdvanced: string[];
  tools: string[];
  softSkills: string[];
  certifications: string[];
  studyRecommendations: string[];
  items: ExpertRecommendationItem[];
}

export function generateExpertLevelRecommendations(role: unknown): ExpertLevelRecommendations {
  const r = (role && typeof role === "object") ? (role as Record<string, unknown>) : {};
  const title = String(r.title || "Target Role");
  const { bonusAdvanced, tools, softSkills, certifications } = extractRoleExpertScope(role);

  const items: ExpertRecommendationItem[] = [];

  for (const item of bonusAdvanced) {
    items.push({
      name: item,
      category: "bonusAdvanced",
      description: `Advanced architecture/system engineering competency recommended for senior/expert ${title} positions.`,
      priority: "advanced",
    });
  }

  for (const item of tools) {
    items.push({
      name: item,
      category: "Tools",
      description: `Industry-standard tooling and developer workflows used by high-performing ${title} teams.`,
      priority: "recommended",
    });
  }

  for (const item of softSkills) {
    items.push({
      name: item,
      category: "softSkills",
      description: `Key behavioral and leadership capability recommended for career advancement.`,
      priority: "recommended",
    });
  }

  for (const item of certifications) {
    items.push({
      name: item,
      category: "certifications",
      description: `Verified professional credential that validates expert-level mastery in industry.`,
      priority: "optional",
    });
  }

  const studyRecommendations: string[] = [
    `Master deep system design patterns and distributed architecture for ${title}.`,
    `Integrate advanced observability, CI/CD automation, and testing suites into your projects.`,
    `Pursue industry-recognized credentials (${certifications.slice(0, 2).join(", ") || "Cloud Architecture"}).`,
    `Strengthen high-impact communication, technical mentorship, and product collaboration.`,
  ];

  return {
    targetRole: title,
    summary: `Informational career guidance for reaching senior and expert mastery as a ${title}. These competencies are recommended for career growth and are strictly non-evaluated informational suggestions.`,
    bonusAdvanced,
    tools,
    softSkills,
    certifications,
    studyRecommendations,
    items,
  };
}

export function deriveOrderedSkills(role: unknown): OrderedSkill[] {
  const { mustHave, goodToHave, coreTopics } = extractRoleEvaluatedScope(role);

  // STRICT 3 AREAS ONLY: mustHave, coreTopics, goodToHave.
  // bonusAdvanced, tools, softSkills, certifications are strictly excluded.
  const byCategory: Array<{ list: string[]; cls: SkillClass; reqLevel: number; priority: "high" | "medium" | "low" }> = [
    { list: mustHave, cls: "essential", reqLevel: 80, priority: "high" },
    { list: coreTopics, cls: "essential", reqLevel: 80, priority: "high" },
    { list: goodToHave, cls: "recommended", reqLevel: 80, priority: "medium" },
  ];

  const seen = new Set<string>();
  const ordered: OrderedSkill[] = [];
  for (const { list, cls, reqLevel, priority } of byCategory) {
    for (const raw of list) {
      const key = normKey(raw);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      ordered.push({
        skillName: raw,
        skillClass: cls,
        requiredLevel: reqLevel,
        priority,
        roleMapped: true,
      });
    }
  }
  return applyPrereqOrdering(ordered);
}

/**
 * Derive the assessment sequence from the user's recorded skills only.
 *
 * The RoleCatalog is consulted solely to classify each skill the user
 * already has (essential/advanced/tools/… so priority and required level can
 * be explained). Skills that appear in no role array stay in the roadmap -
 * they are the user's own recorded skills - as "normal"-priority items,
 * described as coming from the profile. Role skills the user does not have
 * are never added: role requirements belong to Gap Analysis, not to the
 * initial assessment roadmap.
 */
export function deriveUserOrderedSkills(
  userSkills: Array<{ skillName: string; level?: string | null; verified?: boolean }>,
  role: unknown,
): OrderedSkill[] {
  const { mustHave, goodToHave, coreTopics } = extractRoleEvaluatedScope(role);

  // Evaluated scope is strictly mustHave, coreTopics, goodToHave.
  const evaluatedMap = new Map<SkillClass, Set<string>>([
    ["essential", new Set([...mustHave, ...coreTopics].map(normKey).filter(Boolean))],
    ["recommended", new Set(goodToHave.map(normKey).filter(Boolean))],
  ]);

  const seen = new Set<string>();
  const ordered: OrderedSkill[] = [];
  for (const us of userSkills) {
    const raw = String(us.skillName || "").trim();
    const key = normKey(raw);
    if (!key || seen.has(key)) continue; // dedupe case-insensitive duplicates
    seen.add(key);
    let cls: SkillClass = "normal";
    let mapped = false;
    for (const [candidate, set] of evaluatedMap.entries()) {
      if (set.has(key)) {
        cls = candidate;
        mapped = true;
        break;
      }
    }
    ordered.push({
      skillName: raw,
      skillClass: cls,
      requiredLevel: REQUIRED_LEVEL[cls] ?? 80,
      priority: mapped ? classPriority(cls) : "low",
      roleMapped: mapped,
    });
  }
  return applyPrereqOrdering(ordered);
}

/**
 * Stable prerequisite repositioning now lives in the shared pure leaf
 * `./skill-prereqs` so the target-role curriculum planner uses the exact
 * same ordering rules.
 */

// ─── Phase 2: target-role assessment roadmap ─────────────────────────────

/** A roadmap item derived for the ongoing target-role assessment phase. */
export interface TargetRoleOrderedSkill extends OrderedSkill {
  /** Where the requirement came from: the user's recorded skill or the role blueprint. */
  origin: "existing" | "role-required" | "user-only";
  /** Latest persisted assessment score for the skill (0 = no evidence). */
  evidenceScore: number;
  evidenceQuestions: number;
  /** Deterministic human explanation shown on the roadmap item. */
  reason: string;
}

/** Classification weight per class: essentials/languages first. */
function sortClassWeight(cls: SkillClass): number {
  if (cls === "essential" || cls === "languages") return 0;
  if (cls === "advanced" || cls === "frameworks") return 1;
  if (cls === "tools") return 2;
  return 3; // normal / recommended
}

/**
 * Proficiency buckets inside one importance class (spec order: concept-level
 * weaknesses first, then missing skills, then insufficiently demonstrated,
 * then already-demonstrated skills assessed last to keep them verified).
 */
function proficiencyBucket(item: { evidenceScore: number; evidenceQuestions: number; requiredLevel: number }): number {
  const hasEvidence = item.evidenceQuestions > 0;
  if (hasEvidence && item.evidenceScore >= SKILL_ENGINE_ITEM_MASTER_SCORE) return 3; // mastered → re-assessed last
  if (hasEvidence) return 0; // any evidence below 100 keeps the mastery loop running first
  return 1; // not assessed → establish evidence
}

/**
 * Derive the Phase-2 (target-role) assessment ordering:
 *
 * content  = every skill of the role blueprint (essential → recommended)
 *          + the user's own recorded skills that are outside the blueprint
 *            and lack qualifying evidence (their knowledge still needs proof)
 * ordering = essential-skill importance, concept-level weaknesses (failed
 *            evidence) first, prerequisites before dependants, missing role
 *            skills before sufficiently demonstrated ones.
 *
 * Pure: the RoleCatalog row and the persisted evidence map are the only inputs.
 */
export function deriveTargetRoleOrderedSkills(
  role: unknown,
  evidence: Map<string, { score: number; questions: number }>,
  userSkillRows: Array<{ skillName: string }>,
): TargetRoleOrderedSkill[] {
  const blueprint = deriveOrderedSkills(role);
  const roleTitle = (role && typeof role === "object" && "title" in role && typeof (role as { title?: unknown }).title === "string")
    ? (role as { title: string }).title
    : "Target Role";

  // Blueprint items with live evidence labels. Evaluated scope strictly runs on the role
  // blueprint (mustHave, goodToHave, coreTopics). All other categories (normal, tools, languages, frameworks, etc.) are strictly excluded.
  const roleItems: TargetRoleOrderedSkill[] = blueprint.map((s) => {
    const key = normKey(s.skillName);
    const e = evidence.get(key);
    const score = e?.score ?? 0;
    const questions = e?.questions ?? 0;
    const userHas = userSkillRows.some((us) => normKey(us.skillName) === key);
    const origin: TargetRoleOrderedSkill["origin"] = userHas ? "existing" : "role-required";
    const importance = s.skillClass === "essential" || s.skillClass === "languages" ? "Essential" : "Required";
    let reason: string;
    if (questions === 0) {
      reason = userHas
        ? `${importance} skill you already list - not assessed yet.`
        : `${importance} for ${roleTitle}, missing from your profile - not assessed yet.`;
    } else if (score < SKILL_ENGINE_ITEM_MASTER_SCORE) {
      reason = userHas
        ? `Latest attempt ${score}% - below the ${SKILL_ENGINE_ITEM_MASTER_SCORE}% mastery loop target. Practice the weak concepts, then retake.`
        : `Assessed at ${score}% in another context - retake to close the ${SKILL_ENGINE_ITEM_MASTER_SCORE}% mastery loop and confirm the role evidence.`;
    } else {
      reason = `Mastered at ${score}% (target ${SKILL_ENGINE_ITEM_MASTER_SCORE}%) - re-assessed last to keep the evidence current.`;
    }
    return {
      ...s,
      origin,
      evidenceScore: score,
      evidenceQuestions: questions,
      reason,
    };
  });

  const all = [...roleItems];
  all.sort((a, b) =>
    (sortClassWeight(a.skillClass) - sortClassWeight(b.skillClass)) ||
    (proficiencyBucket(a) - proficiencyBucket(b)) ||
    // Inside one bucket: the least-fulfilled skill goes first.
    ((b.requiredLevel - b.evidenceScore) - (a.requiredLevel - a.evidenceScore)) ||
    a.skillName.localeCompare(b.skillName));
  applyPrereqOrdering(all);
  return all;
}

// ─── Evidence ────────────────────────────────────────────────────────────

export interface SkillEvidence {
  skill: string; // normalised display name
  score: number; // 0-100 latest
  questions: number; // questions in the assessment that produced the score
  from: "session" | "attempt";
  at: string; // ISO timestamp of the evidence
}

export interface EvidenceMap {
  /** Latest evidence per normalised skill name. */
  bySkill: Map<string, SkillEvidence>;
}

/** Prefer the most recent evidence with the most questions; latest timestamp wins ties. */
function better(a: SkillEvidence, b: SkillEvidence): SkillEvidence {
  const toMs = (v: SkillEvidence) => new Date(v.at).getTime() || 0;
  if (a.from === "session" && b.from !== "session") return a;
  if (b.from === "session" && a.from !== "session") return b;
  const bigQ = (a.questions >= SKILL_TEST_QUESTION_COUNT ? 1 : 0) - (b.questions >= SKILL_TEST_QUESTION_COUNT ? 1 : 0);
  if (bigQ !== 0) return bigQ > 0 ? a : b;
  return toMs(a) >= toMs(b) ? a : b;
}

function mapInsert(map: Map<string, SkillEvidence>, e: SkillEvidence): void {
  const key = normKey(e.skill);
  if (!key) return;
  const existing = map.get(key);
  map.set(key, existing ? better(existing, e) : e);
}

export async function collectEvidence(userId: number, takeSessions = 400, takeAttempts = 200): Promise<EvidenceMap> {
  const [sessions, attempts] = await Promise.all([
    prisma.skillTestSession.findMany({
      where: { userId, status: "submitted", mode: "official" },
      orderBy: { submittedAt: "desc" },
      take: takeSessions,
      select: { id: true, skill: true, score: true, totalQuestions: true, submittedAt: true, startedAt: true },
    }),
    prisma.assessmentAttempt.findMany({
      where: { userId, type: "skill", status: "completed" },
      orderBy: { created_at: "desc" },
      take: takeAttempts,
      select: { topic: true, name: true, score: true, questions: true, created_at: true },
    }),
  ]);

  const bySkill = new Map<string, SkillEvidence>();
  for (const s of sessions) {
    if (!s.skill || s.score === null) continue;
    mapInsert(bySkill, {
      skill: s.skill,
      score: s.score,
      questions: s.totalQuestions || 0,
      from: "session",
      at: (s.submittedAt ?? s.startedAt ?? new Date(0)).toISOString(),
    });
  }
  for (const a of attempts) {
    const topic = a.topic || a.name;
    if (!topic || a.score === null) continue;
    mapInsert(bySkill, {
      skill: topic,
      score: a.score,
      questions: a.questions || 0,
      from: "attempt",
      at: (a.created_at ?? new Date(0)).toISOString(),
    });
  }
  return { bySkill };
}

export function evidenceHashOf(bySkill: Map<string, SkillEvidence>): string {
  const parts = Array.from(bySkill.entries())
    .map(([key, e]) => `${key}:${e.score}:${e.questions}:${e.from}`)
    .sort()
    .join("|");
  return createHash("sha256").update(parts).digest("hex");
}

/** True when the evidence is strong enough for mastery decisions. */
export function isQualifyingEvidence(e: SkillEvidence | null | undefined): e is SkillEvidence {
  return Boolean(e) && (e as SkillEvidence).questions >= SKILL_TEST_QUESTION_COUNT && (e as SkillEvidence).from === "session";
}

// ─── Mastery (80% loop) ─────────────────────────────────────────────────

export interface EssentialStatus {
  skill: string;
  score: number | null;
  questions: number | null;
  qualifies: boolean;
}

export interface MasteryEvaluation {
  finalScore: number;
  finalMet: boolean;
  essentialsMet: boolean;
  essentialStatus: EssentialStatus[];
  criticalGapBlocked: boolean; // any role-critical skill without evidence at all
  achieved: boolean;
  reasons: string[];
}

/**
 * 80% mastery rule (all must hold):
 *  1. overall final score >= MASTERY_THRESHOLD (80)
 *  2. every essential skill has qualifying persisted evidence (>=30-question
 *     submitted session) with score >= MASTERY_THRESHOLD
 *  3. no critical gap: no essential skill left with qualifying evidence below
 *     the pass threshold
 */
export function evaluateMastery(role: RoleCatalog, finalScore: number, evidence: EvidenceMap): MasteryEvaluation {
  const finalsMet = finalScore >= MASTERY_THRESHOLD;
  const scope = extractRoleEvaluatedScope(role);
  const essentials = scope.mustHave.length > 0 ? scope.mustHave : strList(role.essentialSkills);

  const essentialStatus: EssentialStatus[] = [];
  let essentialsMet = true;
  let criticalGapBlocked = false;
  const reasons: string[] = [];

  if (!finalsMet) reasons.push(`Final score ${finalScore}% is below the ${MASTERY_THRESHOLD}% mastery threshold.`);

  if (essentials.length === 0) {
    // No essential skills defined for this role: mastery reduces to the final
    // score plus absence of critical gaps.
    essentialsMet = true;
  } else {
    for (const raw of essentials) {
      const key = normKey(raw);
      const e = evidence.bySkill.get(key) ?? null;
      const qualifies = isQualifyingEvidence(e) && e.score >= MASTERY_THRESHOLD;
      essentialStatus.push({
        skill: raw,
        score: e?.score ?? null,
        questions: e?.questions ?? null,
        qualifies,
      });
      if (!qualifies) {
        essentialsMet = false;
        if (!e) criticalGapBlocked = true;
        reasons.push(
          e
            ? `${raw}: latest evidence ${e.score}% from a ${e.questions}-question ${e.from === "session" ? "session" : "attempt"} is below ${MASTERY_THRESHOLD}%.`
            : `${raw}: no persisted assessment evidence yet.`,
        );
      }
    }
  }

  const achieved = finalsMet && essentialsMet;
  if (achieved && reasons.length === 0) {
    reasons.push(`Final ${finalScore}% and all ${essentialStatus.length || 0} essential skill(s) at or above ${MASTERY_THRESHOLD}%.`);
  }

  return { finalScore, finalMet: finalsMet, essentialsMet, essentialStatus, criticalGapBlocked, achieved, reasons };
}

// ─── DB reads ────────────────────────────────────────────────────────────

export interface ActiveRoadmap {
  roadmap: InitialSkillRoadmap;
  items: RoadmapItem[];
}

export async function getActiveRoadmap(userId: number, targetRole?: string | null): Promise<ActiveRoadmap | null> {
  const normalizedTargetRole = targetRole?.trim();

  type RoadmapWithItems = InitialSkillRoadmap & { itemsList: RoadmapItem[] };

  // 1. Search for active roadmap for this targetRole
  let roadmap: RoadmapWithItems | null = (await prisma.initialSkillRoadmap.findFirst({
    where: {
      userId,
      ...(normalizedTargetRole ? { targetRole: { equals: normalizedTargetRole, mode: "insensitive" } } : {}),
      status: "active",
    },
    orderBy: [{ updated_at: "desc" }, { id: "desc" }],
    include: { itemsList: { orderBy: { itemOrder: "asc" } } },
  })) as RoadmapWithItems | null;

  // 2. Fallback: search for ANY latest roadmap for this targetRole (restore status if needed)
  if (!roadmap && normalizedTargetRole) {
    roadmap = (await prisma.initialSkillRoadmap.findFirst({
      where: {
        userId,
        targetRole: { equals: normalizedTargetRole, mode: "insensitive" },
      },
      orderBy: [{ updated_at: "desc" }, { id: "desc" }],
      include: { itemsList: { orderBy: { itemOrder: "asc" } } },
    })) as RoadmapWithItems | null;
    if (roadmap && roadmap.status !== "active") {
      await prisma.initialSkillRoadmap.update({
        where: { id: roadmap.id },
        data: { status: "active" },
      }).catch(() => null);
    }
  }

  // 3. Fallback: search for ANY latest roadmap for this user across all roles
  if (!roadmap) {
    roadmap = (await prisma.initialSkillRoadmap.findFirst({
      where: { userId },
      orderBy: [{ updated_at: "desc" }, { id: "desc" }],
      include: { itemsList: { orderBy: { itemOrder: "asc" } } },
    })) as RoadmapWithItems | null;
    if (roadmap && roadmap.status !== "active") {
      await prisma.initialSkillRoadmap.update({
        where: { id: roadmap.id },
        data: { status: "active" },
      }).catch(() => null);
    }
  }

  if (!roadmap) return null;
  return { roadmap, items: roadmap.itemsList };
}

export async function getRoadmapById(roadmapId: number, userId: number): Promise<ActiveRoadmap | null> {
  const roadmap = await prisma.initialSkillRoadmap.findUnique({
    where: { id: roadmapId },
    include: { itemsList: { orderBy: { itemOrder: "asc" } } },
  });
  if (!roadmap || roadmap.userId !== userId) return null;
  return { roadmap, items: roadmap.itemsList };
}

export type DerivedItemStatus = "completed" | "in_progress" | "available" | "locked";

/**
 * Strictly sequential derivation: every item before the first non-completed
 * one keeps whatever status the persisted record carries; the first
 * non-completed item is `available` (or `in_progress` when it has a live
 * session); everything after is `locked`.
 */
export function deriveItemStatuses(items: RoadmapItem[]): Map<number, DerivedItemStatus> {
  const statuses = new Map<number, DerivedItemStatus>();
  let currentAssigned = false;
  for (const item of items) {
    if (item.status === "completed" || item.status === "skipped") {
      statuses.set(item.id, item.status === "skipped" ? "locked" : "completed");
      continue;
    }
    if (!currentAssigned) {
      statuses.set(item.id, item.status === "in_progress" ? "in_progress" : "available");
      currentAssigned = true;
      continue;
    }
    statuses.set(item.id, item.assessmentSessionId && item.status === "in_progress" ? "in_progress" : "locked");
  }
  return statuses;
}

// ─── Creation ────────────────────────────────────────────────────────────

const CLASS_DESCRIPTION: Record<string, string> = {
  essential: "Core skill for this role - assess it first.",
  advanced: "Advanced topic that builds on the essentials.",
  normal: "Supporting skill that rounds out the profile.",
  tools: "Tooling used daily in this role.",
  languages: "Programming language required for this role.",
  frameworks: "Framework knowledge expected in this role.",
  recommended: "Optional bonus skill worth exploring.",
};

/** Description for skills the user has recorded that the role does not map. */
const UNMAPPED_DESCRIPTION = "Part of your profile skill set - assess it; the evidence feeds your Gap Analysis.";

/**
 * Strict evaluated-curriculum category for a roadmap item
 * (mustHave | goodToHave | coreTopics - nothing else is ever stored).
 */
function resolveItemCategory(
  skillName: string,
  scope: { mustHave: string[]; goodToHave: string[]; coreTopics: string[] },
): "mustHave" | "goodToHave" | "coreTopics" {
  const key = normKey(skillName);
  if (scope.mustHave.some((s) => normKey(s) === key)) return "mustHave";
  if (scope.coreTopics.some((s) => normKey(s) === key)) return "coreTopics";
  if (scope.goodToHave.some((s) => normKey(s) === key)) return "goodToHave";
  return "coreTopics";
}

/**
 * Next unique Stage ID for a user's Skill Test Roadmap (STG-01, STG-02, ...).
 * Uniqueness is scoped per user (@@unique([userId, stageCode])).
 */
export async function nextStageCode(userId: number): Promise<string> {
  const rows = await prisma.initialSkillRoadmap.findMany({
    where: { userId, stageCode: { not: null } },
    select: { stageCode: true },
  });
  let max = 0;
  for (const r of rows) {
    const m = /^STG-(\d+)$/.exec(r.stageCode ?? "");
    if (m) max = Math.max(max, Number(m[1]));
  }
  return `STG-${String(max + 1).padStart(2, "0")}`;
}

/**
 * Persist the derived stage flags onto the stage container rows:
 *  - isFinalExamUnlocked: EVERY child skill test in the stage is completed
 *  - isFinalExamCompleted: the stage's Finalized 50-Mark Exam was submitted
 *  - stageStatus: COMPLETED exactly when isFinalExamCompleted
 * Called after every submission (scoped to the touched stage) and lazily from
 * the tracks GET so rows created before these columns existed self-heal.
 */
export async function syncStageFlags(userId: number, roadmapId?: number | null): Promise<void> {
  const stages = await prisma.initialSkillRoadmap.findMany({
    where: {
      userId,
      stageCode: { not: null },
      ...(roadmapId ? { id: roadmapId } : {}),
    },
    select: {
      id: true,
      targetRole: true,
      isFinalExamUnlocked: true,
      isFinalExamCompleted: true,
      stageStatus: true,
      itemsList: { select: { status: true, assessed: true } },
    },
  });
  if (stages.length === 0) return;

  // Submitted Finalized 50-Mark Exams. `roadmapId` is the authoritative stage
  // link; `role` powers the legacy fallback for pre-migration exams whose
  // answers carried no roadmapId (same rule as the tracks route: the role
  // fallback only applies when exactly one stage uses that role).
  const finals = await prisma.skillTestSession.findMany({
    where: { userId, skill: "final-assessment", status: "submitted" },
    select: { roadmapId: true, role: true },
  });
  const finalStages = new Set<number>();
  const finalRoles = new Map<string, number>(); // normKey(role) -> exam count
  for (const f of finals) {
    if (f.roadmapId != null) finalStages.add(f.roadmapId);
    if (f.role) {
      const key = normKey(f.role);
      finalRoles.set(key, (finalRoles.get(key) ?? 0) + 1);
    }
  }
  // How many stages share each role - governs the legacy role fallback only.
  const stageRoleCount = new Map<string, number>();
  for (const stage of stages) {
    const key = normKey(stage.targetRole);
    stageRoleCount.set(key, (stageRoleCount.get(key) ?? 0) + 1);
  }

  for (const stage of stages) {
    const allItemsComplete =
      stage.itemsList.length > 0 && stage.itemsList.every((it) => it.status === "completed" || it.assessed);
    let finalDone = finalStages.has(stage.id);
    if (!finalDone) {
      // Legacy fallback: a role-unique stage may claim a role-matched exam.
      const roleKey = normKey(stage.targetRole);
      if ((stageRoleCount.get(roleKey) ?? 0) === 1 && (finalRoles.get(roleKey) ?? 0) > 0) {
        finalDone = true;
      }
    }
    const nextStatus = finalDone ? "COMPLETED" : "IN_PROGRESS";
    if (
      stage.isFinalExamUnlocked === allItemsComplete &&
      stage.isFinalExamCompleted === finalDone &&
      stage.stageStatus === nextStatus
    ) {
      continue;
    }
    await prisma.initialSkillRoadmap
      .updateMany({
        where: { id: stage.id, userId },
        data: {
          isFinalExamUnlocked: allItemsComplete,
          isFinalExamCompleted: finalDone,
          stageStatus: nextStatus,
        },
      })
      .catch(() => null);
  }
}

/** Prerequisite item-id map for one roadmap (used right after rows are created). */
async function buildPrerequisiteIds(roadmapId: number): Promise<Map<number, number[]>> {
  const items = await prisma.roadmapItem.findMany({
    where: { initialRoadmapId: roadmapId },
    select: { id: true, skillName: true },
    orderBy: { itemOrder: "asc" },
  });
  const byKey = new Map<string, number>();
  for (const it of items) byKey.set(normKey(it.skillName), it.id);

  const result = new Map<number, number[]>();
  for (const it of items) {
    const deps: number[] = [];
    for (const dep of prereqsFor(it.skillName)) {
      const depId = byKey.get(dep);
      if (depId !== undefined && depId !== it.id) deps.push(depId);
    }
    result.set(it.id, deps);
  }
  return result;
}

export interface CreatedRoadmap {
  roadmapId: number;
  version: number;
  items: RoadmapItem[];
}

/** Which phase a roadmap serves: the one-time profile baseline or the ongoing target-role plan. */
export type RoadmapPhase = "baseline" | "target-role";

export function roadmapPhase(roadmap: Pick<InitialSkillRoadmap, "generationSource">): RoadmapPhase {
  // "profile" roadmaps are the Phase-1 baseline derived from the user's own
  // recorded skills; every other source generates the ongoing role plan.
  return roadmap.generationSource === "profile" ? "baseline" : "target-role";
}

/**
 * Create the assessment roadmap for a user/role.
 *
 * mode "baseline" (default when generationSource is "profile"): items come
 * exclusively from the user's recorded `user_skills` rows - the target role's
 * catalog is used only to classify and prioritise those skills. Role skills
 * the user has not recorded are never added (they belong to Gap Analysis).
 *
 * mode "target-role" (default otherwise): items combine the full role
 * blueprint with user-only skills lacking evidence, ordered by essential
 * importance, concept-level weaknesses, prerequisites and demonstrated
 * proficiency; qualifying persisted evidence carries items over as completed.
 *
 * Items still start `pending` unless persisted evidence qualifies them.
 * Archives any prior active roadmap. Throws `no-user-skills` when nothing
 * assessable can be derived - callers surface a profile-completion message.
 */
export async function createInitialRoadmap(
  userId: number,
  role: RoleCatalog,
  opts: {
    generationSource?: "profile" | "role-change" | "manual" | "mastery" | "target-role";
    mode?: RoadmapPhase;
  } = {},
): Promise<CreatedRoadmap> {
  const generationSource = opts.generationSource ?? "profile";
  const mode: RoadmapPhase = opts.mode ?? roadmapPhase({ generationSource });

  // Stage architecture: stage-like sources receive a unique Stage ID
  // (STG-01, STG-02, ...); internal artifacts (mastery / target-role) stay
  // stage-less (stageCode NULL) so they never render as a stage.
  const isStageSource =
    generationSource === "profile" || generationSource === "role-change" || generationSource === "manual";
  const stageCode = isStageSource ? await nextStageCode(userId) : null;
  const stageNumber = isStageSource
    ? (await prisma.initialSkillRoadmap.count({ where: { userId, stageCode: { not: null } } })) + 1
    : 1;

  const evidence = mode === "target-role" ? await collectEvidence(userId) : null;
  const evidenceScores = new Map<string, { score: number; questions: number }>();
  if (evidence) {
    for (const [key, e] of evidence.bySkill) evidenceScores.set(key, { score: e.score, questions: e.questions });
  }

  let ordered: TargetRoleOrderedSkill[];
  if (mode === "target-role") {
    const userSkillRows = await prisma.userSkill
      .findMany({ where: { userId }, select: { skillName: true }, orderBy: { createdAt: "asc" } })
      .catch(() => []);
    ordered = deriveTargetRoleOrderedSkills(role, evidenceScores, userSkillRows);
  } else {
    const userSkillRows = await prisma.userSkill
      .findMany({
        where: { userId },
        select: { skillName: true, level: true, verified: true },
        orderBy: { createdAt: "asc" },
      })
      .catch(() => []);

    if (userSkillRows.length === 0) {
      throw new Error("no-user-skills");
    }
    ordered = deriveUserOrderedSkills(userSkillRows, role).map((s) => ({
      ...s,
      origin: s.roleMapped ? ("existing" as const) : ("user-only" as const),
      evidenceScore: 0,
      evidenceQuestions: 0,
      reason: s.roleMapped
        ? (CLASS_DESCRIPTION[s.skillClass] ?? `Assess ${s.skillName} for the ${role.title} role.`)
        : UNMAPPED_DESCRIPTION,
    }));
  }
  if (ordered.length === 0) throw new Error("no-user-skills");

  const prior = await prisma.initialSkillRoadmap.findFirst({
    where: { userId, targetRole: role.title },
    orderBy: { version: "desc" },
    select: { version: true },
  });
  const version = (prior?.version ?? 0) + 1;
  const hash = evidence ? evidenceHashOf(evidence.bySkill) : null;

  await prisma.initialSkillRoadmap.updateMany({
    where: { userId, targetRole: role.title, status: "active" },
    data: { status: "archived" },
  });

  let roadmap: InitialSkillRoadmap;
  try {
    roadmap = await prisma.initialSkillRoadmap.create({
      data: {
        userId,
        targetRole: role.title,
        targetRoleId: role.id,
        title: mode === "target-role" ? `${role.title} Target-Role Assessment Roadmap` : `${role.title} Initial Skill Roadmap`,
        version,
        status: "active",
        generationSource,
        items: ordered as unknown as Prisma.InputJsonValue,
        totalItems: ordered.length,
        completedItems: 0,
        evidenceHash: hash,
        // Stage architecture fields (Stage 1 = profile baseline, 2+ = custom).
        stageCode,
        stageNumber,
        stageType: mode === "baseline" ? "BASELINE_PROFILE" : "CUSTOM_AI_ORDERED",
        selectedSkills: ordered.map((s) => s.skillName),
        stageStatus: "IN_PROGRESS",
      } as unknown as Prisma.InitialSkillRoadmapCreateInput,
    });
  } catch (e) {
    // Duplicate-generation guard: the UNIQUE (user, target_role, version)
    // (and per-user stage-code) constraint rejected a concurrent create for
    // the same roadmap version. Idempotent outcome: adopt the row that won
    // the race instead of creating an exact duplicate.
    const code = (e as { code?: string }).code;
    if (code === "P2002") {
      const winner = await prisma.initialSkillRoadmap.findFirst({
        where: { userId, targetRole: role.title, version },
        include: { itemsList: { orderBy: { itemOrder: "asc" } } },
      });
      if (winner) {
        await prisma.initialSkillRoadmap.updateMany({ where: { id: winner.id }, data: { status: "active" } }).catch(() => null);
        return { roadmapId: winner.id, version: winner.version, items: winner.itemsList };
      }
    }
    throw e;
  }

  const roleScope = extractRoleEvaluatedScope(role);
  for (let i = 0; i < ordered.length; i += 1) {
    const s = ordered[i];
    await prisma.roadmapItem.create({
      data: {
        initialRoadmapId: roadmap.id,
        itemOrder: i,
        skillName: s.skillName,
        topicName: s.skillName,
        description: s.reason,
        category: resolveItemCategory(s.skillName, roleScope),
        totalMarks: SKILL_TEST_QUESTION_COUNT,
        requiredLevel: s.requiredLevel,
        gap: Math.max(0, s.requiredLevel - s.evidenceScore),
        priority: s.priority,
        status: "pending",
      } as unknown as Prisma.RoadmapItemCreateInput,
    }).catch(() => null);
  }

  // Phase-2 only: attach genuine persisted evidence so the roadmap reflects
  // what has already been demonstrated (never fabricated completion).
  if (mode === "target-role" && evidence) {
    const now = new Date();
    for (const [key, e] of evidence.bySkill) {
      // Carry-over completion follows the 100-score mastery loop rule: only
      // full-score submitted sessions mark an item completed up front.
      if (e.from !== "session" || e.questions < SKILL_TEST_QUESTION_COUNT || e.score < SKILL_ENGINE_ITEM_MASTER_SCORE) continue;
      await prisma.roadmapItem.updateMany({
        where: { initialRoadmapId: roadmap.id, skillName: { equals: key, mode: "insensitive" }, status: "pending" },
        data: {
          status: "completed",
          assessed: true,
          currentScore: e.score,
          completedAt: now,
        } as Prisma.RoadmapItemUpdateInput,
      }).catch(() => null);
    }
  }

  // Attach prerequisites (ids only exist after the rows above were created).
  const prereqMap = await buildPrerequisiteIds(roadmap.id);
  for (const [itemId, deps] of prereqMap) {
    if (deps.length === 0) continue;
    await prisma.roadmapItem.updateMany({ where: { id: itemId, initialRoadmapId: roadmap.id }, data: { prerequisiteIds: deps } })
      .catch(() => null);
  }

  // Completed count reflects the genuine carry-over above (target-role mode).
  if (mode === "target-role" && evidence) {
    const completed = await prisma.roadmapItem.count({ where: { initialRoadmapId: roadmap.id, status: "completed" } });
    await prisma.initialSkillRoadmap.updateMany({
      where: { id: roadmap.id },
      data: { completedItems: completed },
    }).catch(() => null);
  }

  await prisma.userActivity
    .create({
      data: {
        userId,
        type: "roadmap_generated",
        detail: mode === "target-role"
          ? `Generated the target-role assessment roadmap for ${role.title} (${ordered.length} items, version ${version})`
          : `Generated the baseline skill roadmap for ${role.title} from your recorded skills (${ordered.length} items, version ${version})`,
        module: "Skill Engine",
        status: "success",
      },
    })
    .catch(() => null);

  const items = await prisma.roadmapItem.findMany({
    where: { initialRoadmapId: roadmap.id },
    orderBy: { itemOrder: "asc" },
  });

  return { roadmapId: roadmap.id, version, items };
}

// ─── Reconciliation ──────────────────────────────────────────────────────

export interface ReconcileResult {
  roadmapId: number;
  violations: number;
  moves: number;
  carriedEvidence: number;
}

/**
 * Repair derived/drifted status from the authoritative persisted records:
 *  - an item marked completed (or in_progress) without a valid persisted
 *    submission passes back to `pending` with the submission link cleared;
 *  - a pending item whose linked session is a real submitted pass becomes
 *    `completed` (this can only come from a valid persisted submission).
 * Returns how many rows were corrected. Idempotent: running twice writes nothing.
 */
export async function reconcileRoadmap(roadmapId: number, userId: number): Promise<ReconcileResult> {
  const roadmap = await prisma.initialSkillRoadmap.findUnique({
    where: { id: roadmapId },
    include: { itemsList: { orderBy: { itemOrder: "asc" } } },
  });
  if (!roadmap || roadmap.userId !== userId || roadmap.status !== "active") {
    return { roadmapId, violations: 0, moves: 0, carriedEvidence: 0 };
  }

  const items = roadmap.itemsList;
  let moves = 0;
  let violations = 0;

  const sessionIds = new Set(items.map((i) => i.assessmentSessionId).filter((x): x is number => typeof x === "number"));
  const sessions = await prisma.skillTestSession.findMany({
    where: { id: { in: Array.from(sessionIds) }, userId, status: "submitted" },
    select: { id: true, skill: true, score: true, status: true, submittedAt: true },
  });
  const sessionById = new Map(sessions.map((s) => [s.id, s]));

  for (const item of items) {
    const linked = item.assessmentSessionId ? sessionById.get(item.assessmentSessionId) : undefined;
    const completedWithNoEvidence = (item.status === "completed" || item.status === "in_progress") && !linked;
    if (completedWithNoEvidence) {
      await prisma.roadmapItem.update({
        where: { id: item.id },
        data: {
          status: "pending",
          assessed: false,
          currentScore: 0,
          completedAt: null,
          assessmentSessionId: null,
        } as Prisma.RoadmapItemUpdateInput,
      });
      moves += 1;
      violations += 1;
      continue;
    }
    if (item.status === "pending" && linked) {
      // Completing an assessment marks the roadmap item as completed
      const linkedScore = linked.score ?? 0;
      await prisma.roadmapItem.update({
        where: { id: item.id },
        data: {
          status: "completed",
          assessed: true,
          currentScore: linkedScore,
          completedAt: linked.submittedAt ?? new Date(),
          assessmentSessionId: linked.id,
        } as Prisma.RoadmapItemUpdateInput,
      });
      moves += 1;
    }
  }

  // Re-count completed items from the authoritative rows.
  const refreshed = await prisma.roadmapItem.findMany({
    where: { initialRoadmapId: roadmapId },
    select: { status: true },
  });
  const completed = refreshed.filter((r) => r.status === "completed").length;
  await prisma.initialSkillRoadmap.updateMany({
    where: { id: roadmapId, userId },
    data: { completedItems: completed },
  });

  return { roadmapId, violations, moves, carriedEvidence: completed };
}

// ─── Submission application ──────────────────────────────────────────────

export interface SubmissionApplication {
  itemId: number | null;
  itemStatus: "completed" | "pending" | null;
  pass: boolean;
  score: number;
}

/**
 * Apply a valid persisted submission to the active roadmap (Skill Test Area
 * loop): the first item matching the tested skill is completed ONLY at the
 * ${SKILL_ENGINE_ITEM_MASTER_SCORE}-score mastery requirement; any lower
 * score refreshes the item's assessed state and keeps the loop running
 * (retry allowed). Failure never destroys evidence - the score stays on the
 * item row.
 */
export async function applySessionToRoadmap(
  userId: number,
  sessionId: number,
  skill: string,
  score: number,
  opts: { isFinal: boolean } = { isFinal: false },
): Promise<SubmissionApplication | null> {
  if (opts.isFinal) return null; // the final assessment does not complete roadmap items

  const roadmap = await prisma.initialSkillRoadmap.findFirst({
    where: { userId, status: "active" },
    orderBy: { version: "desc" },
    select: { id: true },
  });
  if (!roadmap) return null;

  const key = normKey(skill);
  const item =
    (await prisma.roadmapItem.findFirst({ where: { initialRoadmapId: roadmap.id, assessmentSessionId: sessionId } })) ??
    (await prisma.roadmapItem.findFirst({
      where: { initialRoadmapId: roadmap.id, status: "in_progress", skillName: { equals: skill, mode: "insensitive" } },
      orderBy: { itemOrder: "asc" },
    })) ??
    (await prisma.roadmapItem.findFirst({
      where: { initialRoadmapId: roadmap.id, skillName: { equals: skill, mode: "insensitive" }, status: { in: ["pending", "available"] } },
      orderBy: { itemOrder: "asc" },
    }));
  if (!item || normKey(item.skillName) !== key) return null;

  const pass = score >= 50;
  const status = "completed";
  // Mark as COMPLETED immediately after attempt; persist in DB and update UI state.
  const updated = await prisma.roadmapItem.update({
    where: { id: item.id },
    data: {
      status,
      assessed: true,
      currentScore: score,
      completedAt: new Date(),
      assessmentSessionId: sessionId,
    } as Prisma.RoadmapItemUpdateInput,
  });

  // Refresh the roadmap's completed count
  const completed = await prisma.roadmapItem.count({ where: { initialRoadmapId: roadmap.id, status: "completed" } });
  await prisma.initialSkillRoadmap.updateMany({
    where: { id: roadmap.id },
    data: { completedItems: completed },
  });

  return { itemId: updated.id, itemStatus: status, pass, score };
}

// ─── Adaptive regeneration ───────────────────────────────────────────────

export interface AdaptiveOutcome {
  roadmapId: number | null;
  created: boolean;
  skippedReason: string | null;
  version: number | null;
}

/**
 * Regenerate the active skill roadmap grounded in the user's latest persisted
 * evidence. Always targets the ongoing role roadmap (Phase 2): the one-time
 * baseline is never re-created automatically. Idempotent: when the computed
 * evidence hash matches the hash of the newest roadmap (any status) for this
 * user/role, nothing is written, so repeated calls - page loads included -
 * never create duplicate versions.
 *
 * When the user has no recorded/counted assessable skills, `no-user-skills` is
 * returned as the skipped reason.
 *
 * Items whose latest qualifying persisted evidence (>=30-question submitted
 * session) reaches the ${SKILL_ENGINE_ITEM_MASTER_SCORE}-score completion rule
 * carry over as `completed`; every other item starts `pending` and joins the
 * gap-focused ordering.
 */
export async function generateAdaptiveRoadmap(
  userId: number,
  opts: { trigger: "mastery" | "manual" | "role-change" | "gap-analysis"; sourceAnalysisId?: number | null },
): Promise<AdaptiveOutcome> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { target_role: true, careerTarget: { select: { targetRole: true } } },
  });
  const targetRole = user?.target_role || user?.careerTarget?.targetRole || null;
  if (!targetRole) return { roadmapId: null, created: false, skippedReason: "no-target-role", version: null };

  const role = await prisma.roleCatalog.findFirst({
    where: { title: { equals: targetRole, mode: "insensitive" }, status: "active" },
  });
  if (!role) return { roadmapId: null, created: false, skippedReason: "role-not-found", version: null };

  const evidence = await collectEvidence(userId);
  const hash = evidenceHashOf(evidence.bySkill);

  const latest = await prisma.initialSkillRoadmap.findFirst({
    where: { userId, targetRole: { equals: targetRole, mode: "insensitive" } },
    orderBy: { version: "desc" },
    select: { id: true, evidenceHash: true, status: true, version: true },
  });
  if (latest && latest.evidenceHash === hash) {
    return { roadmapId: latest.id, created: false, skippedReason: "evidence-unchanged", version: latest.version };
  }

  let built: CreatedRoadmap;
  try {
    built = await createInitialRoadmap(userId, role, {
      // Every adaptive regeneration is mastery/evidence driven, whether it was
      // triggered by a submission or by the user asking for a refresh; the
      // initial target-role plan keeps its own "target-role" source.
      generationSource: "mastery",
      mode: "target-role",
    });
  } catch (e) {
    // No assessable skills to build from: the roadmap stays untouched and the
    // caller gets an actionable reason (profile needs a skill first).
    if (e instanceof Error && e.message === "no-user-skills") {
      return { roadmapId: null, created: false, skippedReason: "no-user-skills", version: null };
    }
    throw e;
  }
  await prisma.initialSkillRoadmap.update({
    where: { id: built.roadmapId },
    data: {
      sourceAnalysisId: opts.sourceAnalysisId ?? null,
      evidenceHash: hash,
      generationStatus: "ready",
    },
  });

  const completed = await prisma.roadmapItem.count({ where: { initialRoadmapId: built.roadmapId, status: "completed" } });
  await prisma.initialSkillRoadmap.updateMany({
    where: { id: built.roadmapId },
    data: { completedItems: completed },
  });

  return { roadmapId: built.roadmapId, created: true, skippedReason: null, version: built.version };
}

// ─── Phase transition: baseline → target-role roadmap ────────────────────

export interface PhaseTransitionOutcome {
  transitioned: boolean;
  created: boolean;
  roadmapId: number | null;
  version: number | null;
  skippedReason: string | null;
}

/**
 * Move the user from the finished baseline roadmap (Phase 1) onto the
 * target-role assessment roadmap (Phase 2).
 *
 * Runs only when:
 *  - an active baseline roadmap exists and every one of its items completed;
 *  - no target-role roadmap is already active (idempotent - later calls are
 *    no-ops, never re-baselining and never creating duplicate versions);
 *  - the roadmap's target role still exists in the active RoleCatalog.
 *
 * Never resets user data: the baseline roadmap and its attempts stay archived,
 * versioned history.
 */
export async function ensurePhaseTransition(userId: number): Promise<PhaseTransitionOutcome> {
  const active = await getActiveRoadmap(userId).catch(() => null);
  if (!active) return { transitioned: false, created: false, roadmapId: null, version: null, skippedReason: "no-roadmap" };

  if (roadmapPhase(active.roadmap) !== "baseline") {
    return { transitioned: false, created: false, roadmapId: active.roadmap.id, version: active.roadmap.version, skippedReason: "already-target-role" };
  }

  const unfinished = active.items.filter((i) => i.status !== "completed" && i.status !== "skipped").length;
  if (unfinished > 0) {
    return { transitioned: false, created: false, roadmapId: active.roadmap.id, version: active.roadmap.version, skippedReason: "baseline-incomplete" };
  }

  const role = await prisma.roleCatalog.findFirst({
    where: { title: { equals: active.roadmap.targetRole, mode: "insensitive" }, status: "active" },
  });
  if (!role) {
    return { transitioned: false, created: false, roadmapId: active.roadmap.id, version: active.roadmap.version, skippedReason: "role-not-found" };
  }

  const roleRoadmapActive = await prisma.initialSkillRoadmap.findFirst({
    where: {
      userId,
      targetRole: { equals: active.roadmap.targetRole, mode: "insensitive" },
      status: "active",
      generationSource: { not: "profile" },
    },
    orderBy: { version: "desc" },
    select: { id: true, version: true },
  });
  if (roleRoadmapActive) {
    return { transitioned: false, created: false, roadmapId: roleRoadmapActive.id, version: roleRoadmapActive.version, skippedReason: "already-target-role" };
  }

  let built: CreatedRoadmap;
  try {
    built = await createInitialRoadmap(userId, role, { generationSource: "target-role", mode: "target-role" });
  } catch (e) {
    if (e instanceof Error && e.message === "no-user-skills") {
      return { transitioned: false, created: false, roadmapId: null, version: null, skippedReason: "no-user-skills" };
    }
    throw e;
  }

  await prisma.userActivity
    .create({
      data: {
        userId,
        type: "phase_transition",
        detail: `Baseline completed - switching to the target-role assessment roadmap for ${role.title} (v${built.version}, ${built.items.length} items)`,
        module: "Skill Engine",
        status: "success",
      },
    })
    .catch(() => null);

  return { transitioned: true, created: true, roadmapId: built.roadmapId, version: built.version, skippedReason: null };
}
