import "server-only";

import { prisma } from "@/server/db";
import type { Prisma, RoleCatalog } from "@prisma/client";
import { MASTERY_THRESHOLD, SKILL_TEST_PASS_THRESHOLD } from "@/lib/testConfig";
import { gapBucket } from "@/lib/gap-buckets";
import { normKey, strList } from "@/lib/normalization";
import { extractRoleEvaluatedScope } from "@/lib/skill-roadmap";
import type { ConceptAnalysis, ConceptBucket, ConceptFocusItem, SkillConceptReport } from "@/lib/concept-eval";

export { normKey, strList };

export interface GapAnalysisPerf {
  skill: string;
  overallScore: number;
  totalQuestions: number;
  correct: number;
  level: string;
}

export interface SkillScoreAcc {
  correct: number;
  total: number;
  basic: number;
  advanced: number;
  intermediate: number;
  basicCorrect: number;
  intermediateCorrect: number;
  advancedCorrect: number;
}

function requiredLevelFor(source: string): number {
  if (source === "essential" || source === "language") return 80;
  if (source === "advanced" || source === "framework") return 70;
  if (source === "tool") return 55;
  if (source === "general") return 60;
  return 50;
}

export interface DeterministicGapResult {
  items: Array<Record<string, unknown>>;
  summary: string;
  overallReadiness: number;
}

/** Explicit requirement status of a target-role gap item (B-form). The three
 *  states are mutually exclusive; an untested skill is never a failure. */
export type TargetRoleGapStatus = "not_assessed" | "needs_improvement" | "demonstrated";

function targetRoleStatus(assessed: boolean, currentScore: number, requiredLevel: number): TargetRoleGapStatus {
  if (!assessed) return "not_assessed";
  return currentScore >= requiredLevel ? "demonstrated" : "needs_improvement";
}

/**
 * Deterministic, evidence-first gap analysis scaffold. Scores come from the
 * server-side scoring pipeline; the AI can only add explanatory text, never
 * override the numbers.
 *
 * After an individual test only the tested skill receives live evidence; the
 * other role rows stay "not assessed yet" until their session results exist
 * (from this or earlier persisted submissions carried via `existingScores`).
 */
export function buildDeterministicGapAnalysis(
  role: Pick<RoleCatalog, "skillRequirements" | "essentialSkills" | "recommendedSkills" | "coreTopics">,
  targetRole: string,
  skillPerformance: GapAnalysisPerf[],
  existingScores: Map<string, number>,
  isFinal: boolean,
): DeterministicGapResult {
  const seen = new Set<string>();
  const items: Array<Record<string, unknown>> = [];

  const addSkill = (list: string[], source: string) => {
    const requiredLevel = requiredLevelFor(source);
    for (const s of strList(list)) {
      const key = normKey(s);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const perf = skillPerformance.find((sp) => normKey(sp.skill) === key);
      const prior = existingScores.get(key);
      const currentScore = perf ? perf.overallScore : prior ?? 0;
      const assessed = Boolean(perf) || prior !== undefined;
      const gap = Math.max(0, requiredLevel - currentScore);
      const level =
        currentScore === 0
          ? "not assessed"
          : currentScore < 25
            ? "needs improvement"
            : currentScore < SKILL_TEST_PASS_THRESHOLD
              ? "weak"
              : currentScore < 75
                ? "developing"
                : currentScore < MASTERY_THRESHOLD
                  ? "strong"
                  : "mastered";
      const priority = gap >= 30 ? "high" : gap >= 15 ? "medium" : gap > 0 ? "low" : "none";
      items.push({
        skill: s,
        source,
        currentScore,
        requiredLevel,
        gap,
        level,
        priority,
        assessed: assessed,
        // Three-band deterministic bucket (see gapBucket): consumes include the
        // roadmap regenerator (critical gaps first) and the UI chips.
        bucket: gapBucket(currentScore, assessed),
        testScore: perf?.overallScore ?? null,
        // Explicit, mutually-exclusive requirement state (B-form):
        status: targetRoleStatus(assessed, currentScore, requiredLevel),
        evidence: {
          origin: perf ? "this test" : prior !== undefined ? "earlier persisted assessment" : "none",
          score: currentScore,
          questions: perf?.totalQuestions ?? null,
        },
      });
    }
  };

  const scope = extractRoleEvaluatedScope(role);
  addSkill(scope.mustHave, "essential");
  addSkill(scope.coreTopics, "essential");
  addSkill(scope.goodToHave, "recommended");
  // Scope is strictly the evaluated three areas (mustHave / goodToHave /
  // coreTopics). The extractor maps pre-redesign essentialSkills /
  // recommendedSkills columns onto mustHave / goodToHave, so legacy rows keep
  // their evaluated coverage; every other category (advanced, normal, tools,
  // languages, frameworks) is out of scope by design and never becomes a gap
  // item. An all-empty scope yields zero items and 0% readiness.

  items.sort((a, b) => {
    const w = { high: 0, medium: 1, low: 2, none: 3 };
    return ((w[a.priority as keyof typeof w] ?? 2) - (w[b.priority as keyof typeof w] ?? 2)) ||
      ((b.gap as number) - (a.gap as number));
  });

  const gapsCount = items.filter((i) => (i.gap as number) > 0).length;
  const metCount = items.length - gapsCount;
  const overallReadiness = items.length > 0 ? Math.round((metCount / items.length) * 100) : 0;

  const assessedNow = skillPerformance.map((sp) => `${sp.skill} (${sp.overallScore}%)`).join(", ");
  const summary = isFinal
    ? `Final assessment complete for ${targetRole}: readiness ${overallReadiness}%. ${gapsCount} of ${items.length} role skills still show gaps.`
    : `You assessed ${skillPerformance.length} skill(s) - ${assessedNow || "none"}. ${gapsCount} of ${items.length} role requirements still show gaps for ${targetRole}.`;

  return { items, summary, overallReadiness };
}

