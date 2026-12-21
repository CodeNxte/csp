import "server-only";

import { prisma } from "@/server/db";
import { normKey } from "@/lib/skill-roadmap";
import { resolveSkillAliases } from "@/lib/question-bank";

// ── Centralized Question Target Configuration ──────────────────────────────
// Target rules:
// Core skills: 200 questions
// Normal skills, Advanced skills, Frameworks, Tools: 50 questions
export const TARGET_CORE_SKILL = 200;
export const TARGET_NON_CORE_SKILL = 50;

export type SkillClassification = "Core" | "Normal" | "Advanced" | "Framework" | "Tool";

export interface DiscoveredSkill {
  name: string;
  normalizedKey: string;
  classification: SkillClassification;
  category: string;
  associatedRoles: string[];
  targetCount: number;
}

export interface SkillInventoryItem extends DiscoveredSkill {
  id?: number; // QuestionGenJob id if existing
  skillCatalogId?: number;
  validExistingQuestions: number;
  missingQuestions: number;
  readinessPercentage: number;
  status: "pending" | "running" | "complete" | "failed" | "paused";
  lastRunAt: Date | null;
  lastRunBy: string | null;
  lastModel: string | null;
  lastError: string | null;
  totalInserted: number;
  schedulerEnabled: boolean;
}

/**
 * Returns canonical question target according to classification.
 * Core: 200, All other non-Core: 50.
 */
export function getTargetForClassification(classification: SkillClassification): number {
  return classification === "Core" ? TARGET_CORE_SKILL : TARGET_NON_CORE_SKILL;
}

/**
 * Helper to safely extract string array from Prisma Json fields.
 */
function extractStringArray(val: unknown): string[] {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val
      .map((x) => (typeof x === "string" ? x.trim() : ""))
      .filter((s) => s.length > 0);
  }
  if (typeof val === "object") {
    return Object.values(val as Record<string, unknown>)
      .map((x) => (typeof x === "string" ? x.trim() : ""))
      .filter((s) => s.length > 0);
  }
  return [];
}

/**
 * Normalize skill name for grouping and deduplication.
 * Preserves distinct technologies (e.g. React.js and React Native stay distinct),
 * while collapsing casing and excessive spacing.
 */
export function normalizeSkillIdentifier(name: string): string {
  return normKey(name || "");
}

/**
 * Discovers all unique skills from existing application data sources:
 * 1. RoleCatalog (essential, normal, advanced, recommended, tools, frameworks, languages, coreTopics)
 * 2. SkillCatalog
 * 3. RoadmapItem (user roadmaps)
 * 4. LearningRoadmapItem (user learning roadmaps)
 * 5. UserSkill (user profiles)
 */
