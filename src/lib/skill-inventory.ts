import { prisma } from "@/lib/db";

export async function getSkillInventory(opts: {
  search?: string;
  classification?: string;
  role?: string;
  status?: string;
  page?: number;
  pageSize?: number;
} = {}) {
  const page = Math.max(1, opts.page || 1);
  const pageSize = Math.min(100, Math.max(1, opts.pageSize || 25));

  const [catalog, jobs, qCounts] = await Promise.all([
    prisma.skillCatalog.findMany({ orderBy: { name: "asc" } }),
    prisma.questionGenJob.findMany().catch(() => [] as Array<{ skillName: string; targetCount?: number; status?: string; priority?: number }>),
    prisma.skillQuestion.groupBy({ by: ["skillName"], _count: true }).catch(() => [] as Array<{ skillName: string; _count: number }>),
  ]);

  const jobMap = new Map<string, { skillName: string; targetCount?: number; status?: string; priority?: number }>(
    (jobs as Array<{ skillName: string; targetCount?: number; status?: string; priority?: number }>).map((j) => [j.skillName.toLowerCase(), j]),
  );
  const qMap = new Map<string, number>(
    (qCounts as Array<{ skillName: string; _count: number }>).map((q) => [q.skillName.toLowerCase(), Number(q._count || 0)]),
  );

  let items = catalog.map((s) => {
    const job = jobMap.get(s.name.toLowerCase());
    const questionCount = qMap.get(s.name.toLowerCase()) ?? 0;
    return {
      id: s.id,
      name: s.name,
      category: s.category,
      classification: s.category,
      relatedRoles: s.relatedRoles ?? [],
      questionCount,
      targetCount: job?.targetCount ?? s.questionTarget ?? 30,
      status: job?.status ?? s.status,
      priority: job?.priority ?? s.generationPriority ?? 50,
    };
  });

  if (opts.search?.trim()) {
    const q = opts.search.trim().toLowerCase();
    items = items.filter((i) => i.name.toLowerCase().includes(q) || i.category.toLowerCase().includes(q));
  }
  if (opts.classification && opts.classification !== "all") {
    items = items.filter((i) => i.category.toLowerCase() === opts.classification!.toLowerCase());
  }
  if (opts.role && opts.role !== "all") {
    const r = opts.role.toLowerCase();
    items = items.filter((i) => i.relatedRoles.some((rr) => rr.toLowerCase().includes(r)));
  }
  if (opts.status && opts.status !== "all") {
    items = items.filter((i) => i.status.toLowerCase() === opts.status!.toLowerCase());
  }

  const total = items.length;
  const paged = items.slice((page - 1) * pageSize, page * pageSize);
  return {
    items: paged,
    total,
    page,
    pageSize,
    pages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
