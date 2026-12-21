import { prisma } from "@/server/db";
import { fail, ok, prismaError } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/**
 * GET /api/skills - search common skill catalog.
 * Query params:
 *   q  - partial name search (case-insensitive, partial match)
 *   limit - max results (default 20, max 50)
 *
 * Read-only by design. New Skill rows are created by the authenticated profile
 * endpoints (`PATCH /api/auth/profile`, `PUT /api/users/:id/skills`), which
 * create the catalog row AND its `UserSkill` link in one transaction. This route
 * must never create rows: an unauthenticated write here produced orphaned
 * catalog entries with no owner. See docs/architecture.md §4.2.
 */
export async function GET(req: Request) {
  const rl = rateLimit.general(req);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const url = new URL(req.url);
  const q = (url.searchParams.get("q") || "").trim();
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get("limit") ?? "20", 10) || 20));

  try {
    const where = q
      ? { name: { contains: q, mode: "insensitive" as const } }
      : {};

    const rows = await prisma.skill.findMany({
      where,
      orderBy: { name: "asc" },
      take: limit,
      select: { id: true, name: true, normalizedName: true },
    });

    return ok(rows);
  } catch (e) {
    return prismaError(e);
  }
}