import type { Prisma, PrismaClient } from "@prisma/client";

// Lazily resolved so unit tests can test pure calculation without loading 'server-only'
async function getDefaultPrisma(): Promise<PrismaClient> {
  const mod = await import("@/server/db");
  return mod.prisma;
}

/**
 * CareerSphereAI - Authoritative CareerScore Engine
 *
 * Implements the Strict 4-Pillar (50% / 50%) Formula:
 *
 * 1. Skill Score (50% weight):
 *    Direct technical MCQ assessments and validated skill demonstrations.
 *
 * 2. Core Readiness Pillars (50% combined weight - evenly averaged):
 *    - Resume ATS Score (atsScore from user's resumes)
 *    - Communication Score (AI-evaluated 3-minute speaking scenarios)
 *    - Aptitude Score (reasoning and problem-solving assessments)
 *
 * Mathematical Formula:
 * ```typescript
 * const otherThreeAverage = (resumeScore + communicationScore + aptitudeScore) / 3;
 * const overallCareerScore = Math.round((skillScore * 0.50) + (otherThreeAverage * 0.50));
 * ```
 */

export interface CareerScoreInput {
  resumes: Array<{ atsScore: number | null }>;
  attempts: Array<{
    type: string;
    score: number;
    created_at: Date | string;
    name?: string | null;
    meta?: unknown;
  }>;
  roadmaps?: Array<{ steps: unknown }>;
  user?: { streak?: number | null; xp?: bigint | number | null } | null;
  gitHub?: { readinessScore?: number | null } | null;
}

export interface BreakdownItem {
  label: string;
  score: number;
}

export interface CareerScoreCalculation {
  overallScore: number;
  skillScore: number;
  resumeScore: number;
  communicationScore: number;
  aptitudeScore: number;
  weeklyHistory: number[];
  strengths: BreakdownItem[];
  weaknesses: BreakdownItem[];
}

/** Pure domain calculation function with zero database or framework side-effects. */
export function calculateCareerScore(input: CareerScoreInput, now = new Date()): CareerScoreCalculation {
  const resumes = Array.isArray(input?.resumes) ? input.resumes : [];
  const attempts = Array.isArray(input?.attempts) ? input.attempts : [];

  // 1. Resume ATS Score: Highest ATS score across all user resumes
  const atsScores = resumes.map((r) => r.atsScore || 0).filter((s) => s > 0);
  const resumeScore = atsScores.length > 0 ? Math.max(...atsScores) : 0;

  // Helper for computing the average score for specific assessment types
  const avgOf = (types: string | string[]) => {
    const typeList = Array.isArray(types) ? types : [types];
    const filtered = attempts.filter((a) => typeList.includes(a.type));
    if (filtered.length === 0) return 0;
    return Math.round(filtered.reduce((sum, a) => sum + (Number(a.score) || 0), 0) / filtered.length);
  };

  // 2. Skill Score: Average of all Completed 50-Mark Final Test Scores
  // Strict formula: Skill Score = Sum(Completed Final Test Scores Normalized to 100) / Total Completed Final Tests
  // If no final tests have been completed yet, falls back to the average of technical skill tests.
  const finalAttempts = attempts.filter((a) => {
    if (a.type === "skill_final") return true;
    if (a.name && /final test|final assessment/i.test(a.name)) return true;
    if (typeof a.meta === "object" && a.meta !== null) {
      const m = a.meta as Record<string, unknown>;
      if (m.isFinal === true || m.testType === "50-Mark Final Test" || m.totalMarks === 50) return true;
    }
    return false;
  });

  const skillScore = finalAttempts.length > 0
    ? Math.round(finalAttempts.reduce((sum, a) => sum + (Number(a.score) || 0), 0) / finalAttempts.length)
    : avgOf("skill");

  // 3. Aptitude Score: From quantitative, logical, and verbal aptitude tests
  const aptitudeScore = avgOf("aptitude");

  // 4. Communication Score: AI Voice Practice (speaking scenarios, live voice
  //    drills) AND Virtual Face-to-Face Interview evaluations (AI + mock
  //    interviews record attempt type "interview").
  const communicationScore = avgOf([
    "speaking",
    "speaking_mock",
    "voice",
    "live_speaking",
    "interview",
  ]);

  // ── Strict 4-Pillar Weighting Formula ──────────────────────────────────────
  // 50% Skill Score + 50% Average of (Resume ATS + Communication + Aptitude)
  const otherThreeAverage = (resumeScore + communicationScore + aptitudeScore) / 3;
  const overallScore = Math.round((skillScore * 0.50) + (otherThreeAverage * 0.50));

  // The 4 authoritative pillars for breakdown cards and recommendations
  const breakdown: BreakdownItem[] = [
    { label: "Skill Score", score: skillScore },
    { label: "Resume ATS Score", score: resumeScore },
    { label: "Communication Score", score: communicationScore },
    { label: "Aptitude Score", score: aptitudeScore },
  ];

  // 12-week historical trend based on actual assessment attempts
  const weeklyHistory: number[] = Array.from({ length: 12 }, () => 0);
  for (const att of attempts) {
    const diffWeeks = Math.floor(
      (now.getTime() - new Date(att.created_at).getTime()) / (7 * 24 * 60 * 60 * 1000),
    );
    if (diffWeeks >= 0 && diffWeeks < 12) {
      const idx = 11 - diffWeeks;
      weeklyHistory[idx] = Math.max(weeklyHistory[idx], Number(att.score) || 0);
    }
  }

  return {
    overallScore,
    skillScore,
    resumeScore,
    communicationScore,
    aptitudeScore,
    weeklyHistory,
    strengths: breakdown.filter((b) => b.score >= 70),
    weaknesses: breakdown.filter((b) => b.score < 70),
  };
}

