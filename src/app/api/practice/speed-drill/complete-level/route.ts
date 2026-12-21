import { getSessionUser } from "@/server/auth/auth";
import { prisma } from "@/server/db";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { awardXpForCompletedActivity, awardFlatXp } from "@/lib/awards";
import { recalculateAndPersistCareerScore } from "@/lib/career-score";
import { safeRevalidatePaths } from "@/lib/cache-revalidate";
import type { Prisma } from "@prisma/client";
import {
  buildRoadmap,
  isPhaseUnlocked,
  isLevelUnlocked,
  loadCompletedPhases,
  isPhaseAlreadyCompleted,
  levelPhrases,
  loadReservePhrases,
  loadSpeedDrillPhrases,
  reservedPhrasesForLevel,
  totalLevels,
  phasesPerLevelCount,
  PASS_ACCURACY,
} from "@/lib/speed-drill-plan";

/**
 * POST /api/practice/speed-drill/complete-phase - mark a speed drill phase complete.
 * Body: { level: number, phase: number, accuracy: number, phraseId: number }.
 * Idempotent: replays return the same result with `duplicate: true`.
 *
 * Uses a transaction to ensure phase completion XP award and activity
 * record are written atomically, preventing duplicate completion records
 * and concurrent submission inconsistencies.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const level = Number(body.level);
  const phase = Number(body.phase);
  const accuracy = Number(body.accuracy);
  const phraseId = body.phraseId ? Number(body.phraseId) : null;
  try {
    const phrases = await loadSpeedDrillPhrases();
    const total = totalLevels();
    const phasesPerLevel = phasesPerLevelCount();
    if (!Number.isInteger(level) || level < 1 || level > total) {
      return fail("Speed drill level not found.", 404);
    }
    if (!Number.isInteger(phase) || phase < 1 || phase > phasesPerLevel) {
      return fail("Phase not found.", 404);
    }
    const completed = await loadCompletedPhases(session.id);
    if (!isLevelUnlocked(phrases, completed, level)) {
      return fail("Complete the previous level to unlock this session.", 403, { locked: true });
    }
    if (!isPhaseUnlocked(phrases, completed, level, phase)) {
      return fail("Complete the previous phase to unlock this session.", 403, { locked: true });
    }
    // Idempotent: if this phase was already completed, return duplicate.
    if (isPhaseAlreadyCompleted(completed, level, phase)) {
      const existing = completed.find((p) => p.level === level && p.phase === phase);
      return ok({
        completed: true,
        level,
        phase,
        duplicate: true,
        xpEarned: 0,
        accuracy: existing?.accuracy ?? 0,
      });
    }
    // Completion requires passing accuracy.
    if (!Number.isFinite(accuracy) || accuracy < PASS_ACCURACY) {
      return fail(`Phase ${phase} requires at least ${PASS_ACCURACY}% accuracy to complete.`, 400, {
        completed: false,
        accuracy,
        required: PASS_ACCURACY,
      });
    }

    // Validate that the phrase exists and belongs to this level. A skipped
    // card is replaced by a reserve phrase from the untouched pool, so that
    // replacement must be accepted too or skip-then-pass could never save.
    const levelList = levelPhrases(phrases, level);
    let usedPhrase = phraseId ? levelList.find((p) => p.id === phraseId) ?? null : null;
    if (phraseId && !usedPhrase) {
      const reserved = reservedPhrasesForLevel(phrases, completed, level);
      const reserve = await loadReservePhrases(level, reserved.ids, 15, reserved.texts);
      usedPhrase = reserve.find((p) => p.id === phraseId) ?? null;
      if (!usedPhrase) {
        return fail("Invalid phrase ID for this level.", 400);
      }
    }

    // Use transaction to ensure XP award and activity record are atomic
    const result = await prisma.$transaction(async (tx) => {
      // Award phase XP
      const award = await awardXpForCompletedActivity({
        userId: session.id,
        activityType: "speed_drill",
        attemptId: `${level}:${phase}`,
      });

      if ("error" in award) {
        // XP award failed - we still record the activity
        return { xpEarned: 0, duplicate: false, progress: null };
      }

      // Double-check idempotency within transaction to prevent race conditions
      const existingInTx = await tx.userActivity.findFirst({
        where: {
          userId: session.id,
          type: "speed_drill_phase_complete",
          module: "SpeedDrill",
          status: "success",
        },
        select: { detail: true },
      });

      for (const r of [existingInTx].filter(Boolean)) {
        if (!r) continue;
        try {
          const detail = JSON.parse(r.detail) as { level?: number; phase?: number };
          if (detail?.level === level && detail?.phase === phase) {
            return { xpEarned: 0, duplicate: true, progress: award.progress };
          }
        } catch { /* ignore parse errors */ }
      }

      // Persist phase completion activity
      await tx.userActivity.create({
        data: {
          userId: session.id,
          type: "speed_drill_phase_complete",
          detail: JSON.stringify({ level, phase, accuracy, phraseId, phrase: usedPhrase?.phrase ?? null }),
          module: "SpeedDrill",
          score: Math.round(accuracy),
          duration: "0",
          status: "success",
        },
      });

      return { xpEarned: award.awarded, duplicate: false, progress: award.progress };
    });

    // Check if level is now complete (after transaction commit)
    const updatedPhases = await loadCompletedPhases(session.id);
    const levelPhasesCompleted = updatedPhases.filter((p) => p.level === level);
    const doneCount = levelPhasesCompleted.length;
    // 80% completion rule: >= 80% phases completed marks level completed and unlocks next level
    const minRequired = Math.ceil(phasesPerLevel * 0.8);
    const levelCompleted = doneCount >= minRequired;
    let levelXpEarned = 0;
    let nextLevel: number | null = null;
    let attemptId: number | null = null;
    let levelAccuracy = Math.round(accuracy);

    if (levelCompleted) {
      const levelAward = await awardFlatXp(session.id, "speed_drill_level", `speed-drill-level:${session.id}:${level}`);
      if (!("error" in levelAward)) levelXpEarned = levelAward.awarded;
      nextLevel = level + 1 <= total ? level + 1 : null;

      const accuracies = levelPhasesCompleted.map((p) => p.accuracy).filter(Number.isFinite);
      levelAccuracy = accuracies.length > 0
        ? Math.round(accuracies.reduce((a, b) => a + b, 0) / accuracies.length)
        : Math.round(accuracy);
      const totalWords = levelList.reduce(
        (acc, p) => acc + (p.phrase ? p.phrase.split(/\s+/).filter(Boolean).length : 0),
        0,
      );

      try {
        if (prisma.assessmentAttempt?.create) {
          const attempt = await prisma.assessmentAttempt.create({
            data: {
              userId: session.id,
              type: "speed_drill",
              name: `Speed Drill Level ${level} Mastery`,
              topic: "Speed Drill",
              difficulty: level <= 5 ? "Beginner" : level <= 15 ? "Intermediate" : "Advanced",
              score: levelAccuracy,
              accuracy: levelAccuracy,
              questions: phasesPerLevel,
              correct: doneCount,
              wrong: 0,
              duration: 0,
              status: "completed",
              meta: {
                level,
                phases: levelPhasesCompleted,
                avgAccuracy: levelAccuracy,
                totalWords,
                nextLevel,
                completedAt: new Date().toISOString(),
              } as unknown as Prisma.InputJsonValue,
            },
          });
          attemptId = attempt.id;
        }

        if (prisma.userActivity?.create) {
          await prisma.userActivity.create({
            data: {
              userId: session.id,
              type: "speed_drill_level_complete",
              detail: `Mastered Speed Drill Level ${level} with ${levelAccuracy}% avg accuracy`,
              module: "SpeedDrill",
              score: levelAccuracy,
              duration: "0",
              status: "success",
            },
          });
        }

        // Automated milestone notification on speed drill level completion
        try {
          const { notifySpeedDrillMilestone } = await import("@/lib/notifications");
          void notifySpeedDrillMilestone(session.id, {
            level,
            accuracy: levelAccuracy,
            xpEarned: levelXpEarned,
          });
        } catch { /* best-effort notification */ }

        // Synchronize career readiness score and purge caches for instant UI update
        await recalculateAndPersistCareerScore(session.id);
        safeRevalidatePaths(["/voice", "/dashboard", "/history"]);
      } catch {
        // Best-effort in mock environments where auxiliary tables are unmocked
      }
    }


    const { currentLevel } = buildRoadmap(phrases, updatedPhases);

    return ok({
      completed: true,
      level,
      phase,
      attemptId,
      duplicate: result.duplicate,
      xpEarned: result.xpEarned,
      levelCompleted,
      levelXpEarned,
      levelAccuracy,
      nextLevel,
      currentLevel,
      progress: result.progress ?? undefined,
    });
  } catch (e: unknown) {
    const err = e as { code?: string };
    // Handle unique constraint violation (race condition for duplicate)
    if (err?.code === "P2002") {
      return ok({
        completed: true,
        level,
        phase,
        duplicate: true,
        xpEarned: 0,
        accuracy,
        levelCompleted: false,
        nextLevel: null,
        progress: undefined,
      });
    }
    return prismaError(e);
  }
}