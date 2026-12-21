import { timingSafeEqual } from "crypto";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, unauthorized } from "@/lib/api-response";
import { runDailyNotificationsJob } from "@/lib/daily-notifications";
import { env } from "@/lib/env";

export const runtime = "nodejs";

/**
 * POST /api/admin/notifications/daily-cron
 * Triggers automated daily activity summary and AI mentor progress notifications.
 * Protected by Bearer CRON_SECRET (constant-time compare) or full admin session.
 */
export async function POST(req: Request) {
  const cronSecret = env.cron.secret;
  const authHeader = req.headers.get("authorization") || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

  let isCronAuthorized = false;
  if (cronSecret && token) {
    const provided = Buffer.from(token, "utf8");
    const expected = Buffer.from(cronSecret, "utf8");
    isCronAuthorized =
      provided.length === expected.length && timingSafeEqual(provided, expected);
  }

  if (!isCronAuthorized) {
    const session = await getSessionUser(req);
    if (!session) return unauthorized();
    if (!isFullAdmin(session.role)) return forbidden("Admin or cron authorization required");
  }

  const url = new URL(req.url);
  const targetUserIdParam = url.searchParams.get("userId");
  const targetUserId = targetUserIdParam ? Number(targetUserIdParam) : undefined;

  try {
    const metrics = await runDailyNotificationsJob({
      batchSize: 50,
      targetUserId: Number.isSafeInteger(targetUserId) ? targetUserId : undefined,
    });

    return ok({
      success: true,
      message: "Daily notifications job executed successfully",
      metrics,
    });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "Failed to run daily notifications job";
    return fail(msg, 500);
  }
}
