import { ok, prismaError, unauthorized, forbidden } from "@/lib/api-response";
import { prepareSchedulerRun } from "@/lib/scheduler";
import { env } from "@/lib/env";
import { timingSafeEqual } from "crypto";

export const runtime = "nodejs";
// Preparation (seed + count refresh) is quick; keep the external-cron budget.
export const maxDuration = 300;

/**
 * POST /api/admin/question-gen/cron
 *
 * Triggered by an external cron service (Vercel Cron, GitHub Actions, etc.).
 * Requires CRON_SECRET in Authorization header: "Bearer <CRON_SECRET>"
 *
 * P2 policy - PREPARE ONLY: refreshes the candidate list (seeds job rows for
 * active skills, recomputes approved/missing counts) and returns the eligible
 * candidates. It NEVER invokes the AI generation service or executes
 * generation jobs; actual generation requires an explicit full-admin action
 * (POST /api/admin/question-gen/jobs/[id]/run - the "Run job(s)" button).
 *
 * Enforces the 01:00–05:00 time window and skips gracefully outside it.
 * Never exposes secrets to unauthenticated callers.
 */
export async function POST(req: Request) {
  // Verify cron secret
  const cronSecret = env.cron.secret;
  if (!cronSecret) {
    return forbidden("CRON_SECRET not configured");
  }

  const auth = req.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  // Length-guarded constant-time compare so the bearer secret cannot be probed
  // by timing (same posture as the Razorpay HMAC verification).
  const provided = Buffer.from(token ?? "", "utf8");
  const expected = Buffer.from(cronSecret, "utf8");
  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return unauthorized("Invalid cron secret");
  }

  try {
    const result = await prepareSchedulerRun({
      triggeredBy: "cron",
    });

    return ok({
      runId: result.runId,
      ...(result.skipped ? { skipped: result.skipped } : {}),
      ...(result.result ? { result: result.result } : {}),
      ...(result.prepared ? { prepared: result.prepared } : {}),
    });
  } catch (error) {
    return prismaError(error);
  }
}

/**
 * GET /api/admin/question-gen/cron
 * Health-check: confirms the cron endpoint is reachable (no auth required).
 */
export async function GET() {
  return ok({ status: "ok", description: "Question generation cron endpoint" });
}