// ─── A-form: concept-level gaps inside the user's existing skills ─────────

/** One existing-skill concept gap (A-form), built only from real answers. */
export interface ExistingSkillGap {
  skill: string;
  overallScore: number;
  totalQuestions: number;
  correct: number;
  conceptCount: number;
  unmappedCount: number;
  strongConcepts: string[];
  weakConcepts: string[];
  needsPracticeConcepts: string[];
  insufficientConcepts: string[];
  concepts: ConceptBucket[];
  focusPlan: ConceptFocusItem[];
  /** Deterministic summary of what to improve and why (cite-the-answer text). */
  summary: string;
}

/**
 * A-form gap rows: concepts inside skills the user already has in their
 * profile. Evidence = the user's own submitted answers. No target-role data
 * mixes in here.
 */
export function buildExistingSkillConceptGaps(analysis: ConceptAnalysis): ExistingSkillGap[] {
  return analysis.skills.map((report: SkillConceptReport) => {
    const weakDetail = report.concepts
      .filter((c) => c.status === "weak")
      .slice(0, 3)
      .map((c) => {
        const m = c.mistakes[0];
        const answerText = m
          ? m.userAnswer
            ? ` answered "${m.userAnswer}"`
            : " left a question unanswered"
          : "";
        return `${c.concept} (${answerText ? answerText : `${c.wrong} wrong of ${c.total}`})`;
      });
    const parts: string[] = [
      `You scored ${report.overallScore}% across ${report.totalQuestions} ${report.skill} question(s) covering ${report.conceptCount} concept bucket(s).`,
    ];
    if (report.strongConcepts.length > 0) parts.push(`Strengths: ${report.strongConcepts.join(", ")}.`);
    if (weakDetail.length > 0) parts.push(`Weak spots the test exposed: ${weakDetail.join("; ")}.`);
    if (report.needsPracticeConcepts.length > 0) parts.push(`Needs more practice: ${report.needsPracticeConcepts.join(", ")}.`);
    if (report.insufficientConcepts.length > 0) {
      parts.push(`Not enough questions covered ${report.insufficientConcepts.join(", ")} yet - no conclusion is drawn there.`);
    }
    if (report.unmappedCount > 0) {
      parts.push(`${report.unmappedCount} question(s) had no valid concept mapping and are recorded as unmapped for review.`);
    }
    const firstFocus = report.focusPlan[0];
    if (firstFocus) parts.push(`Focus first: ${firstFocus.concept} - ${firstFocus.reason}`);

    return {
      skill: report.skill,
      overallScore: report.overallScore,
      totalQuestions: report.totalQuestions,
      correct: report.correct,
      conceptCount: report.conceptCount,
      unmappedCount: report.unmappedCount,
      strongConcepts: report.strongConcepts,
      weakConcepts: report.weakConcepts,
      needsPracticeConcepts: report.needsPracticeConcepts,
      insufficientConcepts: report.insufficientConcepts,
      concepts: report.concepts,
      focusPlan: report.focusPlan,
      summary: parts.join(" "),
    };
  });
}