export async function discoverAllSkills(): Promise<Map<string, DiscoveredSkill>> {
  const skillsMap = new Map<string, DiscoveredSkill>();

  const registerSkill = (
    rawName: string,
    classification: SkillClassification,
    category = "General",
    roleTitle?: string,
  ) => {
    const trimmed = rawName.trim();
    if (!trimmed || trimmed.length < 2) return;
    const key = normalizeSkillIdentifier(trimmed);
    if (!key) return;

    const existing = skillsMap.get(key);
    if (!existing) {
      skillsMap.set(key, {
        name: trimmed,
        normalizedKey: key,
        classification,
        category,
        associatedRoles: roleTitle ? [roleTitle] : [],
        targetCount: getTargetForClassification(classification),
      });
    } else {
      // If any role marks this skill as Core, elevate it to Core
      if (classification === "Core" && existing.classification !== "Core") {
        existing.classification = "Core";
        existing.targetCount = TARGET_CORE_SKILL;
      } else if (
        existing.classification === "Normal" &&
        classification !== "Normal"
      ) {
        // Elevate Normal to more specific classification (Framework, Tool, Advanced)
        existing.classification = classification;
        existing.targetCount = getTargetForClassification(classification);
      }

      if (category && existing.category === "General" && category !== "General") {
        existing.category = category;
      }

      if (roleTitle && !existing.associatedRoles.includes(roleTitle)) {
        existing.associatedRoles.push(roleTitle);
      }
    }
  };

  // 1. Discover from RoleCatalog
  try {
    const roles = prisma.roleCatalog?.findMany
      ? await prisma.roleCatalog.findMany({
          where: { status: "active" },
          select: {
            title: true,
            category: true,
            essentialSkills: true,
            coreTopics: true,
            advancedSkills: true,
            frameworks: true,
            tools: true,
            normalSkills: true,
            recommendedSkills: true,
            languages: true,
          },
        })
      : [];

    const safeRoles = Array.isArray(roles) ? roles : [];
    for (const r of safeRoles) {
      const roleTitle = r.title;
      const roleCat = r.category || "General";

      // Core skills & topics (Target: 200)
      for (const s of extractStringArray(r.essentialSkills)) {
        registerSkill(s, "Core", roleCat, roleTitle);
      }
      for (const s of extractStringArray(r.coreTopics)) {
        registerSkill(s, "Core", roleCat, roleTitle);
      }

      // Frameworks (Target: 50)
      for (const s of extractStringArray(r.frameworks)) {
        registerSkill(s, "Framework", "Frameworks & Libraries", roleTitle);
      }

      // Tools (Target: 50)
      for (const s of extractStringArray(r.tools)) {
        registerSkill(s, "Tool", "Developer & DevOps Tools", roleTitle);
      }

      // Advanced skills (Target: 50)
      for (const s of extractStringArray(r.advancedSkills)) {
        registerSkill(s, "Advanced", roleCat, roleTitle);
      }

      // Normal skills, Recommended skills & Languages (Target: 50)
      for (const s of extractStringArray(r.normalSkills)) {
        registerSkill(s, "Normal", roleCat, roleTitle);
      }
      for (const s of extractStringArray(r.recommendedSkills)) {
        registerSkill(s, "Normal", roleCat, roleTitle);
      }
      for (const s of extractStringArray(r.languages)) {
        registerSkill(s, "Normal", roleCat, roleTitle);
      }
    }
  } catch (err) {
    console.error("[skill-inventory] Error querying RoleCatalog:", err);
  }

  // 2. Discover from SkillCatalog
  try {
    const catalogEntries = prisma.skillCatalog?.findMany
      ? await prisma.skillCatalog.findMany({
          where: { status: "active" },
          select: {
            id: true,
            name: true,
            category: true,
            relatedRoles: true,
            questionTarget: true,
          },
        })
      : [];

    const safeCatalog = Array.isArray(catalogEntries) ? catalogEntries : [];
    for (const c of safeCatalog) {
      const catLower = (c.category || "").toLowerCase();
      let classification: SkillClassification = "Normal";
      if (catLower.includes("core")) classification = "Core";
      else if (catLower.includes("framework")) classification = "Framework";
      else if (catLower.includes("tool") || catLower.includes("devops")) classification = "Tool";
      else if (catLower.includes("advance")) classification = "Advanced";

      const key = normalizeSkillIdentifier(c.name);
      if (!skillsMap.has(key)) {
        skillsMap.set(key, {
          name: c.name.trim(),
          normalizedKey: key,
          classification,
          category: c.category || "General",
          associatedRoles: Array.isArray(c.relatedRoles) ? c.relatedRoles : [],
          targetCount: getTargetForClassification(classification),
        });
      } else {
        const item = skillsMap.get(key)!;
        if (Array.isArray(c.relatedRoles)) {
          for (const role of c.relatedRoles) {
            if (role && !item.associatedRoles.includes(role)) item.associatedRoles.push(role);
          }
        }
      }
    }
  } catch (err) {
    console.error("[skill-inventory] Error querying SkillCatalog:", err);
  }

  // 3. Discover from RoadmapItem (new skills added through user roadmaps)
  try {
    const roadmapItems = (prisma as unknown as { roadmapItem?: { findMany: (args: unknown) => Promise<unknown> } }).roadmapItem?.findMany
      ? await (prisma as unknown as { roadmapItem: { findMany: (args: unknown) => Promise<unknown> } }).roadmapItem.findMany({
          select: { skillName: true },
          distinct: ["skillName"],
        })
      : [];
    const safeRoadmap = Array.isArray(roadmapItems) ? (roadmapItems as Array<{ skillName?: string }>) : [];
    for (const item of safeRoadmap) {
      if (item.skillName) {
        registerSkill(item.skillName, "Normal", "Roadmap Skills");
      }
    }
  } catch (err) {
    console.error("[skill-inventory] Error querying RoadmapItem:", err);
  }

  // 4. Discover from LearningRoadmapItem
  try {
    const learningItems = (prisma as unknown as { learningRoadmapItem?: { findMany: (args: unknown) => Promise<unknown> } }).learningRoadmapItem?.findMany
      ? await (prisma as unknown as { learningRoadmapItem: { findMany: (args: unknown) => Promise<unknown> } }).learningRoadmapItem.findMany({
          select: { skill: true, topic: true, targetRole: true },
        })
      : [];
    const safeLearning = Array.isArray(learningItems) ? (learningItems as Array<{ skill?: string; topic?: string; targetRole?: string }>) : [];
    for (const item of safeLearning) {
      const name = item.skill || item.topic;
      if (name) {
        registerSkill(name, "Normal", "Learning Roadmaps", item.targetRole || undefined);
      }
    }
  } catch (err) {
    console.error("[skill-inventory] Error querying LearningRoadmapItem:", err);
  }

  // 5. Discover from UserSkill
  try {
    const userSkills = (prisma as unknown as { userSkill?: { findMany: (args: unknown) => Promise<unknown> } }).userSkill?.findMany
      ? await (prisma as unknown as { userSkill: { findMany: (args: unknown) => Promise<unknown> } }).userSkill.findMany({
          select: { skillName: true },
          distinct: ["skillName"],
        })
      : [];
    const safeUserSkills = Array.isArray(userSkills) ? (userSkills as Array<{ skillName?: string }>) : [];
    for (const s of safeUserSkills) {
      if (s.skillName) {
        registerSkill(s.skillName, "Normal", "User Skills");
      }
    }
  } catch (err) {
    console.error("[skill-inventory] Error querying UserSkill:", err);
  }

  return skillsMap;
}

