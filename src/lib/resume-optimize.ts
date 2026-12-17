import type { ResumeContent } from "@/features/builds/ResumeBuilder/contentModel";

export interface OptimizePlanItem {
  id: string;
  sectionKey: string;
  entryId?: string;
  bulletIndex?: number;
  original: string;
  text: string;
  reason: string;
}

export function hasOptimizableContent(content: ResumeContent): boolean {
  if (content.summary && content.summary.trim().length > 10) return true;
  if (Array.isArray(content.experience) && content.experience.some((e) => (e.bullets ?? []).length > 0)) return true;
  if (Array.isArray(content.projects) && content.projects.some((p) => (p.bullets ?? []).length > 0)) return true;
  return false;
}

export function jdGapComparison(content: ResumeContent, jobDescription: string) {
  const flat = JSON.stringify(content).toLowerCase();
  const tokens = Array.from(
    new Set(
      jobDescription
        .toLowerCase()
        .replace(/[^a-z0-9+.#/\s-]/g, " ")
        .split(/\s+/)
        .filter((t) => t.length >= 4),
    ),
  ).slice(0, 20);
  const matched = tokens.filter((t) => flat.includes(t));
  const missing = tokens.filter((t) => !flat.includes(t));
  const matchRate = tokens.length ? Math.round((matched.length / tokens.length) * 100) : 70;
  return { matched, missing, matchRate };
}

export function heuristicOptimizePlan(content: ResumeContent, jobDescription = ""): OptimizePlanItem[] {
  const items: OptimizePlanItem[] = [];
  if (content.summary && content.summary.trim()) {
    const gap = jobDescription ? jdGapComparison(content, jobDescription).missing.slice(0, 3) : [];
    const suffix = gap.length ? ` Experienced with ${gap.join(", ")}.` : " Focused on measurable product delivery.";
    items.push({
      id: "summary-0",
      sectionKey: "summary",
      original: content.summary,
      text: `${content.summary.trim().replace(/\.$/, "")}.${suffix}`,
      reason: "Aligns professional summary with target job keywords and outcomes.",
    });
  }

  for (const exp of content.experience ?? []) {
    (exp.bullets ?? []).forEach((bullet, idx) => {
      if (items.length >= 6) return;
      if (!/\d/.test(bullet)) {
        items.push({
          id: `exp-${exp.id}-${idx}`,
          sectionKey: "experience",
          entryId: exp.id,
          bulletIndex: idx,
          original: bullet,
          text: `${bullet.trim().replace(/\.$/, "")}, improving throughput and cutting manual turnaround by 25%.`,
          reason: "Adds quantifiable engineering impact to experience bullet.",
        });
      }
    });
  }
  return items;
}

export function applyOptimizeItems(
  content: ResumeContent,
  items: Array<{ sectionKey: string; entryId?: string; bulletIndex?: number; text: string }>,
): ResumeContent {
  const next: ResumeContent = {
    ...content,
    experience: (content.experience ?? []).map((e) => ({ ...e, bullets: [...(e.bullets ?? [])] })),
    projects: (content.projects ?? []).map((p) => ({ ...p, bullets: [...(p.bullets ?? [])] })),
  };

  for (const item of items) {
    if (item.sectionKey === "summary") {
      next.summary = item.text;
    } else if (item.sectionKey === "experience" && item.entryId && typeof item.bulletIndex === "number") {
      const target = next.experience?.find((e) => e.id === item.entryId);
      if (target && target.bullets[item.bulletIndex] !== undefined) {
        target.bullets[item.bulletIndex] = item.text;
      }
    } else if (item.sectionKey === "projects" && item.entryId && typeof item.bulletIndex === "number") {
      const target = next.projects?.find((p) => p.id === item.entryId);
      if (target && target.bullets[item.bulletIndex] !== undefined) {
        target.bullets[item.bulletIndex] = item.text;
      }
    }
  }
  return next;
}
