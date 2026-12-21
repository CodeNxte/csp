import "server-only";

import { prisma } from "@/server/db";
import { runJob, listJobsWithCounts, seedJobsForAllSkills } from "./question-gen-jobs";

// ── Configuration constants ────────────────────────────────────────────────
// Window: 1:00 AM – 5:00 AM in the configured timezone.
// Timezone is stored in AppConfig key "scheduler_timezone" (IANA tz string).

const SCHEDULER_ENABLED_KEY = "question_gen_scheduler_enabled";
const SCHEDULER_TZ_KEY = "question_gen_scheduler_timezone";
const DEFAULT_TZ = "Asia/Kolkata";
const WINDOW_START_HOUR = 1; // 01:00
const WINDOW_END_HOUR = 5; // 05:00

// In-process lock to prevent concurrent runs in the same process
let schedulerLock = false;

// ── AppConfig helpers ─────────────────────────────────────────────────────

async function getConfig(key: string, fallback: string): Promise<string> {
  try {
    const row = await prisma.appConfig.findUnique({ where: { key } });
    return row?.value ?? fallback;
  } catch {
    return fallback;
  }
}

async function setConfig(key: string, value: string, label?: string): Promise<void> {
  await prisma.appConfig.upsert({
    where: { key },
    create: { key, value, label: label ?? key, grp: "question_gen" },
    update: { value },
  });
}

// ── Time window enforcement ────────────────────────────────────────────────

function isInsideWindow(tz: string): boolean {
  try {
    const now = new Date();
    const localHour = parseInt(
      now.toLocaleString("en-US", { hour: "numeric", hour12: false, timeZone: tz }),
      10,
    );
    return localHour >= WINDOW_START_HOUR && localHour < WINDOW_END_HOUR;
  } catch {
    return false;
  }
}

// ── Scheduler public API ───────────────────────────────────────────────────

export interface SchedulerConfig {
  enabled: boolean;
  timezone: string;
  windowStart: number;
  windowEnd: number;
}

export async function getSchedulerConfig(): Promise<SchedulerConfig> {
  const [enabledStr, tz] = await Promise.all([
    getConfig(SCHEDULER_ENABLED_KEY, "true"),
    getConfig(SCHEDULER_TZ_KEY, DEFAULT_TZ),
  ]);
  return {
    enabled: enabledStr !== "false",
    timezone: tz,
    windowStart: WINDOW_START_HOUR,
    windowEnd: WINDOW_END_HOUR,
  };
}

export async function setSchedulerEnabled(enabled: boolean): Promise<void> {
  await setConfig(
    SCHEDULER_ENABLED_KEY,
    enabled ? "true" : "false",
    "Question Gen Scheduler Enabled",
  );
}

export async function setSchedulerTimezone(tz: string): Promise<void> {
  await setConfig(SCHEDULER_TZ_KEY, tz, "Question Gen Scheduler Timezone");
}

export interface SchedulerRunSummary {
  id: number;
  startedAt: Date;
  finishedAt: Date | null;
  status: string;
  skillsProcessed: number;
  questionsAdded: number;
  jobsAttempted: number;
  jobsFailed: number;
  triggeredBy: string;
  errorSummary: string | null;
}

export async function getSchedulerRuns(limit = 10): Promise<SchedulerRunSummary[]> {
  return prisma.schedulerRun.findMany({
    orderBy: { startedAt: "desc" },
    take: limit,
    select: {
      id: true,
      startedAt: true,
      finishedAt: true,
      status: true,
      skillsProcessed: true,
      questionsAdded: true,
      jobsAttempted: true,
      jobsFailed: true,
      triggeredBy: true,
      errorSummary: true,
    },
  });
}

// ── Main scheduler runner ─────────────────────────────────────────────────
// Can be called from: cron endpoint (CRON_SECRET guard), manual admin trigger,
// or nightly process timer. Enforces window check unless forcedRun=true.

