import crypto from "crypto";

import { getSessionUser, isFullAdmin, type SessionUser } from "@/server/auth/auth";
import { fail, forbidden, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { executeCampaign, isDue, listCampaigns } from "@/lib/campaigns";
import { env } from "@/lib/env";

/**
 * Hard ceiling on campaigns executed per invocation.
 *
 * `executeCampaign` performs blocking SMTP sends inside this request, and
 * next.config.ts documents that this deployment keeps request handlers short,
 * so a cron must call the endpoint repeatedly instead of draining an unbounded
 * queue in one request. A caller may ask for fewer, never more.
 */
const MAX_PER_RUN = 2;

/** The scheduler owns no user row, so its audit actor carries a null id. */
const SCHEDULER_ACTOR = { id: null, email: "scheduler", role: "super_admin" };

type DrainActor = SessionUser | typeof SCHEDULER_ACTOR;

/** One executed campaign: counts only, never a recipient or a rendered body. */
interface DrainOutcome {
  id: string;
  name: string;
  sent: number;
  failed: number;
  error: string | null;
}

/** The bearer token the caller presented, or null when the header is absent. */
function presentedBearer(req: Request): string | null {
  const header = req.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  return token || null;
}

/**
 * Constant-time comparison of the presented bearer token against the
 * configured CRON_SECRET. Both sides are hashed first so the compare leaks no
 * length, and the configured secret is checked for non-emptiness BEFORE
 * hashing: a deployment with no CRON_SECRET rejects every token, including an
 * empty bearer, instead of comparing two empty strings.
 */
function cronSecretMatches(presented: string): boolean {
  const configured = env.cron.secret;
  if (!configured) return false;
  const expected = crypto.createHash("sha256").update(configured).digest();
  const actual = crypto.createHash("sha256").update(presented).digest();
  return crypto.timingSafeEqual(expected, actual);
}

/**
 * POST /api/admin/campaigns/due - send the campaigns whose schedule has come
 * due. Called by an external cron.
 *
 * The caller is EITHER a full-admin session OR a cron presenting
 * Authorization: Bearer $CRON_SECRET. A signed-in non-admin is refused
 * outright and never falls through to the secret path, so a low-privilege
 * session cannot drain campaigns by also sending a bearer token.
 *
 * `computeNextRunAt` / `isDue` remain the durable schedule contract - this
 * endpoint only reads it, so a deployment that never calls it simply leaves
 * schedules pending. Recipient addresses and rendered bodies live in the
 * delivery log; this response carries counts and first errors only.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  let actor: DrainActor | null = null;

  if (session) {
    if (!isFullAdmin(session.role)) return forbidden("Admin access required");
    actor = session;
  } else {
    const presented = presentedBearer(req);
    if (presented && cronSecretMatches(presented)) actor = SCHEDULER_ACTOR;
  }
  if (!actor) return unauthorized();

  // `general` takes an optional user id and falls back to the client IP, which
  // is all an unauthenticated cron caller has to key on.
  const rl = rateLimit.general(req, actor.id ?? undefined);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  // No body is required; `max` only ever narrows the work below the cap.
  const body = (await req.json().catch(() => ({}))) as { max?: unknown };
  const requested = Number(body.max);
  const max =
    Number.isFinite(requested) && requested >= 1 ? Math.min(Math.trunc(requested), MAX_PER_RUN) : MAX_PER_RUN;

  const outcomes: DrainOutcome[] = [];
  let sent = 0;
  let failed = 0;
  let skipped = 0;

  try {
    const campaigns = await listCampaigns();
    const due = campaigns.filter(isDue);
    const queue = due.slice(0, max);
    const remaining = due.length - queue.length;

    // Sequential on purpose: the per-campaign in-process guard inside the
    // service only stays meaningful while campaigns never race each other.
    for (const campaign of queue) {
      let outcome: DrainOutcome;
      try {
        const result = await executeCampaign(campaign.id, {});
        sent += result.sent;
        failed += result.failed;
        // Nothing was attempted at all (already running, cancelled, no
        // recipients, inactive template): a skip, not a failure.
        if (result.sent + result.failed === 0) skipped += 1;
        outcome = {
          id: campaign.id,
          name: campaign.name,
          sent: result.sent,
          failed: result.failed,
          error: result.errors[0] ?? null,
        };
      } catch (e) {
        // One campaign must never abort the drain: record its first error and
        // keep going so the rest of the queue still runs.
        failed += 1;
        outcome = {
          id: campaign.id,
          name: campaign.name,
          sent: 0,
          failed: 1,
          error: (e as Error)?.message ?? "Execution failed",
        };
      }
      outcomes.push(outcome);

      await writeAdminAudit({
        actor,
        action: "Executed scheduled email campaign",
        target: "campaigns",
        entity: "AppConfig",
        entityId: campaign.id,
        after: { name: outcome.name, sent: outcome.sent, failed: outcome.failed, error: outcome.error },
        req,
        severity: outcome.sent > 0 ? "warning" : "info",
      });
    }

    return ok({ processed: outcomes.length, sent, failed, skipped, remaining, results: outcomes });
  } catch {
    return fail("Drain failed", 500);
  }
}