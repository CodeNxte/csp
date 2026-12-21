import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";

export const runtime = "nodejs";

/** GET /api/skill-tests/history - complete persisted submitted test history ledger. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;
  const url = new URL(req.url);
  const parsedLimit = parseInt(url.searchParams.get("limit") ?? "50", 10);
  const limit = Math.min(Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 50, 1), 100);
  const filterType = url.searchParams.get("type")?.trim().toLowerCase() || "all";
  const search = url.searchParams.get("search")?.trim().toLowerCase() || "";

  try {
    const sessions = await prisma.skillTestSession.findMany({
      where: {
        userId: session.id,
        status: "submitted",
        mode: "official",
        ...(search ? { skill: { contains: search, mode: "insensitive" } } : {}),
      },
      orderBy: { submittedAt: "desc" },
      take: limit * 2, // Take larger set to allow filter in-memory if needed
      // Lean projection: the ledger contract needs reportData/answers metadata
      // ("View Report") + ranking scalars, never the fat questionIds/deadline columns.
      select: {
        id: true,
        skill: true,
        role: true,
        difficulty: true,
        totalQuestions: true,
        status: true,
        mode: true,
        roadmapId: true,
        score: true,
        correct: true,
        wrong: true,
        unanswered: true,
        timeSpent: true,
        attemptNo: true,
        testCode: true,
        answers: true,
        reportData: true,
        xpEarned: true,
        startedAt: true,
        submittedAt: true,
        stage: { select: { stageCode: true, stageNumber: true, targetRole: true } },
      },
    });

    const entries = sessions.map((s) => {
      const meta = typeof s.answers === "object" && s.answers !== null ? (s.answers as Record<string, unknown>) : {};
      const isFinal = Boolean(meta.isFinal || s.totalQuestions === 50 || s.skill === "final-assessment" || s.skill?.toLowerCase().includes("final"));
      const isRoadmapEval = Boolean(meta.roadmapEvaluation);
      const isCustom = Boolean(meta.isCustom);
      const isRegenerated = Boolean(meta.isRegenerated);

      let derivedType = "First-Time";
      if (meta.testType && typeof meta.testType === "string") {
        derivedType = meta.testType;
      } else if (isFinal) {
        derivedType = "50-Mark Final Test";
      } else if (isRoadmapEval) {
        derivedType = "Roadmap Evaluation";
      } else if (isCustom) {
        derivedType = "Custom User Skill Test";
      } else if (isRegenerated) {
        derivedType = "Regenerated Gap Test";
      }

      const totalMarks = (typeof meta.totalMarks === "number" ? meta.totalMarks : s.totalQuestions) || 10;
      const marksObtained = (typeof meta.marksObtained === "string" ? meta.marksObtained : `${s.correct ?? 0} / ${totalMarks}`);
      const score = s.score ?? 0;
      const passStatus = (typeof meta.passStatus === "string" ? meta.passStatus : score >= 80 ? "Passed" : "Needs Practice");
      const weakTopics = Array.isArray(meta.weakTopicsIdentified)
        ? (meta.weakTopicsIdentified as string[])
        : [];

      return {
        sessionId: s.id,
        testId: s.id,
        // Unique test attempt ID (TST-000001, ...) + per-attempt counter for
        // report tracking across stages.
        testCode: s.testCode ?? `TST-${String(s.id).padStart(6, "0")}`,
        attemptNo: s.attemptNo,
        // Unique stage linkage: every attempt is tracked against its stage ID.
        stageId: s.roadmapId,
        stageCode: s.stage?.stageCode ?? null,
        stageNumber: s.stage?.stageNumber ?? null,
        status: s.status,
        // Minimalist History list row contract: title / moduleType /
        // attendedAt / score / status (detail lives in reportData).
        title: isFinal
          ? `${s.role || "Target Role"} 50-Mark Final Test`
          : `${s.skill} Skill Test`,
        moduleType: isFinal
          ? "final-exam"
          : isCustom
            ? "custom-test"
            : isRegenerated
              ? "gap-retest"
              : "skill-test",
        attendedAt: s.submittedAt ?? s.startedAt,
        skill: s.skill,
        skillName: s.skill,
        role: s.role,
        difficulty: s.difficulty,
        totalQuestions: s.totalQuestions,
        totalMarks,
        marksObtained,
        score,
        percentageScore: `${score}%`,
        passStatus,
        testType: derivedType,
        weakTopicsIdentified: weakTopics,
        // Structured report for the "View Report" detail view.
        reportData: s.reportData ?? null,
        correct: s.correct ?? 0,
        wrong: s.wrong ?? 0,
        unanswered: s.unanswered ?? 0,
        timeSpent: s.timeSpent,
        xpEarned: s.xpEarned,
        submittedAt: s.submittedAt,
        completedAt: s.submittedAt,
      };
    });

    const filtered = entries.filter((e) => {
      if (filterType === "all") return true;
      if (filterType === "final") return e.testType.includes("Final") || e.totalQuestions === 50;
      if (filterType === "gap") return e.testType.includes("Gap") || e.testType.includes("Regenerated");
      if (filterType === "custom") return e.testType.includes("Custom");
      if (filterType === "roadmap") return e.testType.includes("Roadmap");
      return true;
    }).slice(0, limit);

    return ok(filtered);
  } catch (e) {
    return prismaError(e);
  }
}
