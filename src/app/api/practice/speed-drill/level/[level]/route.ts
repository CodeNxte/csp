import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import {
  isLevelUnlocked,
  levelPhrases,
  loadCompletedPhases,
  loadSpeedDrillPhrases,
  loadReservePhrases,
  phaseAccuracy,
  reservedPhrasesForLevel,
  totalLevels,
  phasesPerLevelCount,
  PASS_ACCURACY,
} from "@/lib/speed-drill-plan";

/**
 * GET /api/practice/speed-drill/level/[level] - the phrases + phase states of an unlocked level.
 * Locked levels return 403. Missing content returns a clear empty/error state.
 */
export async function GET(req: Request, { params }: { params: Promise<{ level: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const { level: raw } = await params;
    const level = Number.parseInt(raw, 10);
    const total = totalLevels();
    const phasesPerLevel = phasesPerLevelCount();
    if (!Number.isInteger(level) || level < 1 || level > total) {
      return fail("Speed drill level not found.", 404);
    }
    const phrases = await loadSpeedDrillPhrases();
    const completedPhases = await loadCompletedPhases(session.id);
    if (!isLevelUnlocked(phrases, completedPhases, level)) {
      return fail("Complete the previous level to unlock this session.", 403, { locked: true });
    }
    const levelList = levelPhrases(phrases, level);

    // Validate content exists
    if (levelList.length === 0) {
      return ok({
        level,
        totalLevels: total,
        phasesPerLevel,
        status: "current",
        phases: [],
        completed: false,
        completedCount: 0,
        overallScore: null,
        hasContent: false,
        message: "Content is currently unavailable for this level.",
      });
    }

    const phaseStates: Array<{
      phase: number;
      phrase: string;
      phraseId: number;
      accuracy: number | null;
      done: boolean;
      category?: string | null;
      difficulty?: string | null;
      tip?: string | null;
    }> = levelList.map((p, idx) => {
      const phase = idx + 1;
      const acc = phaseAccuracy(completedPhases, level, phase);
      return {
        phase,
        phrase: p.phrase,
        phraseId: p.id,
        accuracy: acc,
        done: acc != null && acc >= PASS_ACCURACY,
        category: p.category,
        difficulty: p.difficulty,
        tip: p.tip,
      };
    });
    const completedCount = phaseStates.filter((p) => p.done).length;
    // 80% completion rule: >= 80% phases completed marks level completed and unlocks next level
    const minRequired = Math.ceil(phasesPerLevel * 0.8);
    const isCompleted = completedCount >= minRequired;
    const overallScore = isCompleted && completedCount > 0
      ? Math.round(phaseStates.filter((p) => p.done).map((p) => p.accuracy!).reduce((a, b) => a + b, 0) / completedCount)
      : null;

    // Preload reserve phrases from the untouched pool (never a phrase assigned
    // to any level, never one already passed in this level) for a < 50ms swap.
    const reserved = reservedPhrasesForLevel(phrases, completedPhases, level);
    const reserveList = await loadReservePhrases(level, reserved.ids, 15, reserved.texts);
    const reservePool = reserveList.map((p, idx) => ({
      phase: phasesPerLevel + idx + 1,
      phrase: p.phrase,
      phraseId: p.id,
      accuracy: null,
      done: false,
      category: p.category,
      difficulty: p.difficulty,
      tip: p.tip,
    }));

    return ok({
      level,
      totalLevels: total,
      phasesPerLevel,
      status: isCompleted ? "completed" : "current",
      phases: phaseStates,
      reservePool,
      completed: isCompleted,
      completedCount,
      minRequired,
      overallScore,
      nextLevel: isCompleted ? (level + 1 <= total ? level + 1 : null) : null,
      hasContent: true,
    });
  } catch (e) {
    return prismaError(e);
  }
}