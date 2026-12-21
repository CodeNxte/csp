import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** POST /api/user-activity/action - track a user action. */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const actionType = String(body.actionType ?? "");
  if (!actionType) return fail("actionType is required", 400);
  const metadata = (body.metadata ?? {}) as Record<string, unknown>;
  const detail = String(body.detail ?? metadata.detail ?? actionType).slice(0, 500);
  try {
    const activity = await prisma.userActivity.create({
      data: {
        userId: session.id,
        type: actionType,
        detail: detail || actionType,
        module: String(metadata.module ?? "System"),
        score: metadata.score !== undefined ? Number(metadata.score) : null,
        duration: metadata.duration != null ? String(metadata.duration) : null,
        status: String(metadata.status ?? "success"),
      },
    });
    return ok(activity);
  } catch (e) {
    return prismaError(e);
  }
}