/** Cross-skill focus plan: weak first (wrong desc), then needs-practice, then
 *  insufficient-evidence buckets - capped for prompt/UI size. */
export function mergeFocusPlans(gaps: ExistingSkillGap[], limit = 10): ConceptFocusItem[] {
  const all = gaps.flatMap((g) => g.focusPlan);
  const weight = (s: string) => (s === "weak" ? 0 : s === "needs-practice" ? 1 : 2);
  all.sort((a, b) =>
    (weight(a.status) - weight(b.status)) ||
    (b.wrong - a.wrong) ||
    (a.score - b.score) ||
    a.concept.localeCompare(b.concept) ||
    a.skill.localeCompare(b.skill));
  return all.slice(0, limit).map((f, i) => ({ ...f, priority: i + 1 }));
}

// ─── AI recommendations (evidence-validated; never score-producing) ───────

export interface AIConceptRecommendation {
  skill: string;
  concept: string;
  whyNeedsAttention: string;
  whatToFocusOn: string;
  howToDemonstrateImprovement: string;
}

/**
 * Ask the approved AI service for written recommendations from the concept
 * evidence. The response is schema-validated AND id-validated: every
 * (skill, concept) pair must match a concept that exists in the deterministic
 * analysis. The AI never produces scores, marks or proficiency numbers -
 * invalid or missing output falls through to `null` and the deterministic
 * focus plan stays authoritative.
 */