/**
 * Synchronizes discovered skills with `SkillCatalog` and `QuestionGenJob`.
 * Ensures every skill has a canonical SkillCatalog entry and QuestionGenJob,
 * with the correct target count (200 for Core, 50 for non-Core).
 * Safe and idempotent.
 */
export async function syncDiscoveredSkillsToJobs(): Promise<{
  totalDiscovered: number;
  catalogCreated: number;
  jobsCreated: number;
  jobsUpdated: number;
}> {
  const discovered = await discoverAllSkills();
  let catalogCreated = 0;
  let jobsCreated = 0;
  let jobsUpdated = 0;

  for (const skill of discovered.values()) {
    // 1. Ensure SkillCatalog entry exists
    let catalog = await prisma.skillCatalog.findFirst({
      where: {
        OR: [
          { name: { equals: skill.name, mode: "insensitive" } },
        ],
      },
    });

    if (!catalog) {
      try {
        catalog = await prisma.skillCatalog.create({
          data: {
            name: skill.name,
            category: skill.category,
            relatedRoles: skill.associatedRoles,
            questionTarget: skill.targetCount,
            generationPriority: skill.classification === "Core" ? 80 : 50,
            status: "active",
          },
        });
        catalogCreated++;
      } catch {
        // If conflict on name, re-fetch
        catalog = await prisma.skillCatalog.findFirst({
          where: { name: { equals: skill.name, mode: "insensitive" } },
        });
      }
    } else {
      // Update related roles if new ones discovered
      const currentRoles = Array.isArray(catalog.relatedRoles) ? catalog.relatedRoles : [];
      const mergedRoles = Array.from(new Set([...currentRoles, ...skill.associatedRoles]));
      if (mergedRoles.length > currentRoles.length || catalog.questionTarget !== skill.targetCount) {
        await prisma.skillCatalog.update({
          where: { id: catalog.id },
          data: {
            relatedRoles: mergedRoles,
            questionTarget: skill.targetCount,
          },
        }).catch(() => null);
      }
    }

    if (!catalog) continue;

    // 2. Ensure QuestionGenJob exists
    const existingJob = await prisma.questionGenJob.findUnique({
      where: { skillCatalogId: catalog.id },
    });

    if (!existingJob) {
      await prisma.questionGenJob.create({
        data: {
          skillCatalogId: catalog.id,
          skillName: catalog.name,
          category: skill.classification.toLowerCase(),
          targetCount: skill.targetCount,
          priority: skill.classification === "Core" ? 80 : 50,
          status: "pending",
          schedulerEnabled: true,
        },
      });
      jobsCreated++;
    } else {
      // Update targetCount if rule changed (e.g. Core target is 200)
      if (existingJob.targetCount !== skill.targetCount) {
        await prisma.questionGenJob.update({
          where: { id: existingJob.id },
          data: {
            targetCount: skill.targetCount,
            category: skill.classification.toLowerCase(),
          },
        });
        jobsUpdated++;
      }
    }
  }

  return {
    totalDiscovered: discovered.size,
    catalogCreated,
    jobsCreated,
    jobsUpdated,
  };
}

