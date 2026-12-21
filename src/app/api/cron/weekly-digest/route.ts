import { ok, prismaError, unauthorized, forbidden } from "@/lib/api-response";
import { runWeeklyNotificationsJob, type WeeklyJobKind } from "@/lib/weekly-digest";
import { env } from "@/lib/env";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { timingSafeEqual } from "crypto";

export const runtime = "nodejs";
// Weekly batch over all active users (2 emails max per user) - keep the
// external-cron budget generous, same posture as the question-gen cron.
export const maxDuration = 300;

/**
 * POST /api/cron/weekly-digest
 *
 * Scheduled weekly email dispatch for CareerSphereAI:
 *   - job=digest        → Friday Weekly Progress & Consistency Digest
 *   - job=career-card   → Weekly Career Score + Shared Career Card email
 *   - job=all (default) → both, back to back
 *
 * Auth: `Authorization: Bearer <CRON_SECRET>` (length-guarded constant-time
 * compare) OR a logged-in full-admin session (manual trigger from the panel).
 *
 * ── VPS / PM2 scheduling setup ──────────────────────────────────────────────
 * The app does not embed a node-cron worker; an external scheduler owns the
 * Friday timing. Two equivalent setups:
 *
 * 1. System crontab (Fridays 18:00 IST = 12:30 UTC):
 *      30 12 * * 5 curl -s -X POST -H "Authorization: Bearer $CRON_SECRET" \
 *        https://careersphereai.codenxte.com/api/cron/weekly-digest?job=all
 *
 * 2. PM2 (ecosystem.config.js) with cron_restart:
 *      {
 *        name: "careersphere-weekly-digest",
 *        script: "node -e \"fetch('https://careersphereai.codenxte.com/api/cron/weekly-digest?job=all',{method:'POST',headers:{Authorization:'Bearer '+process.env.CRON_SECRET}}).then(r=>r.text()).then(console.log)\"",
 *        cron_restart: "30 12 * * 5",
 *        autorestart: false,
 *      }
 *      then: pm2 start ecosystem.config.js && pm2 save
 *
 * Retries are safe: per-user EmailDelivery idempotency within the reporting
 * window prevents duplicate sends.
 */
export async function POST(req: Request) {
  const cronSecret = env.cron.secret;
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;

  let isCronAuthorized = false;
  if (cronSecret && token) {
    // Length-guarded constant-time compare so the bearer secret cannot be
    // probed by timing (same posture as the Razorpay HMAC verification).
    const provided = Buffer.from(token, "utf8");
    const expected = Buffer.from(cronSecret, "utf8");
    isCronAuthorized =
      provided.length === expected.length && timingSafeEqual(provided, expected);
  }

  if (!isCronAuthorized) {
    // Fallback: an authenticated full admin may trigger the job manually.
    const session = await getSessionUser(req);
    if (!session) return unauthorized();
    if (!isFullAdmin(session.role)) return forbidden("Admin or cron authorization required");
  }

  const url = new URL(req.url);
  const jobParam = url.searchParams.get("job");
  const job: WeeklyJobKind =
    jobParam === "digest" || jobParam === "career-card" ? jobParam : "all";

  const targetUserIdParam = url.searchParams.get("userId");
  const parsedTargetUserId = targetUserIdParam ? Number(targetUserIdParam) : NaN;
  const targetUserId =
    Number.isSafeInteger(parsedTargetUserId) && parsedTargetUserId > 0 ? parsedTargetUserId : undefined;

  try {
    const metrics = await runWeeklyNotificationsJob({
      job,
      batchSize: 50,
      targetUserId,
    });

    return ok({
      success: true,
      message: `Weekly notification job (${job}) executed successfully`,
      metrics,
    });
  } catch (error) {
    return prismaError(error);
  }
}

/**
 * GET /api/cron/weekly-digest
 * Health-check: confirms the cron endpoint is reachable (no auth required).
 */
export async function GET() {
  return ok({ status: "ok", description: "Weekly digest + career card cron endpoint" });
}
