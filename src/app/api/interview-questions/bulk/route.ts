import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { created, fail, forbidden, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeRow } from "@/app/api/interview-questions/route";

/** POST /api/interview-questions/bulk - bulk insert (admin only, duplicate-safe). */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as {
    items?: unknown; questions?: unknown;
  } & Record<string, unknown>;
  const rawList = Array.isArray(body) ? body : body.items ?? body.questions ?? body;
  const list = Array.isArray(rawList) ? rawList : [rawList];
  try {
    const rows = [];
    for (const raw of list) {
      try {
        rows.push(sanitizeRow((raw || {}) as Record<string, unknown>));
      } catch {
        /* skip invalid bank row */
      }
    }
    if (!rows.length) return created({ created: 0, duplicates: 0, items: [] });
    const norms = [...new Set(rows.map((r) => r.questionNorm))];
    const existing = await prisma.interviewQuestion.findMany({ where: { questionNorm: { in: norms } } });
    const have = new Set(existing.map((e) => e.questionNorm));
    const seen = new Set<string>();
    const fresh = rows.filter((r) => {
      if (have.has(r.questionNorm) || seen.has(r.questionNorm)) return false;
      seen.add(r.questionNorm);
      return true;
    });
    if (fresh.length) {
      await prisma.interviewQuestion.createMany({ data: fresh, skipDuplicates: true });
    }
    const createdRows = await prisma.interviewQuestion.findMany({
      where: { questionNorm: { in: fresh.map((r) => r.questionNorm) } },
    });
    return created({ created: createdRows.length, duplicates: rows.length - createdRows.length, items: createdRows });
  } catch (e) {
    return prismaError(e);
  }
}