/**
 * Counts valid, active questions for a skill name.
 * Excludes duplicates and incomplete question records.
 */
export async function getValidSkillQuestionCount(skillName: string): Promise<number> {
  const candidates = resolveSkillAliases(skillName);
  const skillCondition = candidates.length === 1
    ? { skillName: { equals: candidates[0], mode: "insensitive" as const } }
    : { OR: candidates.map((c) => ({ skillName: { equals: c, mode: "insensitive" as const } })) };

  const rows = prisma.skillQuestion?.findMany
    ? await prisma.skillQuestion.findMany({
        where: {
          ...skillCondition,
          status: "active",
        },
        select: {
          id: true,
          question: true,
          options: true,
          correctAnswer: true,
        },
      })
    : [];

  const safeRows = Array.isArray(rows) ? rows : [];
  const seen = new Set<string>();
  let count = 0;

  for (const r of safeRows) {
    const qText = (r.question || "").trim().toLowerCase();
    if (!qText || qText.length < 15) continue;
    if (seen.has(qText)) continue; // ignore duplicate question texts
    seen.add(qText);

    const opts = Array.isArray(r.options)
      ? r.options.map((o) => String(o).trim()).filter(Boolean)
      : [];
    if (opts.length < 2) continue;

    const ans = (r.correctAnswer || "").trim();
    if (!ans) continue;
    if (!opts.some((o) => o.toLowerCase() === ans.toLowerCase())) continue;

    count++;
  }

  return count;
}

/**
 * Returns paginated, searchable, filterable Skill Engine question inventory.
 */