type DbClient = Pick<PrismaClient, "resume" | "assessmentAttempt" | "roadmap" | "user" | "userPerformance">;

/** Data-gathering adapter: loads user data and computes the domain calculation. */
export async function calculateCareerScoreForUser(
  userId: number,
  client?: DbClient,
  now = new Date(),
): Promise<{ calculation: CareerScoreCalculation; totalXp: number }> {
  const db = client ?? (await getDefaultPrisma());
  const [resumes, attempts, user] = await Promise.all([
    db.resume.findMany({ where: { userId }, select: { atsScore: true } }),
    db.assessmentAttempt.findMany({
      where: { userId },
      orderBy: { created_at: "desc" },
      select: {
        type: true,
        score: true,
        name: true,
        meta: true,
        created_at: true,
      },
    }),
    db.user.findUnique({ where: { id: userId }, select: { streak: true, xp: true } }),
  ]);

  const calculation = calculateCareerScore(
    {
      resumes,
      attempts,
      user,
    },
    now,
  );

  return {
    calculation,
    totalXp: Number(user?.xp ?? 0),
  };
}

/** Application Command: Recalculates and persists UserPerformance snapshot. */
export async function recalculateAndPersistCareerScore(
  userId: number,
  client?: DbClient,
  now = new Date(),
) {
  const db = client ?? (await getDefaultPrisma());
  const { calculation, totalXp } = await calculateCareerScoreForUser(userId, db, now);

  const perf = await db.userPerformance.upsert({
    where: { userId },
    create: {
      userId,
      overallScore: calculation.overallScore,
      resumeScore: calculation.resumeScore,
      skillScore: calculation.skillScore,
      aptitudeScore: calculation.aptitudeScore,
      // Map communicationScore to legacy fields for DB compatibility
      grammarScore: calculation.communicationScore,
      interviewScore: calculation.communicationScore,
      voiceScore: calculation.communicationScore,
      roadmapScore: calculation.skillScore,
      // `consistency_score` is deliberately NOT written here: it is engine-owned
      // state (src/lib/consistency.ts) updated only by the awards chokepoints,
      // and every prior recalculation snapshot clobbered it with the career
      // score, corrupting the 100%-baseline decay/recovery engine.
      weeklyHistory: calculation.weeklyHistory,
      strengths: calculation.strengths as unknown as Prisma.InputJsonValue,
      weaknesses: calculation.weaknesses as unknown as Prisma.InputJsonValue,
    },
    update: {
      overallScore: calculation.overallScore,
      resumeScore: calculation.resumeScore,
      skillScore: calculation.skillScore,
      aptitudeScore: calculation.aptitudeScore,
      // Map communicationScore to legacy fields for DB compatibility
      grammarScore: calculation.communicationScore,
      interviewScore: calculation.communicationScore,
      voiceScore: calculation.communicationScore,
      roadmapScore: calculation.skillScore,
      // `consistency_score` is deliberately NOT written here: it is engine-owned
      // state (src/lib/consistency.ts) updated only by the awards chokepoints,
      // and every prior recalculation snapshot clobbered it with the career
      // score, corrupting the 100%-baseline decay/recovery engine.
      weeklyHistory: calculation.weeklyHistory,
      strengths: calculation.strengths as unknown as Prisma.InputJsonValue,
      weaknesses: calculation.weaknesses as unknown as Prisma.InputJsonValue,
    },
  });

  // Instant event trigger: the 90+ milestone email (guarded, fire-and-forget).
  // Dynamic import keeps this module's pure-calculation import path free of
  // the mailer dependency graph.
  void import("@/lib/notification-triggers")
    .then(({ triggerCareerScoreMilestoneEmail }) =>
      triggerCareerScoreMilestoneEmail(userId, calculation.overallScore),
    )
    .catch((e) => console.error("[career-score] milestone email check failed:", e));

  return {
    ...perf,
    careerScore: calculation.overallScore,
    totalXp,
  };
}

