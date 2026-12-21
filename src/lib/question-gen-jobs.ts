import "server-only";

import { prisma } from "@/server/db";
import {
  ensureSkillQuestionBank,
  countSkillBankQuestions,
  skillTierCounts,
} from "./question-bank";
import {
  resolveSkillBankPolicy,
  computeBankPlan,
  GENERAL_SKILL_BANK_POLICY,
  TOOL_BANK_POLICY,
  type BankPolicy,
} from "./bank-policy";
import { checkSystemActivity } from "./idle-tracker";
import { getTargetForClassification, type SkillClassification } from "./skill-inventory";

// ── Types ─────────────────────────────────────────────────────────────────

export interface GenJobRow {
  id: number;
  skillCatalogId: number;
  skillName: string;
  category: string;
  targetCount: number;
  priority: number;
  status: string;
  lastRunAt: Date | null;
  lastRunBy: string | null;
  lastModel: string | null;
  lastInserted: number;
  lastError: string | null;
  totalInserted: number;
  schedulerEnabled: boolean;
  createdAt: Date;
  updatedAt: Date;
  // computed on read
  approvedCount?: number;
  missingCount?: number;
}

export interface RunJobResult {
  jobId: number;
  skillName: string;
  targetCount: number;
  approvedBefore: number;
  approvedAfter: number;
  inserted: number;
  model: string | null;
  shortfall: boolean;
  status: "complete" | "shortfall" | "failed" | "deferred";
  error?: string;
  reason?: string;
}

// ── Default targets by category ──────────────────────────────────────────

export function defaultTargetForCategory(category: string): number {
  const cat = (category || "").toLowerCase();
  if (cat.includes("core")) {
    return 200;
  }
  if (
    cat === "framework" ||
    cat === "tool" ||
    cat.includes("tool") ||
    cat.includes("devops") ||
    cat.includes("framework") ||
    cat.includes("normal") ||
    cat.includes("advanced")
  ) {
    return TOOL_BANK_POLICY.capacity; // 50
  }
  return GENERAL_SKILL_BANK_POLICY.capacity; // 200 fallback
}

// ── Upsert a job for a given SkillCatalog entry ───────────────────────────

export async function upsertJobForSkill(
  skillCatalogId: number,
  skillName: string,
  category: string,
  priority = 50,
): Promise<GenJobRow> {
  const existing = await prisma.questionGenJob.findUnique({
    where: { skillCatalogId },
  });
  if (existing) return existing as GenJobRow;

  const target = defaultTargetForCategory(category);
  return prisma.questionGenJob.create({
    data: {
      skillCatalogId,
      skillName,
      category,
      targetCount: target,
      priority,
      status: "pending",
      schedulerEnabled: true,
    },
  }) as Promise<GenJobRow>;
}

// ── Seed jobs for all SkillCatalog entries ─────────────────────────────────

export async function seedJobsForAllSkills(): Promise<number> {
  const skills = await prisma.skillCatalog.findMany({
    where: { status: "active" },
    select: { id: true, name: true, category: true, generationPriority: true, questionTarget: true },
  });

  const safeSkills = Array.isArray(skills) ? skills : [];
  let created = 0;
  for (const skill of safeSkills) {
    const exists = await prisma.questionGenJob.findUnique({
      where: { skillCatalogId: skill.id },
    });
    if (!exists) {
      const target = skill.questionTarget > 0 ? skill.questionTarget : defaultTargetForCategory(skill.category);
      await prisma.questionGenJob.create({
        data: {
          skillCatalogId: skill.id,
          skillName: skill.name,
          category: skill.category,
          targetCount: target,
          priority: skill.generationPriority ?? 50,
          status: "pending",
          schedulerEnabled: true,
        },
      });
      created++;
    }
  }
  return created;
}

// ── List jobs with live question counts ───────────────────────────────────

export async function listJobsWithCounts(opts?: {
  category?: string;
  status?: string;
  search?: string;
  skip?: number;
  take?: number;
}): Promise<{ jobs: GenJobRow[]; total: number }> {
  const where: Record<string, unknown> = {};
  if (opts?.status && opts.status !== "all") where.status = opts.status;
  if (opts?.category && opts.category !== "all") {
    where.category = { contains: opts.category, mode: "insensitive" };
  }
  if (opts?.search) {
    const s = opts.search.trim();
    where.skillName = { contains: s, mode: "insensitive" };
  }

  const [total, rows] = await Promise.all([
    prisma.questionGenJob.count({ where }),
    prisma.questionGenJob.findMany({
      where,
      orderBy: [{ priority: "desc" }, { skillName: "asc" }],
      skip: opts?.skip ?? 0,
      take: opts?.take ?? 200,
    }),
  ]);

  const safeRows = Array.isArray(rows) ? rows : [];
  const jobs = await Promise.all(
    safeRows.map(async (row) => {
      const approved = await countSkillBankQuestions(row.skillName);
      const missing = Math.max(0, row.targetCount - approved);
      return {
        ...row,
        approvedCount: approved,
        missingCount: missing,
      } as GenJobRow;
    }),
  );

  return { jobs, total };
}

