import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { sendNotification } from "@/lib/notifications";
import { writeAdminAudit } from "@/lib/admin-audit";

const ALLOWED_CATEGORIES = new Set([
  "technical",
  "career_guidance",
  "application_issue",
  "unresolved_ai",
  "human_assistance",
  "other",
]);
const ALLOWED_PRIORITIES = new Set(["low", "medium", "high", "critical"]);

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => null)) as {
    reason?: unknown;
    category?: unknown;
    priority?: unknown;
    conversationId?: unknown;
    context?: unknown;
  } | null;

  const reason = typeof body?.reason === "string" ? body.reason.trim().slice(0, 2000) : "";
  if (!reason) return fail("Escalation reason is required", 400);

  const category =
    typeof body?.category === "string" && ALLOWED_CATEGORIES.has(body.category)
      ? body.category
      : "unresolved_ai";
  const priority =
    typeof body?.priority === "string" && ALLOWED_PRIORITIES.has(body.priority)
      ? body.priority
      : "medium";
  const conversationId =
    typeof body?.conversationId === "string" ? body.conversationId.slice(0, 100) : null;
  const context = body?.context ? String(body.context).slice(0, 4000) : null;

  try {
    // Idempotency: check for an existing unresolved escalation for this user
    // with the same reason within the last hour to avoid duplicate tickets.
    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const existing = await prisma.mentorEscalation.findFirst({
      where: {
        userId: session.id,
        status: { in: ["open", "needs_review", "assigned", "in_progress", "waiting_for_user"] },
        reason,
        createdAt: { gte: oneHourAgo },
      },
    });
    if (existing) {
      return ok({
        escalationId: existing.id,
        status: existing.status,
        message: "Your request has already been forwarded to our support team.",
        duplicate: true,
      });
    }

    const escalation = await prisma.mentorEscalation.create({
      data: {
        userId: session.id,
        conversationId,
        status: "open",
        category,
        priority,
        reason,
        summary: context ? context.slice(0, 300) : reason.slice(0, 300),
        internalNotes: null,
        resolution: null,
        read: false,
        emailSent: false,
      },
    });

    // Persist the support ticket reference to ContentHistory for traceability.
    await prisma.contentHistory.create({
      data: {
        userId: session.id,
        type: "mentor_escalation",
        input: { reason, category, priority, conversationId },
        output: `Escalation ticket #${escalation.id} created (status: ${escalation.status}).`,
      },
    }).catch(() => {});

    // Notify authorized admins via in-app notification (best-effort).
    await sendNotification({
      userId: session.id,
      title: "Sphere Mentor - Request Received",
      message: `Your support request (${category}) has been forwarded to our team. We'll review it shortly.`,
      type: "ai",
    }).catch(() => {});

    await writeAdminAudit({
      actor: session,
      action: "Created mentor escalation",
      target: "mentor_escalation",
      entity: "MentorEscalation",
      entityId: escalation.id,
      after: { category, priority, status: escalation.status },
      req,
      severity: priority === "critical" ? "critical" : "info",
    });

    return ok({
      escalationId: escalation.id,
      status: escalation.status,
      message:
        priority === "critical" || category === "human_assistance"
          ? "I'm unable to provide a reliable answer to this question right now. I've forwarded your request to our support team for review. Our team will contact you if further assistance is needed."
          : "I've noted your request and forwarded it to our support team. They will review it and get back to you if needed.",
      duplicate: false,
    });
  } catch (e) {
    return prismaError(e);
  }
}