export async function getSkillInventory(opts: {
  search?: string;
  classification?: string; // "all" | "Core" | "Normal" | "Advanced" | "Framework" | "Tool"
  role?: string;
  status?: string; // "all" | "ready" | "missing" | "queued" | "generating" | "failed" | "paused"
  page?: number;
  pageSize?: number;
}): Promise<{
  items: SkillInventoryItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  summary: {
    totalSkills: number;
    skillsMeetingTarget: number;
    skillsNeedingQuestions: number;
    totalValidQuestions: number;
    totalTargetQuestions: number;
    totalMissingQuestions: number;
  };
}> {
  // Sync first so that newly added role skills and roadmap skills appear immediately
  await syncDiscoveredSkillsToJobs();

  const discovered = await discoverAllSkills();

  // Load all jobs
  const jobs = prisma.questionGenJob?.findMany
    ? await prisma.questionGenJob.findMany({
        include: {
          skillCatalog: {
            select: {
              relatedRoles: true,
            },
          },
        },
        orderBy: [{ priority: "desc" }, { skillName: "asc" }],
      })
    : [];

  const safeJobs = Array.isArray(jobs) ? jobs : [];

  // Calculate live question counts per skill efficiently
  // Group by skillName in memory or bulk query
  const allValidSkillQuestions = prisma.skillQuestion?.findMany
    ? await prisma.skillQuestion.findMany({
        where: { status: "active" },
        select: {
          skillName: true,
          question: true,
          options: true,
          correctAnswer: true,
        },
      })
    : [];

  const safeQuestions = Array.isArray(allValidSkillQuestions) ? allValidSkillQuestions : [];
  const countsBySkill = new Map<string, number>();
  const seenBySkill = new Map<string, Set<string>>();

  for (const q of safeQuestions) {
    const key = normalizeSkillIdentifier(q.skillName);
    if (!key) continue;

    const qText = (q.question || "").trim().toLowerCase();
    if (!qText || qText.length < 15) continue;

    let seen = seenBySkill.get(key);
    if (!seen) {
      seen = new Set<string>();
      seenBySkill.set(key, seen);
    }
    if (seen.has(qText)) continue;
    seen.add(qText);

    const opts = Array.isArray(q.options)
      ? q.options.map((o) => String(o).trim()).filter(Boolean)
      : [];
    if (opts.length < 2) continue;

    const ans = (q.correctAnswer || "").trim();
    if (!ans) continue;
    if (!opts.some((o) => o.toLowerCase() === ans.toLowerCase())) continue;

    countsBySkill.set(key, (countsBySkill.get(key) || 0) + 1);
  }

  // Construct inventory items
  const allInventoryItems: SkillInventoryItem[] = safeJobs.map((j) => {
    const norm = normalizeSkillIdentifier(j.skillName);
    const disc = discovered.get(norm);

    const classification = disc?.classification || (
      j.category === "core" ? "Core" :
      j.category === "framework" ? "Framework" :
      j.category === "tool" ? "Tool" :
      j.category === "advanced" ? "Advanced" : "Normal"
    );

    const target = getTargetForClassification(classification);
    let validCount = countsBySkill.get(norm) || 0;
    if (validCount === 0) {
      const aliasKeys = resolveSkillAliases(j.skillName).map(normalizeSkillIdentifier);
      for (const ak of aliasKeys) {
        const c = countsBySkill.get(ak) || 0;
        if (c > validCount) validCount = c;
      }
    }
    const missing = Math.max(0, target - validCount);
    const readiness = target === 0 ? 100 : Math.min(100, Math.round((validCount / target) * 100));

    // Map status: if valid >= target and job status is not currently running, it's complete
    let computedStatus = j.status as SkillInventoryItem["status"];
    if (j.status !== "running" && j.status !== "paused" && j.status !== "failed") {
      computedStatus = missing === 0 ? "complete" : "pending";
    }

    const associatedRoles = disc?.associatedRoles || (
      Array.isArray(j.skillCatalog?.relatedRoles) ? j.skillCatalog.relatedRoles : []
    );

    return {
      id: j.id,
      skillCatalogId: j.skillCatalogId,
      name: j.skillName,
      normalizedKey: norm,
      classification,
      category: disc?.category || j.category,
      associatedRoles,
      targetCount: target,
      validExistingQuestions: validCount,
      missingQuestions: missing,
      readinessPercentage: readiness,
      status: computedStatus,
      lastRunAt: j.lastRunAt,
      lastRunBy: j.lastRunBy,
      lastModel: j.lastModel,
      lastError: j.lastError,
      totalInserted: j.totalInserted,
      schedulerEnabled: j.schedulerEnabled,
    };
  });

  // Calculate summary metrics across the whole inventory
  let totalValidQuestions = 0;
  let totalTargetQuestions = 0;
  let totalMissingQuestions = 0;
  let skillsMeetingTarget = 0;

  for (const item of allInventoryItems) {
    totalValidQuestions += item.validExistingQuestions;
    totalTargetQuestions += item.targetCount;
    totalMissingQuestions += item.missingQuestions;
    if (item.missingQuestions === 0) {
      skillsMeetingTarget++;
    }
  }

  // Apply filters
  let filtered = allInventoryItems;

  if (opts.search) {
    const q = opts.search.trim().toLowerCase();
    filtered = filtered.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.associatedRoles.some((r) => r.toLowerCase().includes(q)),
    );
  }

  if (opts.classification && opts.classification !== "all") {
    filtered = filtered.filter(
      (item) => item.classification.toLowerCase() === opts.classification!.toLowerCase(),
    );
  }

  if (opts.role && opts.role !== "all") {
    filtered = filtered.filter((item) =>
      item.associatedRoles.some((r) => r.toLowerCase() === opts.role!.toLowerCase()),
    );
  }

  if (opts.status && opts.status !== "all") {
    const st = opts.status.toLowerCase();
    if (st === "ready" || st === "complete") {
      filtered = filtered.filter((item) => item.missingQuestions === 0);
    } else if (st === "missing") {
      filtered = filtered.filter((item) => item.missingQuestions > 0);
    } else if (st === "queued" || st === "pending") {
      filtered = filtered.filter((item) => item.status === "pending");
    } else if (st === "generating" || st === "running") {
      filtered = filtered.filter((item) => item.status === "running");
    } else if (st === "failed") {
      filtered = filtered.filter((item) => item.status === "failed");
    } else if (st === "paused") {
      filtered = filtered.filter((item) => item.status === "paused");
    }
  }

  const page = Math.max(1, opts.page || 1);
  const pageSize = Math.max(1, Math.min(200, opts.pageSize || 25));
  const total = filtered.length;
  const totalPages = Math.ceil(total / pageSize) || 1;
  const items = filtered.slice((page - 1) * pageSize, page * pageSize);

  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    summary: {
      totalSkills: allInventoryItems.length,
      skillsMeetingTarget,
      skillsNeedingQuestions: allInventoryItems.length - skillsMeetingTarget,
      totalValidQuestions,
      totalTargetQuestions,
      totalMissingQuestions,
    },
  };
}
