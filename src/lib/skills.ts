import { prisma } from "@/server/db";

export interface DerivedSkillItem {
  id: number;
  name: string;
  category: string;
  description: string;
  status: string;
  levels: unknown;
  prerequisites: string[];
  resources: unknown;
}

export async function getDerivedSkills(category?: string, search?: string): Promise<DerivedSkillItem[]> {
  const all = await prisma.skillCatalog.findMany({
    where: { status: "active" },
    orderBy: { name: "asc" },
  });
  let filtered = all;
  if (category && category !== "all") {
    filtered = filtered.filter((s) => s.category.toLowerCase() === category.toLowerCase());
  }
  if (search?.trim()) {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(
      (s) => s.name.toLowerCase().includes(q) || (s.description || "").toLowerCase().includes(q),
    );
  }
  return filtered.map((s) => ({
    ...s,
    prerequisites: Array.isArray(s.dependsOn) ? s.dependsOn : [],
    resources: s.learningResources ?? null,
  }));
}

export async function getDerivedSkillCategories() {
  const all = await prisma.skillCatalog.findMany({
    where: { status: "active" },
    select: { category: true },
  });
  const counts = new Map<string, number>();
  for (const s of all) {
    counts.set(s.category, (counts.get(s.category) ?? 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
