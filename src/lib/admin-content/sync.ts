/**
 * Cross-table synchronization triggered by content writes: roles fan out into
 * Skill/SkillCatalog rows, aptitude questions fan out into the
 * Category → Topic → Level hierarchy. Derivations live here - not inline in
 * the write paths - so create and import never drift apart.
 */

import { prisma } from "@/lib/db";

/** Find-or-create an AptitudeTopicCategory by name (used by the topics panel). */
export async function ensureAptitudeTopicCategory(name: string) {
  const label = name || "general";
  let cat = await prisma.aptitudeTopicCategory.findFirst({ where: { name: label } });
  if (!cat) cat = await prisma.aptitudeTopicCategory.create({ data: { name: label } });
  return cat;
}

/** Auto-extracts skills from roles and upserts them into Skill and SkillCatalog */
export async function syncRoleSkills(role: {
  title: string;
  category?: string;
  mustHave?: string[];
  goodToHave?: string[];
  coreTopics?: string[];
  tools?: string[];
  languages?: string[];
  frameworks?: string[];
}) {
  const allSkills = new Set<string>();
  const addAll = (arr?: unknown[]) => {
    if (Array.isArray(arr)) {
      for (const item of arr) {
        if (typeof item === "string") {
          const trimmed = item.trim();
          if (trimmed) allSkills.add(trimmed);
        }
      }
    }
  };
  addAll(role.mustHave);
  addAll(role.goodToHave);
  addAll(role.coreTopics);
  addAll(role.tools);
  addAll(role.languages);
  addAll(role.frameworks);

  for (const skillName of allSkills) {
    const normalized = skillName.trim();
    if (!normalized) continue;

    // 1. Upsert into Skill table
    await prisma.skill.upsert({
      where: { name: normalized },
      create: {
        name: normalized,
        normalizedName: normalized.toLowerCase(),
      },
      update: {},
    }).catch(() => null);

    // 2. Upsert into SkillCatalog
    const existing = await prisma.skillCatalog.findUnique({
      where: { name: normalized },
    });
    if (!existing) {
      await prisma.skillCatalog.create({
        data: {
          name: normalized,
          category: role.category || "General",
          relatedRoles: [role.title],
          status: "active",
          questionTarget: 30,
        },
      }).catch(() => null);
    } else {
      const roles = Array.isArray(existing.relatedRoles) ? existing.relatedRoles : [];
      if (!roles.includes(role.title)) {
        await prisma.skillCatalog.update({
          where: { id: existing.id },
          data: {
            relatedRoles: [...roles, role.title],
          },
        }).catch(() => null);
      }
    }

    // 3. Link matching SkillQuestion records (normalize skillName if case differs)
    await prisma.skillQuestion.updateMany({
      where: {
        skillName: { equals: normalized, mode: "insensitive" },
        NOT: { skillName: normalized },
      },
      data: { skillName: normalized },
    }).catch(() => null);
  }
}

/** Auto-links aptitude MCQs to PostgreSQL Category -> Topic -> Sub-topic hierarchy */
export async function ensureAptitudeHierarchy(item: {
  category?: string | null;
  topic?: string | null;
  level?: string | null;
  subtopic?: string | null;
}) {
  const topicName = item.topic?.trim();
  if (!topicName) return;

  const categoryName = item.category?.trim() || "Quantitative Aptitude";
  let cat = await prisma.aptitudeTopicCategory.findUnique({ where: { name: categoryName } });
  if (!cat) {
    cat = await prisma.aptitudeTopicCategory.create({ data: { name: categoryName } }).catch(() => null);
  }
  if (!cat) {
    cat = await prisma.aptitudeTopicCategory.findFirst({ where: { name: categoryName } });
  }
  if (!cat) return;

  let topic = await prisma.aptitudeTopic.findFirst({
    where: { name: topicName, categoryId: cat.id },
  });
  if (!topic) {
    topic = await prisma.aptitudeTopic.create({
      data: { name: topicName, categoryId: cat.id },
    }).catch(() => null);
  }
  if (!topic) return;

  const lvl = item.level?.trim() || "Basic";
  const subtopic = item.subtopic?.trim();
  if (subtopic) {
    const existingLvl = await prisma.aptitudeTopicLevel.findFirst({
      where: { topicId: topic.id, level: lvl },
    });
    if (!existingLvl) {
      await prisma.aptitudeTopicLevel.create({
        data: { topicId: topic.id, level: lvl, subtopics: [subtopic] },
      }).catch(() => null);
    } else if (!existingLvl.subtopics.includes(subtopic)) {
      await prisma.aptitudeTopicLevel.update({
        where: { id: existingLvl.id },
        data: { subtopics: [...existingLvl.subtopics, subtopic] },
      }).catch(() => null);
    }
  }
}
