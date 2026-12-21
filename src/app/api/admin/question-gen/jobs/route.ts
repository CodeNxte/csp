import { getSessionUser, isAdminRole, isFullAdmin } from "@/server/auth/auth";
import { ok, badRequest, unauthorized, forbidden, prismaError } from "@/lib/api-response";
import {
  listJobsWithCounts,
  seedJobsForAllSkills,
  updateJobConfig,
  getGenCenterStats,
  runBatchJobs,
  pauseJob,
  resumeJob,
  retryFailedJobs,
} from "@/lib/question-gen-jobs";
import { getSkillInventory } from "@/lib/skill-inventory";
import { writeAdminAudit } from "@/lib/admin-audit";

export const runtime = "nodejs";
export const maxDuration = 300;

/**
 * GET /api/admin/question-gen/jobs
 * Supports both:
 * 1. Default/legacy list: ?category=, ?status=, ?search=, ?skip=, ?take=, ?stats=true
 * 2. Unified Dynamic Skill Inventory: ?view=inventory&search=&classification=&role=&status=&page=&pageSize=
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");

  try {
    const url = new URL(req.url);
    const view = url.searchParams.get("view");

    if (view === "inventory") {
      const search = url.searchParams.get("search") ?? undefined;
      const classification = url.searchParams.get("classification") ?? undefined;
      const role = url.searchParams.get("role") ?? undefined;
      const status = url.searchParams.get("status") ?? undefined;
      const page = parseInt(url.searchParams.get("page") ?? "1", 10);
      const pageSize = parseInt(url.searchParams.get("pageSize") ?? "25", 10);

      const inventory = await getSkillInventory({
        search,
        classification,
        role,
        status,
        page,
        pageSize,
      });

      return ok(inventory);
    }

    const category = url.searchParams.get("category") ?? undefined;
    const status = url.searchParams.get("status") ?? undefined;
    const search = url.searchParams.get("search") ?? undefined;
    const skip = parseInt(url.searchParams.get("skip") ?? "0", 10);
    const take = parseInt(url.searchParams.get("take") ?? "200", 10);
    const includeStats = url.searchParams.get("stats") === "true";

    const [{ jobs, total }, stats] = await Promise.all([
      listJobsWithCounts({ category, status, search, skip, take }),
      includeStats ? getGenCenterStats() : Promise.resolve(null),
    ]);

    return ok({ jobs, total, ...(stats ? { stats } : {}) });
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * POST /api/admin/question-gen/jobs
 * Actions:
 * - seed_all | refresh_inventory
 * - generate_selected: { jobIds: number[] }
 * - generate_all_missing: { limit?: number }
 * - pause: { jobId: number }
 * - resume: { jobId: number }
 * - retry_failed
 * - update_config: { jobId: number, targetCount?: number, priority?: number, schedulerEnabled?: boolean }
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON body");
  }

  const action = String(body.action ?? "");

  if (action === "seed_all" || action === "refresh_inventory") {
    if (!isFullAdmin(session.role)) return forbidden("Full admin required");
    try {
      const created = await seedJobsForAllSkills();
      await writeAdminAudit({
        actor: { id: session.id, email: session.email, role: session.role },
        action: "question_gen.refresh_inventory",
        target: "question_gen_jobs",
        after: { created },
        severity: "info",
      });
      return ok({ created, message: `Discovered skills and synchronized generation jobs` });
    } catch (e) {
      return prismaError(e);
    }
  }

  if (action === "generate_selected") {
    if (!isFullAdmin(session.role)) return forbidden("Full admin required");
    const jobIds = Array.isArray(body.jobIds)
      ? body.jobIds.map((id) => Number(id)).filter((n) => Number.isFinite(n))
      : [];
    if (jobIds.length === 0) return badRequest("No valid jobIds provided");

    try {
      const batchResult = await runBatchJobs(jobIds, `admin:${session.id}`, { respectIdle: false });
      await writeAdminAudit({
        actor: { id: session.id, email: session.email, role: session.role },
        action: "question_gen.generate_selected",
        target: "question_gen_jobs",
        after: {
          jobCount: jobIds.length,
          completed: batchResult.completed,
          failed: batchResult.failed,
          totalInserted: batchResult.totalInserted,
        },
        severity: "info",
      });
      return ok({ batchResult });
    } catch (e) {
      return prismaError(e);
    }
  }

  if (action === "generate_all_missing") {
    if (!isFullAdmin(session.role)) return forbidden("Full admin required");

    try {
      // Refresh inventory first to get up-to-date missing skills
      await seedJobsForAllSkills();

      const { jobs } = await listJobsWithCounts({ skip: 0, take: 500 });
      const eligible = jobs.filter(
        (j) => (j.missingCount ?? 0) > 0 && j.status !== "running" && j.status !== "paused",
      );

      const maxLimit = typeof body.limit === "number" ? body.limit : 50;
      const toRun = eligible.slice(0, maxLimit).map((j) => j.id);

      if (toRun.length === 0) {
        return ok({ message: "All skills have satisfied their target counts", batchResult: { attempted: 0, completed: 0, failed: 0, totalInserted: 0, results: [] } });
      }

      const batchResult = await runBatchJobs(toRun, `admin:${session.id}`, { respectIdle: false });

      await writeAdminAudit({
        actor: { id: session.id, email: session.email, role: session.role },
        action: "question_gen.generate_all_missing",
        target: "question_gen_jobs",
        after: {
          eligibleCount: eligible.length,
          processedCount: toRun.length,
          completed: batchResult.completed,
          failed: batchResult.failed,
          totalInserted: batchResult.totalInserted,
        },
        severity: "info",
      });

      return ok({
        eligibleCount: eligible.length,
        batchResult,
      });
    } catch (e) {
      return prismaError(e);
    }
  }

  if (action === "pause") {
    if (!isFullAdmin(session.role)) return forbidden("Full admin required");
    const jobId = Number(body.jobId);
    if (!Number.isFinite(jobId)) return badRequest("jobId is required");

    try {
      await pauseJob(jobId);
      await writeAdminAudit({
        actor: { id: session.id, email: session.email, role: session.role },
        action: "question_gen.pause",
        target: "question_gen_jobs",
        entityId: String(jobId),
        severity: "info",
      });
      return ok({ message: "Job paused successfully" });
    } catch (e) {
      return prismaError(e);
    }
  }

  if (action === "resume") {
    if (!isFullAdmin(session.role)) return forbidden("Full admin required");
    const jobId = Number(body.jobId);
    if (!Number.isFinite(jobId)) return badRequest("jobId is required");

    try {
      await resumeJob(jobId);
      await writeAdminAudit({
        actor: { id: session.id, email: session.email, role: session.role },
        action: "question_gen.resume",
        target: "question_gen_jobs",
        entityId: String(jobId),
        severity: "info",
      });
      return ok({ message: "Job resumed successfully" });
    } catch (e) {
      return prismaError(e);
    }
  }

  if (action === "retry_failed") {
    if (!isFullAdmin(session.role)) return forbidden("Full admin required");

    try {
      const retryResult = await retryFailedJobs(`admin:${session.id}`);
      await writeAdminAudit({
        actor: { id: session.id, email: session.email, role: session.role },
        action: "question_gen.retry_failed",
        target: "question_gen_jobs",
        after: { retriedCount: retryResult.retriedCount },
        severity: "info",
      });
      return ok({ retryResult });
    } catch (e) {
      return prismaError(e);
    }
  }

  if (action === "update_config") {
    if (!isFullAdmin(session.role)) return forbidden("Full admin required");
    const jobId = typeof body.jobId === "number" ? body.jobId : parseInt(String(body.jobId), 10);
    if (!Number.isFinite(jobId)) return badRequest("jobId is required");

    const updates: { targetCount?: number; priority?: number; schedulerEnabled?: boolean; status?: string } = {};
    if (typeof body.targetCount === "number") updates.targetCount = body.targetCount;
    if (typeof body.priority === "number") updates.priority = Math.max(0, Math.min(100, body.priority));
    if (typeof body.schedulerEnabled === "boolean") updates.schedulerEnabled = body.schedulerEnabled;
    if (typeof body.status === "string") updates.status = body.status;

    try {
      await updateJobConfig(jobId, updates);
      await writeAdminAudit({
        actor: { id: session.id, email: session.email, role: session.role },
        action: "question_gen.update_config",
        target: "question_gen_jobs",
        entityId: String(jobId),
        after: updates,
        severity: "info",
      });
      return ok({ message: "Job configuration updated" });
    } catch (e) {
      return prismaError(e);
    }
  }

  return badRequest(`Unknown action: ${action}`);
}
