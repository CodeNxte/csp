import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

const VALID_STATUSES = new Set([
  "open", "needs_review", "assigned", "in_progress", "waiting_for_user", "resolved", "closed",
]);
const VALID_CATEGORIES = new Set([
  "technical", "career_guidance", "application_issue", "unresolved_ai", "human_assistance", "other",
]);
const VALID_PRIORITIES = new Set(["low", "medium", "high", "critical"]);

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const url = new URL(req.url);
  const search = url.searchParams.get("search") ?? "";
  const status = url.searchParams.get("status") ?? "";
  const category = url.searchParams.get("category") ?? "";
  const priority = url.searchParams.get("priority") ?? "";
  const page = Math.max(1, parseInt(url.searchParams.get("page") ?? "1", 10) || 1);
  const pageSize = Math.min(100, Math.max(1, parseInt(url.searchParams.get("pageSize") ?? "20", 10) || 20));

  const where: Record<string, unknown> = {};
  if (search) {
    where.OR = [
      { user: { name: { contains: search, mode: "insensitive" as const } } },
      { user: { email: { contains: search, mode: "insensitive" as const } } },
      { user: { username: { contains: search, mode: "insensitive" as const } } },
      { reason: { contains: search, mode: "insensitive" as const } },
      { summary: { contains: search, mode: "insensitive" as const } },
    ];
  }
  if (status && VALID_STATUSES.has(status)) where.status = status;
  if (category && VALID_CATEGORIES.has(category)) where.category = category;
  if (priority && VALID_PRIORITIES.has(priority)) where.priority = priority;

  try {
    const [rows, total] = await Promise.all([
      prisma.mentorEscalation.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, username: true } },
          assignedAdmin: { select: { id: true, name: true, email: true } },
        },
        orderBy: [{ read: "asc" }, { createdAt: "desc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.mentorEscalation.count({ where }),
    ]);

    return ok(
      rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        userName: r.user.name,
        userEmail: r.user.email,
        userUsername: r.user.username,
        conversationId: r.conversationId,
        status: r.status,
        category: r.category,
        priority: r.priority,
        assignedTo: r.assignedTo,
        assignedAdminName: r.assignedAdmin?.name ?? null,
        assignedAdminEmail: r.assignedAdmin?.email ?? null,
        reason: r.reason,
        summary: r.summary,
        internalNotes: r.internalNotes,
        resolution: r.resolution,
        resolvedAt: r.resolvedAt,
        read: r.read,
        emailSent: r.emailSent,
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
      })),
      200,
      { pagination: { page, pageSize, total } },
    );
  } catch (e) {
    return prismaError(e);
  }
}