// ── Run a single generation job ───────────────────────────────────────────

export async function runJob(
  jobId: number,
  triggeredBy: string,
  options?: { respectIdle?: boolean },
): Promise<RunJobResult> {
  const job = await prisma.questionGenJob.findUnique({ where: { id: jobId } });
  if (!job) throw new Error(`Job ${jobId} not found`);

  // If paused, skip
  if (job.status === "paused") {
    const count = await countSkillBankQuestions(job.skillName);
    return {
      jobId,
      skillName: job.skillName,
      targetCount: job.targetCount,
      approvedBefore: count,
      approvedAfter: count,
      inserted: 0,
      model: null,
      shortfall: false,
      status: "deferred",
      reason: "Job is paused",
    };
  }

  // Priority check: if respectIdle is requested and system is busy, defer
  if (options?.respectIdle) {
    const activity = await checkSystemActivity();
    if (!activity.isIdle) {
      const busyCount = await countSkillBankQuestions(job.skillName);
      return {
        jobId,
        skillName: job.skillName,
        targetCount: job.targetCount,
        approvedBefore: busyCount,
        approvedAfter: busyCount,
        inserted: 0,
        model: null,
        shortfall: false,
        status: "deferred",
        reason: activity.message,
      };
    }
  }

  const approvedBefore = await countSkillBankQuestions(job.skillName);

  // If already at or above target, mark complete and return without AI calls
  if (approvedBefore >= job.targetCount) {
    await prisma.questionGenJob.update({
      where: { id: jobId },
      data: { status: "complete", lastRunAt: new Date(), lastRunBy: triggeredBy, lastError: null },
    });
    return {
      jobId,
      skillName: job.skillName,
      targetCount: job.targetCount,
      approvedBefore,
      approvedAfter: approvedBefore,
      inserted: 0,
      model: null,
      shortfall: false,
      status: "complete",
    };
  }

  // Mark running
  await prisma.questionGenJob.update({
    where: { id: jobId },
    data: { status: "running", lastRunAt: new Date(), lastRunBy: triggeredBy, lastError: null },
  });

  const policy: BankPolicy = await resolveSkillBankPolicy(job.skillName);
  let inserted = 0;
  let lastModel: string | null = null;
  let anyShortfall = false;
  let errorMsg: string | undefined;

  try {
    for (const difficulty of ["Easy", "Medium", "Hard"] as const) {
      const currentBankTotal = await countSkillBankQuestions(job.skillName);
      if (currentBankTotal >= job.targetCount) break;

      const counts = await skillTierCounts(job.skillName);
      const plan = computeBankPlan(policy, counts, currentBankTotal);
      const needed = Math.min(plan.deficits[difficulty], job.targetCount - currentBankTotal);
      if (needed <= 0) continue;

      const result = await ensureSkillQuestionBank(
        { skillName: job.skillName, topic: null, difficulty },
        needed,
      );
      inserted += result.inserted;
      if (result.model) lastModel = result.model;
      if (result.shortfall) anyShortfall = true;
    }

    const approvedAfter = await countSkillBankQuestions(job.skillName);
    const finalMissing = Math.max(0, job.targetCount - approvedAfter);
    const statusResult: RunJobResult["status"] =
      finalMissing === 0 ? "complete" : anyShortfall ? "shortfall" : "complete";

    await prisma.questionGenJob.update({
      where: { id: jobId },
      data: {
        status: finalMissing === 0 ? "complete" : "pending",
        lastInserted: inserted,
        lastModel: lastModel ?? undefined,
        lastError: null,
        totalInserted: { increment: inserted },
      },
    });

    return {
      jobId,
      skillName: job.skillName,
      targetCount: job.targetCount,
      approvedBefore,
      approvedAfter,
      inserted,
      model: lastModel,
      shortfall: anyShortfall,
      status: statusResult,
    };
  } catch (err) {
    errorMsg = err instanceof Error ? err.message : String(err);
    await prisma.questionGenJob.update({
      where: { id: jobId },
      data: {
        status: "failed",
        lastInserted: inserted,
        lastError: errorMsg,
        totalInserted: { increment: inserted },
      },
    });
    return {
      jobId,
      skillName: job.skillName,
      targetCount: job.targetCount,
      approvedBefore,
      approvedAfter: approvedBefore + inserted,
      inserted,
      model: lastModel,
      shortfall: true,
      status: "failed",
      error: errorMsg,
    };
  }
}

// ── Run bounded batch generation ──────────────────────────────────────────

