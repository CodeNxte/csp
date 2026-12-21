import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import type { Prisma } from "@prisma/client";

const ALLOWED_TYPES = new Set(["system", "ai", "info", "success", "warning", "challenge", "achievement", "roadmap"]);
const BROADCAST_CHUNK = 500;

function buildSegmentWhere(segment: string): Prisma.UserWhereInput {
  const base: Prisma.UserWhereInput = { suspended: false };
  switch (segment) {
    case "verified":
      return { ...base, verified: true };
    case "unverified":
      return { ...base, verified: false };
    case "pro":
      return { ...base, planId: { not: "free" } };
    case "free":
      return { ...base, planId: "free" };
    case "admin":
      return { ...base, role: { in: ["admin", "super_admin"] } };
    case "all":
    default:
      return base;
  }
}

/**
 * GET /api/admin/broadcast - calculate recipient count preview before dispatch.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const url = new URL(req.url);
  const segment = url.searchParams.get("segment") || "all";
  const userIdsParam = url.searchParams.get("userIds");

  try {
    if (userIdsParam) {
      const ids = userIdsParam
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isSafeInteger(n) && n > 0);

      const count = await prisma.user.count({
        where: { id: { in: ids }, suspended: false },
      });
      return ok({ recipientCount: count, mode: "specific_users" });
    }

    const where = buildSegmentWhere(segment);
    const count = await prisma.user.count({ where });
    return ok({ recipientCount: count, segment, mode: "segment" });
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * POST /api/admin/broadcast - send broadcast to selected users, segment, or all users.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as {
    title?: unknown;
    message?: unknown;
    type?: unknown;
    mode?: "segment" | "specific_users" | "all";
    segment?: string;
    targetUserIds?: unknown;
    templateKey?: string;
  };

  const message = typeof body.message === "string" ? body.message.trim().slice(0, 2000) : "";
  if (!message) return fail("Message is required", 400);

  const title =
    typeof body.title === "string" && body.title.trim()
      ? body.title.trim().slice(0, 300)
      : "Admin Announcement";

  const type =
    typeof body.type === "string" && ALLOWED_TYPES.has(body.type)
      ? body.type
      : "system";

  let recipientUserIds: number[] = [];

  try {
    if (body.mode === "specific_users" || Array.isArray(body.targetUserIds)) {
      const rawIds = Array.isArray(body.targetUserIds) ? body.targetUserIds : [];
      const parsedIds = rawIds
        .map((id) => Number(id))
        .filter((id) => Number.isSafeInteger(id) && id > 0);

      if (!parsedIds.length) {
        return fail("At least one valid recipient must be selected", 400);
      }

      const users = await prisma.user.findMany({
        where: { id: { in: parsedIds }, suspended: false },
        select: { id: true },
      });
      recipientUserIds = users.map((u) => u.id);
    } else {
      const segment = typeof body.segment === "string" ? body.segment : "all";
      const where = buildSegmentWhere(segment);
      const users = await prisma.user.findMany({
        where,
        select: { id: true },
      });
      recipientUserIds = users.map((u) => u.id);
    }

    if (!recipientUserIds.length) {
      return fail("No eligible active recipients match the selection", 400);
    }

    // Deliver in bounded batches
    let deliveredCount = 0;
    for (let i = 0; i < recipientUserIds.length; i += BROADCAST_CHUNK) {
      const batchIds = recipientUserIds.slice(i, i + BROADCAST_CHUNK);
      const created = await prisma.notification.createMany({
        data: batchIds.map((userId) => ({
          userId,
          type,
          title,
          message,
          read: false,
        })),
      });
      deliveredCount += created.count;
    }

    await writeAdminAudit({
      actor: session,
      action: `Broadcast notification (${body.mode || "segment"}: ${body.segment || "custom"})`,
      target: "broadcast",
      entity: "Notification",
      after: {
        title,
        type,
        recipientCount: deliveredCount,
        segment: body.segment,
        templateKey: body.templateKey,
      },
      req,
      severity: deliveredCount > 10 ? "warning" : "info",
    });

    return ok({
      message: `Notification successfully sent to ${deliveredCount} recipient(s).`,
      deliveredCount,
    });
  } catch (e) {
    return prismaError(e);
  }
}
