import "server-only";

import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { buildDeterministicGapAnalysis } from "@/lib/gap-analysis";
import { normKey } from "@/lib/normalization";

export const runtime = "nodejs";

/**
 * GET /api/skill-tests/gap-analysis - persisted per-test + comprehensive
 * gap-analysis reports.
 *
 * The on-demand AI generation that used to live behind POST retired with the
 * Skill Engine domain split: every submission now runs the full auto
 * analysis server-side (concept gaps + AI recommendations inside the submit
 * route), so reports appear here the moment a test is submitted - no opt-in
 * step, no duplicate AI pass, no separate artifacts.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  try {
    const url = new URL(req.url);
    const roleParam = (url.searchParams.get("targetRole") || "").trim().slice(0, 120) || undefined;
    const perTestLimitRaw = Number(url.searchParams.get("perTestLimit") || "5");
    const perTestLimit = Number.isSafeInteger(perTestLimitRaw) && perTestLimitRaw > 0 ? Math.min(perTestLimitRaw, 20) : 5;

    const [user, latestAny] = await Promise.all([
      prisma.user.findUnique({
        where: { id: session.id },
        select: { target_role: true, careerTarget: { select: { targetRole: true } } },
      }),
      prisma.skillGapAnalysis.findFirst({
        where: { userId: session.id },
        orderBy: { generatedAt: "desc" },
        select: { targetRole: true },
      }),
    ]);
    const targetRole = roleParam || user?.target_role || latestAny?.targetRole || user?.careerTarget?.targetRole;
    if (!targetRole) {
      return ok({ targetRole: null, comprehensive: null, perTest: [], versions: [] });
    }

    const [comprehensiveRows, perTestRows, versions] = await Promise.all([
      prisma.skillGapAnalysis.findMany({
        where: {
          userId: session.id,
          targetRole: { equals: targetRole, mode: "insensitive" },
          type: "comprehensive",
          status: { in: ["completed", "archived"] },
        },
        orderBy: [{ version: "desc" }, { generatedAt: "desc" }],
        take: 1,
        select: {
          id: true,
          version: true,
          type: true,
          status: true,
          masteryStatus: true,
          source: true,
          overallReadiness: true,
          assessmentRef: true,
          generatedAt: true,
          result: true,
        },
      }),
      prisma.skillGapAnalysis.findMany({
        where: {
          userId: session.id,
          targetRole: { equals: targetRole, mode: "insensitive" },
          type: "per_test",
          status: { in: ["completed", "archived"] },
        },
        orderBy: [{ version: "desc" }, { generatedAt: "desc" }],
        take: perTestLimit,
        select: {
          id: true,
          version: true,
          type: true,
          status: true,
          masteryStatus: true,
          source: true,
          overallReadiness: true,
          assessmentRef: true,
          generatedAt: true,
          result: true,
        },
      }),
      prisma.skillGapAnalysis.findMany({
        where: {
          userId: session.id,
          targetRole: { equals: targetRole, mode: "insensitive" },
        },
        orderBy: [{ version: "desc" }, { generatedAt: "desc" }],
        take: 12,
        select: { id: true, version: true, type: true, status: true, masteryStatus: true, generatedAt: true },
      }),
    ]);

    let finalComp = comprehensiveRows;
    let finalPerTest = perTestRows;
    let finalVersions = versions;

    if (finalComp.length === 0 && finalPerTest.length === 0) {
      const anyUserReports = await prisma.skillGapAnalysis.findMany({
        where: { userId: session.id },
        orderBy: [{ version: "desc" }, { generatedAt: "desc" }],
        take: perTestLimit + 1,
        select: {
          id: true,
          version: true,
          type: true,
          status: true,
          masteryStatus: true,
          source: true,
          overallReadiness: true,
          assessmentRef: true,
          generatedAt: true,
          result: true,
        },
      });
      finalComp = anyUserReports.filter((r) => r.type === "comprehensive").slice(0, 1);
      finalPerTest = anyUserReports.filter((r) => r.type === "per_test").slice(0, perTestLimit);
      finalVersions = anyUserReports.slice(0, 12).map((r) => ({
        id: r.id,
        version: r.version,
        type: r.type,
        status: r.status,
        masteryStatus: r.masteryStatus,
        generatedAt: r.generatedAt,
      }));
    }

    // If still no reports exist, synthesize a live baseline gap report from mustHave, goodToHave, coreTopics
    if (finalComp.length === 0 && finalPerTest.length === 0 && targetRole) {
      const roleRow = await prisma.roleCatalog.findFirst({
        where: { title: { equals: targetRole, mode: "insensitive" }, status: "active" },
        select: {
          id: true,
          skillRequirements: true,
          essentialSkills: true,
          recommendedSkills: true,
          coreTopics: true,
        },
      });

      if (roleRow) {
        const submitted = await prisma.skillTestSession.findMany({
          where: { userId: session.id, status: "submitted" },
          select: { id: true, skill: true, score: true },
        });

        const existingScores = new Map<string, number>();
        for (const s of submitted) {
          if (s.skill && s.score !== null) {
            const k = normKey(s.skill);
            const prev = existingScores.get(k) ?? 0;
            if (s.score > prev) existingScores.set(k, s.score);
          }
        }

        const gapScaffold = buildDeterministicGapAnalysis(
          roleRow,
          targetRole,
          [],
          existingScores,
          false
        );

        const syntheticRow = {
          id: 0,
          version: 1,
          type: "per_test",
          status: "completed",
          masteryStatus: "not_started",
          source: "deterministic",
          overallReadiness: gapScaffold.overallReadiness,
          assessmentRef: submitted[0]?.id ? String(submitted[0].id) : null,
          generatedAt: new Date(),
          result: {
            items: gapScaffold.items,
            summary: gapScaffold.summary,
            skillPerformance: [],
            mistakeAnalysis: [],
            roleReadiness: null,
            strengths: gapScaffold.items
              .filter((i) => (i as Record<string, unknown>).status === "demonstrated")
              .map((i) => ({
                skill: (i as Record<string, unknown>).skill,
                score: (i as Record<string, unknown>).currentScore,
                status: "demonstrated",
              })),
            weaknesses: gapScaffold.items
              .filter((i) => (i as Record<string, unknown>).status === "needs_improvement")
              .map((i) => ({
                skill: (i as Record<string, unknown>).skill,
                score: (i as Record<string, unknown>).currentScore,
                targetScore: (i as Record<string, unknown>).requiredLevel,
                weakConcepts: ["Core Competency"],
                studySuggestion: `Review ${(i as Record<string, unknown>).skill} concepts`,
              })),
            missingRoleSkills: gapScaffold.items
              .filter((i) => (i as Record<string, unknown>).status === "not_assessed")
              .map((i) => ({
                skill: (i as Record<string, unknown>).skill,
                category: (i as Record<string, unknown>).source,
                priority: (i as Record<string, unknown>).priority,
                targetScore: (i as Record<string, unknown>).requiredLevel,
              })),
          },
        };

        finalPerTest = [syntheticRow as unknown as (typeof perTestRows)[0]];
      }
    }

    const serialize = (rows: Array<{
      id: number;
      version: number;
      type: string;
      status: string;
      masteryStatus: string | null;
      source: string;
      overallReadiness: number;
      assessmentRef: string | number | null;
      generatedAt: Date;
      result: unknown;
    }>) =>
      rows.map((row) => {
        const result = (typeof row.result === "object" && row.result !== null && !Array.isArray(row.result) ? row.result : {}) as Record<string, unknown>;
        return {
          id: row.id,
          version: row.version,
          type: row.type,
          status: row.status,
          masteryStatus: row.masteryStatus ?? "not_started",
          source: row.source,
          overallReadiness: row.overallReadiness,
          assessmentRef: row.assessmentRef !== null && row.assessmentRef !== undefined ? String(row.assessmentRef) : null,
          generatedAt: row.generatedAt.toISOString(),
          summary: typeof result.summary === "string" ? result.summary : "",
          strengths: Array.isArray(result.strengths) ? result.strengths : [],
          weaknesses: Array.isArray(result.weaknesses) ? result.weaknesses : [],
          missingRoleSkills: Array.isArray(result.missingRoleSkills) ? result.missingRoleSkills : [],
          items: Array.isArray(result.items) ? result.items : [],
          skillPerformance: Array.isArray(result.skillPerformance) ? result.skillPerformance : [],
          mistakeAnalysis: Array.isArray(result.mistakeAnalysis) ? result.mistakeAnalysis : [],
          roleReadiness: result.roleReadiness ?? null,
        };
      });

    return ok({
      targetRole,
      comprehensive: serialize(finalComp)[0] ?? null,
      perTest: serialize(finalPerTest),
      versions: finalVersions.map((v) => ({ ...v, generatedAt: v.generatedAt.toISOString() })),
    });
  } catch (e) {
    return prismaError(e);
  }
}
