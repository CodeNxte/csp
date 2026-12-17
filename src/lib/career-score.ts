import { prisma } from "./db";
import { buildPillarDiagnostics, computeCareerScore } from "./career-score-math";
import { CONSISTENCY_BASELINE } from "./consistency";

export async function getOrInitializePerformance(userId: number) {
  let perf = await prisma.userPerformance.findUnique({ where: { userId } });
  if (!perf) {
    perf = await prisma.userPerformance.create({
      data: {
        userId,
        overallScore: 0,
        skillScore: 0,
        resumeScore: 0,
        voiceScore: 0,
        interviewScore: 0,
        aptitudeScore: 0,
        consistencyScore: CONSISTENCY_BASELINE,
        highestConsistencyRate: CONSISTENCY_BASELINE,
      },
    });
  }

  const history = await prisma.userStatsHistory.findMany({
    where: { userId },
    orderBy: { updatedAt: "asc" },
    take: 12,
  });

  const pAny = perf as unknown as {
    resumeScore?: number;
    atsScore?: number;
    voiceScore?: number;
    interviewScore?: number;
    communicationScore?: number;
    skillScore?: number;
    aptitudeScore?: number;
  };
  const skillScore = Number(pAny.skillScore ?? 0);
  const atsScore = Number(pAny.atsScore ?? pAny.resumeScore ?? 0);
  const communicationScore = Number(
    pAny.communicationScore ?? (pAny.voiceScore || pAny.interviewScore || 0),
  );
  const aptitudeScore = Number(pAny.aptitudeScore ?? 0);

  const diagnostics = buildPillarDiagnostics({
    skillScore,
    atsScore,
    communicationScore,
    aptitudeScore,
  });

  return {
    ...perf,
    skillScore,
    atsScore,
    resumeScore: atsScore,
    communicationScore,
    aptitudeScore,
    careerScore: diagnostics.overallScore,
    overallScore: diagnostics.overallScore,
    status: diagnostics.status,
    pillars: diagnostics.pillars,
    highestLeverage: diagnostics.highestLeverage,
    strengths: diagnostics.strengths,
    focusAreas: diagnostics.focusAreas,
    history: history.map((h) => {
      const hAny = h as unknown as {
        updatedAt?: Date;
        recordedAt?: Date;
        overallScore?: number;
        skillScore?: number;
        atsScore?: number;
        communicationScore?: number;
        aptitudeScore?: number;
        newConsistency?: number;
      };
      const dt = hAny.updatedAt ?? hAny.recordedAt ?? new Date();
      return {
        date: dt instanceof Date ? dt.toISOString() : String(dt),
        overallScore: Number(hAny.overallScore ?? diagnostics.overallScore),
        skillScore: Number(hAny.skillScore ?? skillScore),
        atsScore: Number(hAny.atsScore ?? atsScore),
        communicationScore: Number(hAny.communicationScore ?? communicationScore),
        aptitudeScore: Number(hAny.aptitudeScore ?? aptitudeScore),
        consistencyScore: Number(hAny.newConsistency ?? perf.consistencyScore),
      };
    }),
  };
}

export async function recalculateAndPersistCareerScore(userId: number) {
  const [roadmaps, atsAttempts, voiceList, mockList, aptAttempts, existing] = await Promise.all([
    prisma.initialSkillRoadmap.findMany({ where: { userId } }).catch(() => []),
    prisma.assessmentAttempt.findMany({ where: { userId, type: "ats" }, orderBy: { score: "desc" }, take: 5 }).catch(() => []),
    prisma.voiceSession.findMany({ where: { userId }, take: 10 }).catch(() => []),
    prisma.mockInterview.findMany({ where: { userId }, take: 10 }).catch(() => []),
    prisma.assessmentAttempt.findMany({ where: { userId, type: "aptitude", status: "completed" }, take: 15 }).catch(() => []),
    prisma.userPerformance.findUnique({ where: { userId } }).catch(() => null),
  ]);

  const roadmapIds = roadmaps.map((r) => r.id);
  const roadmapItems = roadmapIds.length
    ? await prisma.roadmapItem.findMany({ where: { initialRoadmapId: { in: roadmapIds } } }).catch(() => [])
    : [];

  const itemScores: number[] = [];
  for (const item of roadmapItems as Array<{ currentScore?: number }>) {
    if (Number(item.currentScore || 0) > 0) itemScores.push(Number(item.currentScore));
  }
  const skillScore = itemScores.length
    ? Math.round(itemScores.reduce((a, b) => a + b, 0) / itemScores.length)
    : existing?.skillScore ?? 0;

  const atsScore = atsAttempts.length
    ? Math.max(...atsAttempts.map((a) => Number((a as { score?: number }).score || 0)))
    : existing?.resumeScore ?? 0;

  const commScores = [
    ...voiceList.map((v) => Number((v as { overallScore?: number }).overallScore || 0)),
    ...mockList.map((m) => Number((m as { communicationScore?: number; overallScore?: number }).communicationScore || (m as { overallScore?: number }).overallScore || 0)),
  ].filter((n) => n > 0);
  const communicationScore = commScores.length
    ? Math.round(commScores.reduce((a, b) => a + b, 0) / commScores.length)
    : (existing?.voiceScore || existing?.interviewScore || 0);

  const aptScores = aptAttempts.map((a) => Number((a as { accuracy?: number; score?: number }).accuracy || (a as { score?: number }).score || 0)).filter((n) => n > 0);
  const aptitudeScore = aptScores.length
    ? Math.round(aptScores.reduce((a, b) => a + b, 0) / aptScores.length)
    : existing?.aptitudeScore ?? 0;

  const overallScore = computeCareerScore({
    skillScore,
    atsScore,
    communicationScore,
    aptitudeScore,
  });

  await prisma.userPerformance.upsert({
    where: { userId },
    update: {
      overallScore,
      skillScore,
      resumeScore: atsScore,
      voiceScore: communicationScore,
      interviewScore: communicationScore,
      aptitudeScore,
    },
    create: {
      userId,
      overallScore,
      skillScore,
      resumeScore: atsScore,
      voiceScore: communicationScore,
      interviewScore: communicationScore,
      aptitudeScore,
      consistencyScore: existing?.consistencyScore ?? CONSISTENCY_BASELINE,
      highestConsistencyRate: existing?.highestConsistencyRate ?? CONSISTENCY_BASELINE,
    },
  });

  return getOrInitializePerformance(userId);
}
