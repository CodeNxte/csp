import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { fail, unauthorized } from "@/lib/api-response";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { getOrLoad, CACHE_TTL } from "@/lib/cache";

type CategoryRow = { id: string; name: string; slug: string; description: null; questionCount: number; difficulty: string };

async function loadCategoryRows(): Promise<CategoryRow[]> {
  const grouped = await prisma.aptitudeQuestion.groupBy({
    by: ["category", "difficulty"],
    where: { status: "active", category: { not: null } },
    _count: { _all: true },
  });
  const byCategory = new Map<string, { questionCount: number; difficulty: string }>();
  for (const row of grouped) {
    const name = row.category;
    if (!name) continue;
    const current = byCategory.get(name) ?? { questionCount: 0, difficulty: "medium" };
    current.questionCount += row._count._all;
    // First non-Easy difficulty seen becomes the advertised level.
    if (current.difficulty === "medium" && row.difficulty && row.difficulty !== "Easy") {
      current.difficulty = row.difficulty;
    }
    byCategory.set(name, current);
  }
  return [...byCategory.entries()]
    .map(([name, info]) => ({
      id: name,
      name,
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
      description: null,
      questionCount: info.questionCount,
      difficulty: info.difficulty,
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * GET /api/aptitude/categories - test catalog (cached 300s like Express).
 *
 * Derived from the aptitude question pool (the source of truth): one entry per
 * active category with its live question count and difficulty spread.
 *
 * Authenticated: the only consumer is `aptitudeService.getCategories()`
 * (`features/assessment/AssessmentPage/index.tsx:129`), which renders on
 * /assessment - a prefix `src/proxy.ts` already gates.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    // Process-local cache: repeat reads resolve in <2ms. Bounded staleness at
    // CACHE_TTL.aptitude; admin content writes invalidate it eagerly.
    const rows = await getOrLoad("rs:apt:categories", CACHE_TTL.aptitude, loadCategoryRows);
    return NextResponse.json(
      { success: true, data: rows },
      { headers: { "Cache-Control": "public, max-age=300" } },
    );
  } catch {
    return NextResponse.json({ success: true, data: [] });
  }
}
