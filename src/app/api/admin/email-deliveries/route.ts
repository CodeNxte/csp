import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/admin/email-deliveries - delivery log (admin/super_admin).
 * Filters: status (attempted|sent|failed), template (key contains),
 * q (recipient contains), page/pageSize (max 100).
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const url = new URL(req.url);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("pageSize")) || 20));
  const status = (url.searchParams.get("status") || "").trim();
  const template = (url.searchParams.get("template") || "").trim();
  const q = (url.searchParams.get("q") || "").trim();
  try {
    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (template) where.templateKey = { contains: template, mode: "insensitive" as const };
    if (q) where.toEmail = { contains: q, mode: "insensitive" as const };
    const [total, rows, byStatus] = await Promise.all([
      prisma.emailDelivery.count({ where }),
      prisma.emailDelivery.findMany({
        where,
        orderBy: { created_at: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { user: { select: { name: true, email: true } } },
      }),
      prisma.emailDelivery.groupBy({ by: ["status"], _count: { _all: true } }),
    ]);
    return ok({
      rows: rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        userName: r.user?.name || null,
        toEmail: r.toEmail,
        templateKey: r.templateKey,
        subject: r.subject,
        provider: r.provider,
        status: r.status,
        error: r.error,
        attempts: r.attempts,
        sentAt: r.sentAt,
        createdAt: r.created_at,
      })),
      pagination: { page, pageSize, total, pages: Math.max(1, Math.ceil(total / pageSize)) },
      summary: Object.fromEntries(byStatus.map((g) => [g.status, g._count._all])),
    });
  } catch (e) {
    return prismaError(e);
  }
}
