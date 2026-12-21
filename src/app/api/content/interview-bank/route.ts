import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";

/**
 * GET /api/content/interview-bank - active interview questions.
 *
 * Authenticated: admin-curated content with no public reader. Its only reader is
 * `contentService.getInterviewBank()`, which has no importer outside
 * `services/content.service.ts` - nothing renders it on a public page.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const url = new URL(req.url);
  const category = (url.searchParams.get("category") ?? "").trim();
  try {
    const rows = await prisma.interviewQuestion.findMany({
      where: { status: "active", kind: { not: "Session" }, ...(category ? { category } : {}) },
      orderBy: [{ category: "asc" }, { createdAt: "desc" }],
      take: 500,
    });
    return ok(rows);
  } catch {
    return ok([]);
  }
}
