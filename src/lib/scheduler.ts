import { prisma } from "@/lib/db";
import { runBatchJobs } from "@/lib/question-gen-jobs";

export interface SchedulerConfig {
  enabled: boolean;
  timezone: string;
  cronExpression: string;
  lastRunAt: string | null;
}

const KEY = "question_gen_scheduler_config";

export async function getSchedulerConfig(): Promise<SchedulerConfig> {
  const row = await prisma.appConfig.findUnique({ where: { key: KEY } }).catch(() => null);
  if (row) {
    try {
      return JSON.parse(row.value) as SchedulerConfig;
    } catch {
      /* default */
    }
  }
  return {
    enabled: false,
    timezone: "Asia/Kolkata",
    cronExpression: "0 2 * * *",
    lastRunAt: null,
  };
}

export async function setSchedulerEnabled(enabled: boolean) {
  const cur = await getSchedulerConfig();
  const next = { ...cur, enabled };
  await prisma.appConfig.upsert({
    where: { key: KEY },
    create: { key: KEY, value: JSON.stringify(next), grp: "scheduler" },
    update: { value: JSON.stringify(next) },
  });
  return next;
}

export async function setSchedulerTimezone(timezone: string) {
  const cur = await getSchedulerConfig();
  const next = { ...cur, timezone };
  await prisma.appConfig.upsert({
    where: { key: KEY },
    create: { key: KEY, value: JSON.stringify(next), grp: "scheduler" },
    update: { value: JSON.stringify(next) },
  });
  return next;
}

export async function getSchedulerRuns(limit = 20) {
  const rows = await prisma.appConfig.findMany({ where: { grp: "scheduler_runs" }, take: limit }).catch(() => []);
  return rows.map((r) => {
    try {
      return JSON.parse(r.value);
    } catch {
      return { id: r.key, at: r.updatedAt };
    }
  });
}

export async function prepareSchedulerRun(_opts?: { triggeredBy?: string }) {
  const cfg = await getSchedulerConfig();
  return {
    ...cfg,
    runId: `prep_${Date.now()}`,
    skipped: false,
    prepared: true,
    result: { prepared: true },
  };
}

export async function runScheduler(opts: { force?: boolean; triggeredBy?: string; forceWindow?: boolean } = {}) {
  const cfg = await getSchedulerConfig();
  const runId = `run_${Date.now()}`;
  if (!cfg.enabled && !opts.force && !opts.forceWindow) {
    return { runId, skipped: true, reason: "Scheduler disabled", result: { ran: 0 } };
  }
  const batch = await runBatchJobs(5, opts.triggeredBy);
  const now = new Date().toISOString();
  await prisma.appConfig.upsert({
    where: { key: KEY },
    create: { key: KEY, value: JSON.stringify({ ...cfg, lastRunAt: now }), grp: "scheduler" },
    update: { value: JSON.stringify({ ...cfg, lastRunAt: now }) },
  });
  return { runId, skipped: false, ran: batch.ran, at: now, result: batch };
}