export async function aiConceptRecommendations(params: {
  targetRole: string;
  focusPlan: ConceptFocusItem[];
  skills: Array<{ skill: string; overallScore: number }>;
  existingGaps: Array<{ skill: string; weakConcepts: string[]; insufficientConcepts: string[] }>;
  isFinal: boolean;
}): Promise<{ recommendations: AIConceptRecommendation[]; usedAI: boolean }> {
  const validPairs = new Set<string>();
  for (const g of params.existingGaps) {
    const sKey = normKey(g.skill);
    for (const c of [...g.weakConcepts, ...g.insufficientConcepts]) {
      validPairs.add(`${sKey}::${normKey(c)}`);
    }
  }
  if (validPairs.size === 0) return { recommendations: [], usedAI: false };

  try {
    const { generateJson, puterConfigured } = await import("@/lib/ai/puter");
    const { WHITELIST_MODELS } = await import("@/lib/puter-ai-router");
    if (!puterConfigured()) return { recommendations: [], usedAI: false };

    const payload = {
      targetRole: params.targetRole,
      isFinal: params.isFinal,
      skills: params.skills,
      focusPlan: params.focusPlan.map((f) => ({
        skill: f.skill,
        concept: f.concept,
        status: f.status,
        wrong: f.wrong,
        score: f.score,
      })),
      gaps: params.existingGaps.map((g) => ({ skill: g.skill, weakConcepts: g.weakConcepts, insufficientConcepts: g.insufficientConcepts })),
    };

    const out = await generateJson<{ recommendations?: unknown }>(
      [
        {
          text: `You are a technical coach. The user completed ${params.isFinal ? "the final assessment" : "a skill assessment"} toward the role "${params.targetRole}".
Here is the deterministic evidence (concept-level correct/incorrect counts from their answers):
${JSON.stringify(payload)}

Write recommendations ONLY for concepts that appear in the evidence (skill+concept pairs above).
Return ONLY a JSON object shaped:
{"recommendations":[{"skill":"<exact skill name>","concept":"<exact concept name>","whyNeedsAttention":"1-2 sentences citing the weak evidence","whatToFocusOn":"what exactly to study in that concept","howToDemonstrateImprovement":"what to show to prove improvement"}]}
Rules: never invent skills or concepts; never include numeric scores of your own; 2-5 recommendations ordered weakest-first.`,
        },
      ],
      {
        model: WHITELIST_MODELS.GPT_5_6_LUNA,
        temperature: 0.4,
        cacheKey: `gap-recs:${params.targetRole}:${params.isFinal ? "final" : "per-test"}:${validPairs.size}`.slice(0, 240),
        maxOutputTokens: 1200,
      },
    );

    const rawList = Array.isArray(out?.recommendations) ? out.recommendations : [];
    const recommendations: AIConceptRecommendation[] = [];
    for (const item of rawList) {
      if (!item || typeof item !== "object") continue;
      const rec = item as Record<string, unknown>;
      const skill = typeof rec.skill === "string" ? rec.skill.trim() : "";
      const concept = typeof rec.concept === "string" ? rec.concept.trim() : "";
      if (!skill || !concept) continue;
      if (!validPairs.has(`${normKey(skill)}::${normKey(concept)}`)) continue;
      recommendations.push({
        skill,
        concept,
        whyNeedsAttention: typeof rec.whyNeedsAttention === "string" ? rec.whyNeedsAttention : "",
        whatToFocusOn: typeof rec.whatToFocusOn === "string" ? rec.whatToFocusOn : "",
        howToDemonstrateImprovement: typeof rec.howToDemonstrateImprovement === "string" ? rec.howToDemonstrateImprovement : "",
      });
    }
    return { recommendations: recommendations.slice(0, 5), usedAI: recommendations.length > 0 };
  } catch {
    return { recommendations: [], usedAI: false };
  }
}

/** Optional AI commentary. Errors never block the deterministic record. */
export async function aiSummarize(params: {
  targetRole: string;
  isFinal: boolean;
  assessedCount: number;
  gapsCount: number;
  skillLine: string;
}): Promise<{ summary: string | null; usedAI: boolean }> {
  const { generateJson, puterConfigured } = await import("@/lib/ai/puter");
  const { WHITELIST_MODELS } = await import("@/lib/puter-ai-router");
  if (!puterConfigured()) return { summary: null, usedAI: false };
  try {
    const out = await generateJson<{ summary: string }>(
      [
        {
          text: params.isFinal
            ? `Return ONLY a JSON object shaped {"summary":"..."}. Write a concise (2-3 sentence) comprehensive final gap analysis summary. The user just completed the final assessment for the role "${params.targetRole}". ${params.gapsCount} of the role's skills still show gaps. Be specific and actionable.`
            : `Return ONLY a JSON object shaped {"summary":"..."}. Write a concise (2-3 sentence) analysis of this fresh test result: the user scored ${params.skillLine} for the role "${params.targetRole}". ${params.gapsCount} of ${params.assessedCount} associated skills show gaps. Focus on concrete next steps.`,
        },
      ],
      {
        model: WHITELIST_MODELS.GPT_5_4_NANO,
        temperature: 0.4,
        cacheKey: `gap-summary:${params.targetRole}:${params.isFinal ? "final" : "per-test"}:${params.skillLine}`.slice(0, 240),
        maxOutputTokens: 300,
      },
    );
    if (typeof out?.summary === "string" && out.summary.trim().length > 20) {
      return { summary: out.summary.trim(), usedAI: true };
    }
  } catch {
    /* deterministic summary remains in place */
  }
  return { summary: null, usedAI: false };
}

export interface GapSkillLine {
  skill: string;
  currentScore: number;
  requiredLevel: number;
  gap: number;
}

