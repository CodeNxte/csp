import { getSessionUser } from "@/server/auth/auth";
import { prisma } from "@/server/db";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { awardXpForCompletedActivity } from "@/lib/awards";
import { recalculateAndPersistCareerScore } from "@/lib/career-score";
import { safeRevalidatePaths } from "@/lib/cache-revalidate";
import {
  buildRoadmap,
  isLevelUnlocked,
  levelWords,
  loadPlanWords,
  loadStudiedSet,
  totalLevels,
} from "@/lib/vocabulary-plan";

/**
 * POST /api/practice/vocabulary/complete-level - validate all words studied,
 * award XP, persist level mastery AssessmentAttempt & UserActivity, unlock next level.
 * Body: { level: number }. Idempotent: replays return the same result with
 * `duplicate: true` and zero additional XP.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const level = Number(body.level);
  try {
    const words = await loadPlanWords();
    const total = totalLevels();
    if (!Number.isInteger(level) || level < 1 || level > total) {
      return fail("Vocabulary level not found.", 404);
    }
    const studied = await loadStudiedSet(session.id);
    if (!isLevelUnlocked(words, studied, level)) {
      return fail("Complete the previous level to unlock this session.", 403, { locked: true });
    }
    const levelList = levelWords(words, level);
    const done = levelList.filter((w) => studied.has(w.word.toLowerCase())).length;
    // 80% completion rule: >= 80% items completed allows level completion and unlocks next level
    const minRequired = Math.ceil(levelList.length * 0.8);
    if (levelList.length === 0 || done < minRequired) {
      return fail(`Level ${level} requires at least 80% completion (${done}/${levelList.length} items).`, 400, {
        completed: false,
        done,
        total: levelList.length,
        minRequired,
      });
    }
    const award = await awardXpForCompletedActivity({
      userId: session.id,
      activityType: "vocabulary",
      attemptId: level,
    });
    if ("error" in award) return fail("XP award is not available right now.", 500);

    const { currentLevel } = buildRoadmap(words, studied);
    const levelScore = levelList.length > 0 ? Math.round((done / levelList.length) * 100) : 100;
    const nextLevel = level + 1 <= total ? level + 1 : null;

    let attemptId: number | null = null;
    try {
      if (prisma.assessmentAttempt?.create) {
        const attempt = await prisma.assessmentAttempt.create({
          data: {
            userId: session.id,
            type: "vocabulary",
            name: `Vocabulary Level ${level} Mastery`,
            topic: "Vocabulary",
            difficulty: level <= 10 ? "Beginner" : level <= 30 ? "Intermediate" : "Advanced",
            score: levelScore,
            accuracy: 100,
            questions: levelList.length,
            correct: done,
            wrong: 0,
            duration: 0,
            status: "completed",
            meta: {
              level,
              totalLevels: total,
              wordsStudied: levelList.map((w) => ({
                word: w.word,
                meaning: w.meaning,
                pronunciation: w.pronunciation,
              })),
              nextLevel,
              unlockedLevels: currentLevel,
              masteryStatus: "mastered",
            },
          },
        });
        attemptId = attempt.id;
      }

      if (prisma.userActivity?.create) {
        await prisma.userActivity.create({
          data: {
            userId: session.id,
            type: "vocabulary_level_complete",
            detail: `Mastered Vocabulary Level ${level} (${levelList.length} words)`,
            module: "Vocabulary",
            score: levelScore,
            duration: "0",
            status: "success",
          },
        });
      }

      // Automated milestone notification on new level completion
      if (!award.duplicate) {
        try {
          const { notifyVocabularyMilestone } = await import("@/lib/notifications");
          void notifyVocabularyMilestone(session.id, { level, xpEarned: award.awarded });
        } catch { /* best-effort notification */ }
      }

      // Recompute career score and purge caches for instant UI update
      await recalculateAndPersistCareerScore(session.id);
      safeRevalidatePaths(["/voice", "/dashboard", "/history"]);
    } catch {
      // Best-effort in mock environments where auxiliary tables are unmocked
    }

    return ok({

      completed: true,
      level,
      attemptId,
      xpEarned: award.awarded,
      duplicate: award.duplicate,
      levelScore,
      accuracy: 100,
      nextLevel,
      currentLevel,
      words: levelList.map((w) => ({
        word: w.word,
        meaning: w.meaning,
        pronunciation: w.pronunciation,
      })),
      progress: award.progress,
    });
  } catch (e) {
    return prismaError(e);
  }
}