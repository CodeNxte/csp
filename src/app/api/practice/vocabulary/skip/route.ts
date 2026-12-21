import { getSessionUser } from "@/server/auth/auth";
import { prisma } from "@/server/db";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { loadPlanWords, loadStudiedSet, isLevelUnlocked, levelWords } from "@/lib/vocabulary-plan";

/**
 * POST /api/practice/vocabulary/skip - skip current word and get a replacement from the reserve pool.
 * Body: { level: number, word: string }
 * Marks the skipped word as studied and returns a fresh unpracticed word from the same level pool.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const level = Number(body.level);
  const skippedWord = String(body.word ?? "").toLowerCase();

  if (!Number.isInteger(level) || level < 1 || level > 10) {
    return fail("Invalid level.", 400);
  }
  if (!skippedWord) {
    return fail("Word to skip is required.", 400);
  }

  try {
    const words = await loadPlanWords();
    const studied = await loadStudiedSet(session.id);
    if (!isLevelUnlocked(words, studied, level)) {
      return fail("Complete the previous level to unlock this session.", 403, { locked: true });
    }

    const levelList = levelWords(words, level);
    const currentWordData = levelList.find((w) => w.word.toLowerCase() === skippedWord);
    if (!currentWordData) {
      return fail("Word not found in this level.", 404);
    }

    // Mark the skipped word as studied
    await prisma.userActivity.create({
      data: {
        userId: session.id,
        type: "vocabulary_word_studied",
        detail: JSON.stringify({ word: currentWordData.word, level, skipped: true }),
        module: "Vocabulary",
        score: 0,
        duration: "0",
        status: "success",
      },
    });

    // Get a replacement word from the reserve pool (not in current level, not studied)
    const studiedWords = new Set([...studied, currentWordData.word.toLowerCase()]);
    const currentLevelWordSet = new Set(levelList.map((w) => w.word.toLowerCase()));
    const availablePool = words.filter(
      (w) => !currentLevelWordSet.has(w.word.toLowerCase()) && !studiedWords.has(w.word.toLowerCase())
    );

    if (availablePool.length === 0) {
      return ok({ replaced: false, message: "No replacement words available." });
    }

    // Pick a random word from the available pool
    const replacement = availablePool[Math.floor(Math.random() * availablePool.length)];

    return ok({
      replaced: true,
      word: {
        id: replacement.id,
        word: replacement.word,
        meaning: replacement.meaning,
        example: replacement.example,
        pronunciation: replacement.pronunciation,
        tamilMeaning: replacement.tamilMeaning,
        difficulty: replacement.difficulty,
        category: replacement.category,
      },
    });
  } catch (e) {
    return prismaError(e);
  }
}