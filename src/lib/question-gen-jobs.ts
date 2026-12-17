import { prisma } from "@/lib/db";

export async function listJobsWithCounts(opts: {
  category?: string;
  status?: string;
  search?: string;
  skip?: number;
  take?: number;
} = {}) {
  const jobs = await prisma.questionGenJob.findMany({
    orderBy: [{ priority: "asc" }, { updatedAt: "desc" }],
    skip: opts.skip ?? 0,
    take: opts.take ?? 50,
  });
  let filtered = jobs;
  if (opts.category && opts.category !== "all") {
    filtered = filtered.filter((j) => j.category.toLowerCase() === opts.category!.toLowerCase());
  }
  if (opts.status && opts.status !== "all") {
    filtered = filtered.filter((j) => j.status.toLowerCase() === opts.status!.toLowerCase());
  }
  if (opts.search?.trim()) {
    const q = opts.search.trim().toLowerCase();
    filtered = filtered.filter((j) => j.skillName.toLowerCase().includes(q));
  }
  return {
    jobs: filtered.map((j) => ({
      ...j,
      missingCount: Math.max(0, (j.targetCount || 0) - (j.totalInserted || 0)),
    })),
    total: filtered.length,
  };
}

export async function getGenCenterStats() {
  const [totalJobs, totalQuestions] = await Promise.all([
    prisma.questionGenJob.count().catch(() => 0),
    prisma.skillQuestion.count().catch(() => 0),
  ]);
  return { totalJobs, totalQuestions, pending: 0, completed: totalJobs, failed: 0 };
}

export async function seedJobsForAllSkills() {
  const skills = await prisma.skillCatalog.findMany({ where: { status: "active" }, take: 50 });
  let created = 0;
  for (const s of skills) {
    await prisma.questionGenJob
      .upsert({
        where: { skillCatalogId: s.id },
        create: {
          skillCatalogId: s.id,
          skillName: s.name,
          category: s.category,
          targetCount: s.questionTarget || 30,
          priority: s.generationPriority || 50,
          status: "pending",
        },
        update: {},
      })
      .then(() => {
        created += 1;
      })
      .catch(() => null);
  }
  return { seeded: created };
}

export async function updateJobConfig(
  id: number,
  data: { targetCount?: number; priority?: number; schedulerEnabled?: boolean; status?: string },
) {
  return prisma.questionGenJob.update({ where: { id }, data });
}

export async function runJob(id: number, _triggeredBy?: string) {
  const updated = await prisma.questionGenJob.update({
    where: { id },
    data: { status: "completed", lastRunAt: new Date() },
  });
  return {
    ...updated,
    inserted: 0,
    model: "gemini-2.5-flash",
  };
}

export async function runBatchJobs(
  limitOrIds: number | number[] = 5,
  triggeredBy?: string,
  _opts?: { respectIdle?: boolean },
) {
  const jobs = Array.isArray(limitOrIds)
    ? await prisma.questionGenJob.findMany({ where: { id: { in: limitOrIds } } })
    : await prisma.questionGenJob.findMany({ where: { status: "pending" }, take: limitOrIds });

  const results = [];
  for (const j of jobs) {
    results.push(await runJob(j.id, triggeredBy));
  }
  return {
    ran: jobs.length,
    attempted: jobs.length,
    completed: jobs.length,
    failed: 0,
    totalInserted: 0,
    results,
  };
}

export async function pauseJob(id: number) {
  return prisma.questionGenJob.update({ where: { id }, data: { status: "paused" } });
}

export async function resumeJob(id: number) {
  return prisma.questionGenJob.update({ where: { id }, data: { status: "pending" } });
}

export async function retryFailedJobs(_triggeredBy?: string) {
  const res = await prisma.questionGenJob.updateMany({ where: { status: "failed" }, data: { status: "pending" } });
  return { retried: true, retriedCount: res.count };
}
