import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { levelOfWord, isLevelUnlocked, loadPlanWords, loadStudiedSet } from "@/lib/vocabulary-plan";

/**
 * POST /api/practice/vocabulary/studied - mark a word studied (persists only, no XP).
 * The word must exist in the active catalog and belong to an unlocked level,
 * otherwise the request is rejected (progression cannot be forged from the client).
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const clean = String(body.word ?? "").trim().slice(0, 80);
  if (!clean) return fail("word is required", 400);
  try {
    const plan = await loadPlanWords();
    const canonical = plan.find((w) => w.word.toLowerCase() === clean.toLowerCase());
    if (!canonical) return fail("Unknown vocabulary word.", 404);
    const level = levelOfWord(plan, canonical.word);
    const studied = await loadStudiedSet(session.id);
    if (level == null || !isLevelUnlocked(plan, studied, level)) {
      return fail("Complete the previous level to unlock this session.", 403, { locked: true });
    }
    await prisma.vocabularyProgress.upsert({
      where: { userId_word: { userId: session.id, word: canonical.word } },
      create: { userId: session.id, word: canonical.word },
      update: {},
    });
    return ok({ studied: true, word: canonical.word, level });
  } catch (e) {
    return prismaError(e);
  }
}
