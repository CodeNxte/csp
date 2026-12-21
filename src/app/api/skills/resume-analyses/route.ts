import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";

/** GET /api/skills/resume-analyses - user's resume analysis history. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const url = new URL(req.url);
  const parsedLimit = parseInt(url.searchParams.get("limit") ?? "20", 10);
  const limit = Math.min(Math.max(Number.isFinite(parsedLimit) ? parsedLimit : 20, 1), 100);
  try {
    const rows = await prisma.resumeSkillAnalysis.findMany({
      where: { userId: session.id },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return ok(rows);
  } catch (e) {
    return prismaError(e);
  }
}
