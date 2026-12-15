import "server-only";

import { prisma } from "@/lib/db";
import { SKILL_TEST_PASS_THRESHOLD } from "@/lib/testConfig";
import { collectEvidence, normKey, strList, extractRoleEvaluatedScope, extractRoleExpertScope, type EvidenceMap } from "@/lib/skill-roadmap";

export interface RoleMatch {
  title: string;
  category: string;
  isTargetRole: boolean;
  matchScore: number; // 0-100
  matchedSkills: Array<{ skill: string; evidenceScore: number; questions: number }>;
  essentialCount: number;
  matchedEssentialCount: number;
  evidenceSource: "session" | "attempt" | null;
}

function demonstratedSkills(evidence: EvidenceMap): Map<string, DemonstratedSkill> {
  const out = new Map<string, DemonstratedSkill>();
  for (const [key, e] of evidence.bySkill) {
    if (e.score < SKILL_TEST_PASS_THRESHOLD) continue;
    out.set(key, { display: e.skill, score: e.score, questions: e.questions, from: e.from });
  }
  return out;
}

type DemonstratedSkill = { display: string; score: number; questions: number; from: "session" | "attempt" };

function roleOverlap(
  role: Record<string, unknown>,
  demonstrated: Map<string, DemonstratedSkill>,
): {
  matchScore: number;
  matchedSkills: RoleMatch["matchedSkills"];
  essentialCount: number;
  matchedEssentialCount: number;
} {
  const evaluated = extractRoleEvaluatedScope(role);
  const expert = extractRoleExpertScope(role);

  const essentials = evaluated.mustHave.length > 0 ? evaluated.mustHave : strList(role.essentialSkills);
  const advanced = evaluated.goodToHave.length > 0 || evaluated.coreTopics.length > 0
    ? [...evaluated.goodToHave, ...evaluated.coreTopics]
    : [...strList(role.advancedSkills), ...strList(role.languages)];
  const other = expert.tools.length > 0 || expert.softSkills.length > 0 || expert.bonusAdvanced.length > 0
    ? [...expert.tools, ...expert.softSkills, ...expert.bonusAdvanced]
    : [...strList(role.normalSkills), ...strList(role.tools), ...strList(role.frameworks)];

  const essentialSet = new Set(essentials.map(normKey));
  const advancedSet = new Set(advanced.map(normKey));
  const otherSet = new Set(other.map(normKey));

  const essentialCount = essentialSet.size;

  let score = 0;
  const matchedSkills: RoleMatch["matchedSkills"] = [];
  let matchedEssentialCount = 0;

  for (const [key, ev] of demonstrated) {
    if (essentialSet.has(key)) {
      score += 5;
      matchedEssentialCount += 1;
      matchedSkills.push({ skill: ev.display, evidenceScore: ev.score, questions: ev.questions });
    } else if (advancedSet.has(key)) {
      score += 3;
      matchedSkills.push({ skill: ev.display, evidenceScore: ev.score, questions: ev.questions });
    } else if (otherSet.has(key)) {
      score += 1;
      matchedSkills.push({ skill: ev.display, evidenceScore: ev.score, questions: ev.questions });
    }
  }

  return { matchScore: Math.min(100, score * 2), matchedSkills, essentialCount, matchedEssentialCount };
}

/**
 * Rank the roles that the user's persisted assessment evidence genuinely
 * matches. A non-target role appears only when it overlaps at least one
 * demonstrated ESSENTIAL skill (score >= pass threshold from a persisted
 * session/attempt) - normal/tools overlap alone does not qualify, so the
 * list never degenerates into "every role in the database". The configured
 * target role is always first even with no overlap.
 */
export async function computeRoleMatches(userId: number, targetRole: string | null): Promise<RoleMatch[]> {
  const [roles, evidence, user] = await Promise.all([
    prisma.roleCatalog.findMany({
      where: { status: "active" },
      select: {
        title: true,
        category: true,
        skillRequirements: true,
        coreTopics: true,
        essentialSkills: true,
        advancedSkills: true,
        normalSkills: true,
        tools: true,
        languages: true,
        frameworks: true,
      },
    }),
    collectEvidence(userId),
    prisma.user.findUnique({ where: { id: userId }, select: { target_role: true, careerTarget: { select: { targetRole: true } } } }),
  ]);

  const resolvedTarget =
    (targetRole || user?.target_role || user?.careerTarget?.targetRole || "").trim();
  const targetKey = normKey(resolvedTarget);
  const demonstrated = demonstratedSkills(evidence);

  const matches: RoleMatch[] = [];
  const seenTitles = new Set<string>();

  for (const role of roles) {
    const key = normKey(role.title);
    if (!key || seenTitles.has(key)) continue;
    seenTitles.add(key);
    const isTarget = key === targetKey && targetKey !== "";
    const overlap = roleOverlap(role, demonstrated);
    // Genuine matching requires demonstrated evidence in at least one of the
    // role's ESSENTIAL skills; weak normal/tools overlap alone is noise and
    // must not flood the match list.
    if (!isTarget && overlap.matchedEssentialCount === 0) continue;
    matches.push({
      title: role.title,
      category: role.category,
      isTargetRole: isTarget,
      matchScore: overlap.matchScore,
      matchedSkills: overlap.matchedSkills,
      essentialCount: overlap.essentialCount,
      matchedEssentialCount: overlap.matchedEssentialCount,
      evidenceSource: overlap.matchedSkills[0]?.evidenceScore !== undefined ? (demonstrated.get(normKey(overlap.matchedSkills[0].skill))?.from ?? null) : null,
    });
  }

  matches.sort((a, b) => {
    if (a.isTargetRole !== b.isTargetRole) return a.isTargetRole ? -1 : 1;
    return b.matchScore - a.matchScore;
  });

  return matches;
}