export async function runScheduler(opts?: {
  triggeredBy?: string;
  forceWindow?: boolean; // skip window check (manual admin run)
  maxJobs?: number;
}): Promise<{ runId: number; skipped?: string; result?: string }> {
  const triggeredBy = opts?.triggeredBy ?? "scheduler";

  // In-process mutex
  if (schedulerLock) {
    return { runId: 0, skipped: "Already running in this process" };
  }

  const config = await getSchedulerConfig();

  // Enabled check
  if (!config.enabled && !opts?.forceWindow) {
    return { runId: 0, skipped: "Scheduler is disabled" };
  }

  // Time-window check (skip for manual admin runs)
  if (!opts?.forceWindow && !isInsideWindow(config.timezone)) {
    return { runId: 0, skipped: `Outside 01:00–05:00 ${config.timezone} window` };
  }

  // DB-level overlap check: if another instance left a "running" record < 6h old,
  // skip to avoid parallel execution
  const recentRun = await prisma.schedulerRun.findFirst({
    where: {
      status: "running",
      startedAt: { gte: new Date(Date.now() - 6 * 60 * 60 * 1000) },
    },
    orderBy: { startedAt: "desc" },
  });
  if (recentRun && !opts?.forceWindow) {
    return { runId: recentRun.id, skipped: "Another run is already in progress" };
  }

  schedulerLock = true;

  // Create the scheduler run record
  const runRecord = await prisma.schedulerRun.create({
    data: { status: "running", triggeredBy },
  });

  const detailLog: Array<{
    skill: string;
    inserted: number;
    status: string;
    error?: string;
  }> = [];
  let skillsProcessed = 0;
  let questionsAdded = 0;
  let jobsAttempted = 0;
  let jobsFailed = 0;

  try {
    // Select eligible jobs: pending or failed, sorted by priority desc
    const { jobs } = await listJobsWithCounts({
      skip: 0,
      take: opts?.maxJobs ?? 100,
    });

    // Filter to jobs that need work and are scheduler-eligible
    const eligible = jobs.filter(
      (j) =>
        j.schedulerEnabled &&
        (j.missingCount ?? 0) > 0 &&
        j.status !== "running",
    );

    for (const job of eligible) {
      // Respect the time window during processing (check each iteration)
      if (!opts?.forceWindow && !isInsideWindow(config.timezone)) {
        break; // cutoff reached; persist remaining as pending
      }

      jobsAttempted++;
      try {
        const result = await runJob(job.id, triggeredBy);
        questionsAdded += result.inserted;
        skillsProcessed++;
        if (result.status === "failed") jobsFailed++;
        detailLog.push({
          skill: job.skillName,
          inserted: result.inserted,
          status: result.status,
          error: result.error,
        });
      } catch (err) {
        jobsFailed++;
        const errMsg = err instanceof Error ? err.message : String(err);
        detailLog.push({ skill: job.skillName, inserted: 0, status: "failed", error: errMsg });
      }
    }

    await prisma.schedulerRun.update({
      where: { id: runRecord.id },
      data: {
        finishedAt: new Date(),
        status: jobsFailed > 0 && skillsProcessed === 0 ? "failed" : "complete",
        skillsProcessed,
        questionsAdded,
        jobsAttempted,
        jobsFailed,
        meta: { jobs: detailLog } as object,
      },
    });

    return { runId: runRecord.id, result: `Processed ${skillsProcessed} skills, added ${questionsAdded} questions` };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    await prisma.schedulerRun.update({
      where: { id: runRecord.id },
      data: {
        finishedAt: new Date(),
        status: "failed",
        skillsProcessed,
        questionsAdded,
        jobsAttempted,
        jobsFailed,
        errorSummary: errMsg,
        meta: { jobs: detailLog } as object,
      },
    });
    return { runId: runRecord.id, skipped: errMsg };
  } finally {
    schedulerLock = false;
  }
}

// ── Prepare-only scheduler pass (P2 policy) ────────────────────────────────
// The nightly cron MUST NOT generate questions. Preparation only keeps the
// candidate list fresh: seed job rows for active skills, recompute live
// approved/missing counts and record eligible candidates on the SchedulerRun
// row. Actual generation continues to require an explicit full-admin action
// (POST /api/admin/question-gen/jobs/[id]/run - "Run job(s)").