/** Compact skill line used as AI prompt context and stored metadata. */
export function aiSkillContext(items: Array<Record<string, unknown>>, limit = 20): GapSkillLine[] {
  return items.slice(0, limit).map((i) => ({
    skill: String(i.skill),
    currentScore: Number(i.currentScore ?? 0),
    requiredLevel: Number(i.requiredLevel ?? 50),
    gap: Number(i.gap ?? 0),
  }));
}

export interface GapAnalysisRecord {
  id: number;
  version: number;
  type: string;
  masteryStatus: string | null;
  summary: string;
}

/**
 * Persist the versioned gap analysis. Individual submissions create
 * `per_test` records; the final creates the `comprehensive` record. Prior
 * completed records of the same type are archived, never deleted.
 */
export async function persistGapAnalysis(input: {
  userId: number;
  targetRole: string;
  assessmentRef: number;
  isFinal: boolean;
  masteryStatus: string | null;
  source: string;
  overallReadiness: number;
  items: Array<Record<string, unknown>>;
  summary: string;
  skillPerformance: GapAnalysisPerf[];
  mistakes: Array<{ skill: string }>;
  roleReadiness: Record<string, unknown> | null;
  /** Deterministic three-pillar snapshots derived from the B-form items. */
  strengths?: Array<{ skill: string; score: number; status: string }>;
  weaknesses?: Array<{ skill: string; score: number; targetScore: number; weakConcepts: string[]; studySuggestion: string }>;
  missingRoleSkills?: Array<{ skill: string; category: string; priority: string; targetScore: number }>;
  existingSkillGaps?: ExistingSkillGap[];
  focusPlan?: ConceptFocusItem[];
  aiRecommendations?: AIConceptRecommendation[];
}): Promise<GapAnalysisRecord> {
  const type = input.isFinal ? "comprehensive" : "per_test";

  const allTypeVersions = await prisma.skillGapAnalysis.findMany({
    where: { userId: input.userId, targetRole: input.targetRole, type },
    orderBy: { version: "desc" },
    take: 1,
    select: { version: true },
  });
  const nextVersion = (allTypeVersions[0]?.version ?? 0) + 1;

  await prisma.skillGapAnalysis.updateMany({
    where: { userId: input.userId, targetRole: input.targetRole, type, status: "completed" },
    data: { status: "archived" },
  });

  const row = await prisma.skillGapAnalysis.create({
    data: {
      userId: input.userId,
      targetRole: input.targetRole,
      version: nextVersion,
      assessmentRef: input.assessmentRef,
      status: "completed",
      type,
      masteryStatus: input.masteryStatus,
      source: input.source,
      overallReadiness: input.overallReadiness,
      result: {
        items: input.items,
        summary: input.summary,
        skillPerformance: input.skillPerformance,
        mistakeAnalysis: input.mistakes,
        roleReadiness: input.roleReadiness,
        isFinal: input.isFinal,
        // ── Deterministic three-pillar snapshots (UI read these directly).
        strengths: input.strengths ?? [],
        weaknesses: input.weaknesses ?? [],
        missingRoleSkills: input.missingRoleSkills ?? [],
        // ── Two distinct gap families ──
        // A: concept-level gaps inside the user's existing skills.
        existingSkillGaps: input.existingSkillGaps ?? [],
        // B: target-role requirements with explicit status/evidence (also kept
        // in legacy `items` for older readers).
        targetRoleGaps: input.items.filter((i) => typeof i.status === "string"),
        // Priority-ordered cross-skill focus list (deterministic).
        focusPlan: input.focusPlan ?? [],
        // Optional AI-written recommendations, id-validated against real concepts.
        aiRecommendations: input.aiRecommendations ?? [],
      } as unknown as Prisma.InputJsonValue,
    } as unknown as Prisma.SkillGapAnalysisCreateInput,
  });

  await prisma.userActivity
    .create({
      data: {
        userId: input.userId,
        type: "gap_analysis_persisted",
        detail: `${input.isFinal ? "Comprehensive" : "Per-test"} skill gap analysis v${nextVersion} persisted for ${input.targetRole}`,
        module: "Skill Engine",
        status: "success",
      },
    })
    .catch(() => null);

  return { id: row.id, version: row.version, type, masteryStatus: row.masteryStatus, summary: input.summary };
}
