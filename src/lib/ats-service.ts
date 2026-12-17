import { prisma } from "@/lib/db";
import { analyzeResumeText } from "@/lib/ats";
import { recalculateAndPersistCareerScore } from "@/lib/career-score";

export async function getUserResumesForSelection(userId: number) {
  const rows = await prisma.resume.findMany({
    where: { userId },
    orderBy: { updated_at: "desc" },
    select: {
      id: true,
      title: true,
      template: true,
      atsScore: true,
      updated_at: true,
      content: true,
    },
  });
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    template: r.template,
    atsScore: r.atsScore,
    updatedAt: r.updated_at.toISOString(),
  }));
}

export async function runGeneralAtsAnalysis(input: {
  userId: number;
  resumeId?: number | null;
  resumeText: string;
  fileName?: string;
}) {
  const result = analyzeResumeText(input.resumeText);

  if (input.resumeId) {
    await prisma.resume.updateMany({
      where: { id: input.resumeId, userId: input.userId },
      data: { atsScore: result.score },
    });
  }

  const attempt = await prisma.assessmentAttempt.create({
    data: {
      userId: input.userId,
      type: "ats",
      name: input.fileName || "General ATS Scan",
      topic: "general",
      score: result.score,
      accuracy: result.score,
      status: "completed",
      meta: {
        analysisType: "general",
        resumeId: input.resumeId ?? null,
        fileName: input.fileName || "resume.pdf",
        result: result as unknown as Record<string, unknown>,
      } as Record<string, unknown> as never,
    },
  });

  await recalculateAndPersistCareerScore(input.userId).catch(() => null);

  return {
    id: attempt.id,
    type: "general" as const,
    fileName: input.fileName || "resume.pdf",
    ...result,
    createdAt: attempt.created_at.toISOString(),
  };
}

export async function runRoleBasedAtsAnalysis(input: {
  userId: number;
  resumeId?: number | null;
  resumeText: string;
  fileName?: string;
  targetRole?: string;
  experienceLevel?: string;
  targetCompany?: string;
  jobDescription: string;
}) {
  const result = analyzeResumeText(input.resumeText, input.jobDescription);

  if (input.resumeId) {
    await prisma.resume.updateMany({
      where: { id: input.resumeId, userId: input.userId },
      data: { atsScore: result.score, jobDescription: input.jobDescription.slice(0, 12000) },
    });
  }

  const attempt = await prisma.assessmentAttempt.create({
    data: {
      userId: input.userId,
      type: "ats",
      name: input.targetRole ? `Role ATS: ${input.targetRole}` : input.fileName || "Role-Based ATS Scan",
      topic: "role_based",
      score: result.score,
      accuracy: result.score,
      status: "completed",
      meta: {
        analysisType: "role_based",
        resumeId: input.resumeId ?? null,
        targetRole: input.targetRole || null,
        fileName: input.fileName || "resume.pdf",
        result: result as unknown as Record<string, unknown>,
      } as Record<string, unknown> as never,
    },
  });

  await recalculateAndPersistCareerScore(input.userId).catch(() => null);

  return {
    id: attempt.id,
    type: "role_based" as const,
    targetRole: input.targetRole || null,
    fileName: input.fileName || "resume.pdf",
    ...result,
    createdAt: attempt.created_at.toISOString(),
  };
}

export async function getAtsAnalysisHistory(opts: {
  userId: number;
  type?: "general" | "role_based" | "all";
  page?: number;
  limit?: number;
}) {
  const page = Math.max(1, opts.page ?? 1);
  const limit = Math.min(50, Math.max(1, opts.limit ?? 10));
  const rows = await prisma.assessmentAttempt.findMany({
    where: {
      userId: opts.userId,
      type: "ats",
      ...(opts.type && opts.type !== "all" ? { topic: opts.type } : {}),
    },
    orderBy: { created_at: "desc" },
    skip: (page - 1) * limit,
    take: limit,
  });
  const total = await prisma.assessmentAttempt.count({
    where: {
      userId: opts.userId,
      type: "ats",
      ...(opts.type && opts.type !== "all" ? { topic: opts.type } : {}),
    },
  });

  return {
    items: rows.map((r) => {
      const meta = (r.meta ?? {}) as Record<string, unknown>;
      const result = (meta.result ?? {}) as Record<string, unknown>;
      return {
        id: r.id,
        type: r.topic === "role_based" ? "role_based" : "general",
        name: r.name,
        targetRole: (meta.targetRole as string | null) ?? null,
        fileName: (meta.fileName as string | null) ?? "resume.pdf",
        score: r.score,
        atsScore: r.score,
        matchedKeywords: Array.isArray(result.matchedKeywords) ? result.matchedKeywords : [],
        missingKeywords: Array.isArray(result.missingKeywords) ? result.missingKeywords : [],
        createdAt: r.created_at.toISOString(),
      };
    }),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export async function getAtsAnalysisById(userId: number, id: number) {
  const row = await prisma.assessmentAttempt.findFirst({
    where: { id, userId, type: "ats" },
  });
  if (!row) return null;
  const meta = (row.meta ?? {}) as Record<string, unknown>;
  const result = (meta.result ?? {}) as Record<string, unknown>;
  return {
    id: row.id,
    type: row.topic === "role_based" ? "role_based" : "general",
    name: row.name,
    targetRole: (meta.targetRole as string | null) ?? null,
    fileName: (meta.fileName as string | null) ?? "resume.pdf",
    score: row.score,
    ...result,
    createdAt: row.created_at.toISOString(),
  };
}