export interface PreparedCandidate {
  jobId: number;
  skillName: string;
  category: string;
  priority: number;
  /** QuestionGenJob.status at preparation time (existing status values). */
  jobStatus: string;
  targetCount: number;
  approvedCount: number;
  missingCount: number;
}

export async function prepareSchedulerRun(opts?: {
  triggeredBy?: string;
  maxJobs?: number;
}): Promise<{
  runId: number;
  skipped?: string;
  prepared?: PreparedCandidate[];
  result?: string;
}> {
  const triggeredBy = opts?.triggeredBy ?? "cron";

  // In-process mutex - shared with the generation runner so a prepare pass
  // and a generation run can never overlap in one process.
  if (schedulerLock) {
    return { runId: 0, skipped: "Already running in this process" };
  }

  const config = await getSchedulerConfig();

  // Enabled check (same flag as the generation scheduler).
  if (!config.enabled) {
    return { runId: 0, skipped: "Scheduler is disabled" };
  }

  // Time-window check - cron calls respect the same 01:00–05:00 window.
  if (!isInsideWindow(config.timezone)) {
    return { runId: 0, skipped: `Outside 01:00–05:00 ${config.timezone} window` };
  }

  // DB-level overlap check: same guard as the generation runner, so a
  // prepare pass and a generation run exclude each other.
  const recentRun = await prisma.schedulerRun.findFirst({
    where: {
      status: "running",
      startedAt: { gte: new Date(Date.now() - 6 * 60 * 60 * 1000) },
    },
    orderBy: { startedAt: "desc" },
  });
  if (recentRun) {
    return { runId: recentRun.id, skipped: "Another run is already in progress" };
  }

  schedulerLock = true;

  const runRecord = await prisma.schedulerRun.create({
    data: { status: "running", triggeredBy },
  });

  try {
    // 1. Refresh the candidate list: seed a job row for every active skill
    //    that lacks one. seedJobsForAllSkills skips existing rows (unique
    //    skillCatalogId), so repeated nightly runs are idempotent.
    const seeded = await seedJobsForAllSkills();

    // 2. Recompute live counts and select eligible candidates by the same
    //    rules the generation runner applies - read-only, no execution.
    const { jobs } = await listJobsWithCounts({
      skip: 0,
      take: opts?.maxJobs ?? 100,
    });
    const eligible = jobs.filter(
      (j) =>
        j.schedulerEnabled &&
        (j.missingCount ?? 0) > 0 &&
        j.status !== "running",
    );
    const prepared: PreparedCandidate[] = eligible.map((j) => ({
      jobId: j.id,
      skillName: j.skillName,
      category: j.category,
      priority: j.priority,
      jobStatus: j.status,
      targetCount: j.targetCount,
      approvedCount: j.approvedCount ?? 0,
      missingCount: j.missingCount ?? 0,
    }));

    await prisma.schedulerRun.update({
      where: { id: runRecord.id },
      data: {
        finishedAt: new Date(),
        status: "complete",
        skillsProcessed: 0,
        questionsAdded: 0,
        jobsAttempted: 0,
        jobsFailed: 0,
        meta: { jobs: [], candidates: prepared, seededNewJobs: seeded, prepared: true } as object,
      },
    });

    return {
      runId: runRecord.id,
      prepared,
      result: `Prepared ${prepared.length} eligible candidate${prepared.length === 1 ? "" : "s"} (seeded ${seeded} new job${seeded === 1 ? "" : "s"}); generation awaits the admin Run action`,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    await prisma.schedulerRun.update({
      where: { id: runRecord.id },
      data: {
        finishedAt: new Date(),
        status: "failed",
        skillsProcessed: 0,
        questionsAdded: 0,
        jobsAttempted: 0,
        jobsFailed: 0,
        errorSummary: errMsg,
        meta: { jobs: [], prepared: true } as object,
      },
    });
    return { runId: runRecord.id, skipped: errMsg };
  } finally {
    schedulerLock = false;
  }
}
