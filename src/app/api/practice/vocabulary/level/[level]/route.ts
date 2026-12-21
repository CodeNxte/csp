import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import {
  isLevelUnlocked,
  levelWords,
  loadPlanWords,
  loadStudiedSet,
  loadReserveWords,
  totalLevels,
  itemsPerLevelCount,
} from "@/lib/vocabulary-plan";

/** GET /api/practice/vocabulary/level/[level] - the words + item states of an unlocked level. Locked levels return 403. Missing content returns clear empty/error state. */
export async function GET(req: Request, { params }: { params: Promise<{ level: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const { level: raw } = await params;
    const level = Number.parseInt(raw, 10);
    const total = totalLevels();
    const itemsPerLevel = itemsPerLevelCount();
    if (!Number.isInteger(level) || level < 1 || level > total) {
      return fail("Vocabulary level not found.", 404);
    }
    const words = await loadPlanWords();
    const studied = await loadStudiedSet(session.id);
    if (!isLevelUnlocked(words, studied, level)) {
      return fail("Complete the previous level to unlock this session.", 403, { locked: true });
    }
    const levelList = levelWords(words, level);

    // Validate content exists
    if (levelList.length === 0) {
      return ok({
        level,
        totalLevels: total,
        itemsPerLevel,
        status: "current",
        items: [],
        completed: false,
        completedCount: 0,
        levelScore: null,
        hasContent: false,
        message: "Content is currently unavailable for this level.",
      });
    }

    const itemStates: Array<{
      item: number;
      wordId: number;
      word: string;
      meaning: string | null;
      example: string | null;
      pronunciation: string | null;
      tamilMeaning?: string | null;
      difficulty: string | null;
      category: string | null;
      done: boolean;
    }> = levelList.map((w, idx) => ({
      item: idx + 1,
      wordId: w.id,
      word: w.word,
      meaning: w.meaning,
      example: w.example,
      pronunciation: w.pronunciation,
      tamilMeaning: w.tamilMeaning,
      difficulty: w.difficulty,
      category: w.category,
      done: studied.has(w.word.toLowerCase()),
    }));
    const completedCount = itemStates.filter((i) => i.done).length;
    // 80% completion rule: >= 80% items completed marks level completed and unlocks next level
    const minRequired = Math.ceil(levelList.length * 0.8);
    const isCompleted = completedCount >= minRequired && levelList.length > 0;
    const levelScore = levelList.length > 0 ? Math.round((completedCount / levelList.length) * 100) : null;

    // Preload reserve words from database pool for dynamic skip replacement (< 50ms swap)
    const reserveList = await loadReserveWords(level, levelList.map((w) => w.word), session.id, 15);
    const reservePool = reserveList.map((w, idx) => ({
      item: levelList.length + idx + 1,
      wordId: w.id,
      word: w.word,
      meaning: w.meaning,
      example: w.example,
      pronunciation: w.pronunciation,
      tamilMeaning: w.tamilMeaning,
      difficulty: w.difficulty,
      category: w.category,
      done: false,
    }));

    return ok({
      level,
      totalLevels: total,
      itemsPerLevel,
      status: isCompleted ? "completed" : "current",
      items: itemStates,
      reservePool,
      completed: isCompleted,
      completedCount,
      minRequired,
      levelScore,
      nextLevel: (isCompleted ? (level + 1 <= total ? level + 1 : null) : null),
      hasContent: true,
    });
  } catch (e) {
    return prismaError(e);
  }
}