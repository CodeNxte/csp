import { getSessionUser, isAdminRole, isFullAdmin } from "@/server/auth/auth";
import { ok, badRequest, unauthorized, forbidden, prismaError } from "@/lib/api-response";
import {
  getSchedulerConfig,
  setSchedulerEnabled,
  setSchedulerTimezone,
  getSchedulerRuns,
  runScheduler,
} from "@/lib/scheduler";
import { writeAdminAudit } from "@/lib/admin-audit";

export const runtime = "nodejs";
export const maxDuration = 60;

/**
 * GET /api/admin/question-gen/scheduler
 * Returns scheduler config + recent run history. Admin access required.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");

  try {
    const [config, runs] = await Promise.all([
      getSchedulerConfig(),
      getSchedulerRuns(20),
    ]);
    return ok({ config, runs });
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * POST /api/admin/question-gen/scheduler
 * Actions:
 *   - toggle { enabled: boolean }
 *   - set_timezone { timezone: string }
 *   - manual_run { force: boolean } - triggers the scheduler immediately
 * Full admin only for all actions.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Full admin required");

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON body");
  }

  const action = String(body.action ?? "");

  if (action === "toggle") {
    const enabled = Boolean(body.enabled);
    await setSchedulerEnabled(enabled);
    await writeAdminAudit({
      actor: { id: session.id, email: session.email, role: session.role },
      action: "question_gen.scheduler_toggle",
      target: "scheduler_config",
      after: { enabled },
      severity: "info",
    });
    return ok({ enabled, message: `Scheduler ${enabled ? "enabled" : "disabled"}` });
  }

  if (action === "set_timezone") {
    const tz = String(body.timezone ?? "").trim();
    if (!tz) return badRequest("timezone is required");
    // Basic IANA timezone validation
    try {
      new Intl.DateTimeFormat("en", { timeZone: tz });
    } catch {
      return badRequest("Invalid IANA timezone string");
    }
    await setSchedulerTimezone(tz);
    await writeAdminAudit({
      actor: { id: session.id, email: session.email, role: session.role },
      action: "question_gen.set_timezone",
      target: "scheduler_config",
      after: { timezone: tz },
      severity: "info",
    });
    return ok({ timezone: tz });
  }

  if (action === "manual_run") {
    const result = await runScheduler({
      triggeredBy: `admin:${session.id}`,
      forceWindow: true, // admin-triggered: bypass time window
    });
    await writeAdminAudit({
      actor: { id: session.id, email: session.email, role: session.role },
      action: "question_gen.manual_run",
      target: "scheduler",
      after: result,
      severity: "info",
    });
    return ok({ runId: result.runId, skipped: result.skipped, result: result.result });
  }

  return badRequest(`Unknown action: ${action}`);
}
