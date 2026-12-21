import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { sendNotification } from "@/lib/notifications";
import { writeAdminAudit } from "@/lib/admin-audit";

const VALID_STATUSES = new Set([
  "open", "needs_review", "assigned", "in_progress", "waiting_for_user", "resolved", "closed",
]);
const VALID_PRIORITIES = new Set(["low", "medium", "high", "critical"]);

/** GET /api/admin/mentor/escalations/:id - detail with transcript. */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  try {
    const row = await prisma.mentorEscalation.findFirst({
      where: { id },
      include: {
        user: { select: { id: true, name: true, email: true, username: true } },
        assignedAdmin: { select: { id: true, name: true, email: true } },
      },
    });
    if (!row) return notFound("Escalation not found");

    // Fetch the conversation transcript from ContentHistory.
    const transcriptRows = await prisma.contentHistory.findMany({
      where: {
        userId: row.userId,
        type: "mentor_chat",
      },
      orderBy: { created_at: "asc" },
      take: 100,
    });
    const transcript = transcriptRows.flatMap((r) => {
      const input = r.input as { message?: string } | null;
      return [
        ...(input?.message ? [{ role: "user", content: input.message, createdAt: r.created_at }] : []),
        ...(r.output ? [{ role: "assistant", content: r.output, createdAt: r.created_at }] : []),
      ];
    });

    // Mark as read when an admin opens it.
    if (!row.read) {
      await prisma.mentorEscalation.update({ where: { id }, data: { read: true } });
    }

    return ok({
      id: row.id,
      userId: row.userId,
      userName: row.user.name,
      userEmail: row.user.email,
      userUsername: row.user.username,
      conversationId: row.conversationId,
      status: row.status,
      category: row.category,
      priority: row.priority,
      assignedTo: row.assignedTo,
      assignedAdminName: row.assignedAdmin?.name ?? null,
      assignedAdminEmail: row.assignedAdmin?.email ?? null,
      reason: row.reason,
      summary: row.summary,
      internalNotes: row.internalNotes,
      resolution: row.resolution,
      resolvedAt: row.resolvedAt,
      read: true,
      emailSent: row.emailSent,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      transcript,
    });
  } catch (e) {
    return prismaError(e);
  }
}

/** PATCH /api/admin/mentor/escalations/:id - update status/assignment/notes/resolution. */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  const body = (await req.json().catch(() => null)) as {
    status?: unknown;
    priority?: unknown;
    assignedTo?: unknown;
    internalNotes?: unknown;
    resolution?: unknown;
  } | null;

  const existing = await prisma.mentorEscalation.findFirst({ where: { id } });
  if (!existing) return notFound("Escalation not found");

  const data: Record<string, unknown> = {};
  if (body?.status !== undefined) {
    if (typeof body.status !== "string" || !VALID_STATUSES.has(body.status)) {
      return fail("Invalid status", 400);
    }
    data.status = body.status;
  }
  if (body?.priority !== undefined) {
    if (typeof body.priority !== "string" || !VALID_PRIORITIES.has(body.priority)) {
      return fail("Invalid priority", 400);
    }
    data.priority = body.priority;
  }
  if (body?.assignedTo !== undefined) {
    const rawAssignedTo = (body as { assignedTo?: unknown }).assignedTo;
    const assignedTo = rawAssignedTo === null || rawAssignedTo === "" ? null : toIntId(rawAssignedTo as string | number);
    if (assignedTo === undefined) return fail("Invalid assignedTo", 400);
    data.assignedTo = assignedTo;
  }
  if (body?.internalNotes !== undefined) {
    if (typeof body.internalNotes !== "string") return fail("Invalid internalNotes", 400);
    data.internalNotes = body.internalNotes.slice(0, 5000);
  }
  if (body?.resolution !== undefined) {
    if (typeof body.resolution !== "string") return fail("Invalid resolution", 400);
    data.resolution = body.resolution.slice(0, 5000);
    if (body.resolution.trim() && !data.status) data.status = "resolved";
    data.resolvedAt = new Date();
  }

  if (Object.keys(data).length === 0) return fail("No fields to update", 400);

  try {
    const updated = await prisma.mentorEscalation.update({ where: { id }, data });

    // Notify the user when resolved (best-effort, in-app only).
    if (data.resolution && existing.status !== "resolved") {
      await sendNotification({
        userId: existing.userId,
        title: "Sphere Mentor - Request Resolved",
        message: "Your support request has been reviewed and resolved by our team. Thank you for your patience.",
        type: "ai",
      }).catch(() => {});
    }

    await writeAdminAudit({
      actor: session,
      action: "Updated mentor escalation",
      target: "mentor_escalation",
      entity: "MentorEscalation",
      entityId: id,
      before: { status: existing.status, priority: existing.priority, assignedTo: existing.assignedTo },
      after: data,
      req,
      severity: "info",
    });

    return ok({ escalation: { id: updated.id, status: updated.status, priority: updated.priority } });
  } catch (e) {
    return prismaError(e);
  }
}

/** POST /api/admin/mentor/escalations/:id/read - mark as read. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  try {
    const updated = await prisma.mentorEscalation.update({
      where: { id },
      data: { read: true },
    });
    return ok({ id: updated.id, read: true });
  } catch (e) {
    return prismaError(e);
  }
}