export async function runBatchJobs(
  jobIds: number[],
  triggeredBy: string,
  options?: { respectIdle?: boolean },
): Promise<{
  attempted: number;
  completed: number;
  failed: number;
  deferred: number;
  totalInserted: number;
  results: RunJobResult[];
}> {
  const results: RunJobResult[] = [];
  let attempted = 0;
  let completed = 0;
  let failed = 0;
  let deferred = 0;
  let totalInserted = 0;

  for (const id of jobIds) {
    attempted++;
    try {
      const res = await runJob(id, triggeredBy, options);
      results.push(res);
      totalInserted += res.inserted;
      if (res.status === "complete") completed++;
      else if (res.status === "failed") failed++;
      else if (res.status === "deferred") deferred++;
    } catch (err) {
      failed++;
      results.push({
        jobId: id,
        skillName: `Job #${id}`,
        targetCount: 0,
        approvedBefore: 0,
        approvedAfter: 0,
        inserted: 0,
        model: null,
        shortfall: true,
        status: "failed",
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { attempted, completed, failed, deferred, totalInserted, results };
}

// ── Pause and resume job actions ──────────────────────────────────────────

export async function pauseJob(jobId: number): Promise<void> {
  await prisma.questionGenJob.update({
    where: { id: jobId },
    data: { status: "paused" },
  });
}

export async function resumeJob(jobId: number): Promise<void> {
  await prisma.questionGenJob.update({
    where: { id: jobId },
    data: { status: "pending" },
  });
}

// ── Retry all eligible failed jobs ────────────────────────────────────────

export async function retryFailedJobs(triggeredBy: string): Promise<{
  retriedCount: number;
  results: RunJobResult[];
}> {
  const failedJobs = await prisma.questionGenJob.findMany({
    where: { status: "failed" },
    select: { id: true },
  });

  const ids = failedJobs.map((j) => j.id);
  const batch = await runBatchJobs(ids, triggeredBy);
  return { retriedCount: ids.length, results: batch.results };
}

// ── Resolve or create a canonical skill for a user-added skill ────────────

export async function ensureSkillCatalogEntry(
  rawName: string,
  category: string,
  relatedRoles: string[] = [],
  classification?: SkillClassification,
): Promise<{ skillCatalogId: number; created: boolean }> {
  const trimmed = rawName.trim();
  if (!trimmed) throw new Error("Empty skill name");

  let found = await prisma.skillCatalog.findFirst({
    where: {
      OR: [
        { name: { equals: trimmed, mode: "insensitive" } },
      ],
    },
    select: { id: true, name: true, category: true },
  });

  const target = classification
    ? getTargetForClassification(classification)
    : defaultTargetForCategory(category);

  if (!found) {
    found = await prisma.skillCatalog.create({
      data: {
        name: trimmed,
        category,
        relatedRoles,
        questionTarget: target,
        generationPriority: classification === "Core" ? 80 : 40,
        status: "active",
      },
      select: { id: true, name: true, category: true },
    });
    await upsertJobForSkill(found.id, found.name, found.category, classification === "Core" ? 80 : 40);
    return { skillCatalogId: found.id, created: true };
  }

  await upsertJobForSkill(found.id, found.name, found.category);
  return { skillCatalogId: found.id, created: false };
}

// ── Update job target and priority ────────────────────────────────────────

export async function updateJobConfig(
  jobId: number,
  updates: { targetCount?: number; priority?: number; schedulerEnabled?: boolean; status?: string },
): Promise<void> {
  await prisma.questionGenJob.update({
    where: { id: jobId },
    data: {
      ...(updates.targetCount !== undefined && { targetCount: updates.targetCount }),
      ...(updates.priority !== undefined && { priority: updates.priority }),
      ...(updates.schedulerEnabled !== undefined && { schedulerEnabled: updates.schedulerEnabled }),
      ...(updates.status !== undefined && { status: updates.status }),
    },
  });
}

// ── Dashboard summary stats ───────────────────────────────────────────────

export interface GenCenterStats {
  totalSkills: number;
  skillsMeetingTarget: number;
  skillsNeedingQuestions: number;
  totalApproved: number;
  pendingJobs: number;
  failedJobs: number;
  runningJobs: number;
  pausedJobs: number;
}

export async function getGenCenterStats(): Promise<GenCenterStats> {
  const [totalSkills, pendingJobs, failedJobs, runningJobs, pausedJobs, totalApproved, completedJobs] =
    await Promise.all([
      prisma.questionGenJob.count(),
      prisma.questionGenJob.count({ where: { status: "pending" } }),
      prisma.questionGenJob.count({ where: { status: "failed" } }),
      prisma.questionGenJob.count({ where: { status: "running" } }),
      prisma.questionGenJob.count({ where: { status: "paused" } }),
      prisma.skillQuestion.count({ where: { status: "active" } }),
      prisma.questionGenJob.count({ where: { status: "complete" } }),
    ]);

  return {
    totalSkills,
    skillsMeetingTarget: completedJobs,
    skillsNeedingQuestions: totalSkills - completedJobs,
    totalApproved,
    pendingJobs,
    failedJobs,
    runningJobs,
    pausedJobs,
  };
}