/** Application Query: Fetches existing performance or calculates initial snapshot. */
export async function getOrInitializePerformance(
  userId: number,
  client?: DbClient,
) {
  const db = client ?? (await getDefaultPrisma());
  const [existingPerf, user, latestAttempt, latestResume] = await Promise.all([
    db.userPerformance.findUnique({
      where: { userId },
      select: {
        id: true,
        userId: true,
        overallScore: true,
        resumeScore: true,
        skillScore: true,
        aptitudeScore: true,
        // Read from legacy grammarScore field as communicationScore
        grammarScore: true,
        // Legacy communication mirrors (notification mailers read
        // voiceScore ?? grammarScore as the communication pillar).
        voiceScore: true,
        consistencyScore: true,
        weeklyHistory: true,
        strengths: true,
        weaknesses: true,
        bestStreak: true,
        dailyCompleted: true,
        lastActiveDate: true,
        created_at: true,
        updated_at: true,
      },
    }),
    db.user.findUnique({
      where: { id: userId },
      select: { xp: true, streak: true, target_role: true },
    }),
    // Freshness evidence: any assessment attempt newer than the stored snapshot
    // means the persisted scores are stale and must be recalculated in place,
    // otherwise the Career Score page would keep showing zeros (or outdated
    // numbers) no matter how many tests the user completes.
    db.assessmentAttempt.findFirst({
      where: { userId },
      orderBy: { created_at: "desc" },
      select: { created_at: true },
    }),
    // Resume ATS re-evaluations update an existing resume row in place, so the
    // resume's updated_at (not created_at) is the authoritative evidence.
    db.resume.findFirst({
      where: { userId },
      orderBy: { updated_at: "desc" },
      select: { updated_at: true },
    }),
  ]);

  let perf = existingPerf;
  if (!perf) {
    perf = await recalculateAndPersistCareerScore(userId, db);
  } else {
    const snapshotAt = perf.updated_at ? new Date(perf.updated_at).getTime() : null;
    const hasNewerEvidence = [
      latestAttempt?.created_at,
      latestResume?.updated_at,
    ]
      .filter((d): d is Date => d instanceof Date && !Number.isNaN(d.getTime()))
      .some((d) => snapshotAt === null || d.getTime() > snapshotAt);
    if (hasNewerEvidence) {
      perf = await recalculateAndPersistCareerScore(userId, db);
    }
  }
  const totalXp = Number(user?.xp ?? 0);

  return {
    ...perf,
    totalXp,
    careerScore: perf.overallScore,
    // Map legacy grammarScore to communicationScore for new API
    communicationScore: perf.grammarScore ?? 0,
  };
}
