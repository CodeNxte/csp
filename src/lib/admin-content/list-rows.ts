/** Read path: per-collection listing with search/filter/pagination. */

import { prisma } from "@/lib/db";

import { asStringArray, optionsToArray, type AnyRec, type Key } from "./shared";

export async function listRows(key: Key, search: string, skip: number, take: number, extra: URLSearchParams) {
  const contains = (s: string) => ({ contains: s, mode: "insensitive" as const });
  switch (key) {
    case "vocabulary": {
      const where: AnyRec = search ? { OR: [{ word: contains(search) }, { meaning: contains(search) }, { category: contains(search) }] } : {};
      const status = extra.get("status");
      const difficulty = extra.get("difficulty");
      if (status) where.status = status;
      if (difficulty) where.difficulty = difficulty;
      const [total, rows] = await Promise.all([
        prisma.vocabularyWord.count({ where }),
        prisma.vocabularyWord.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      ]);
      return { rows, total };
    }
    case "aptitude": {
      const where: AnyRec = search ? { OR: [{ question: contains(search) }, { topic: contains(search) }, { category: contains(search) }] } : {};
      const [total, rows] = await Promise.all([
        prisma.aptitudeQuestion.count({ where }),
        prisma.aptitudeQuestion.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      ]);
      return { rows: rows.map((q) => ({ ...q, options: optionsToArray(q.options) })), total };
    }
    case "skillQuestions": {
      const skillFilter = extra.get("skillId") || extra.get("skillName");
      const where: AnyRec = { ...(search ? { OR: [{ question: contains(search) }, { skillName: contains(search) }, { topic: contains(search) }] } : {}), ...(skillFilter ? { skillName: skillFilter } : {}) };
      const [total, rows] = await Promise.all([
        prisma.skillQuestion.count({ where }),
        prisma.skillQuestion.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      ]);
      return { rows: rows.map((q) => ({ ...q, skillId: q.skillName, options: Array.isArray(q.options) ? q.options : optionsToArray(q.options) })), total };
    }
    case "roles": {
      const where: AnyRec = search ? { OR: [{ title: contains(search) }, { category: contains(search) }, { description: contains(search) }] } : {};
      const [total, rows] = await Promise.all([
        prisma.roleCatalog.count({ where }),
        prisma.roleCatalog.findMany({ where, orderBy: { title: "asc" }, skip, take }),
      ]);
      // The Roles panel reads `skills` and `aptitudeTopics`; the catalog stores
      // skills split across essential/advanced/recommended. Expose `skills` as
      // an alias of essentialSkills so the card renders without crashing.
       return {
        total,
        rows: rows.map((r) => ({
          ...r,
          skills: asStringArray(r.essentialSkills),
          normalSkills: asStringArray(r.normalSkills),
          essentialSkills: asStringArray(r.essentialSkills),
          advancedSkills: asStringArray(r.advancedSkills),
          recommendedSkills: asStringArray(r.recommendedSkills),
          tools: asStringArray(r.tools),
          coreTopics: asStringArray(r.coreTopics),
          languages: asStringArray(r.languages),
          frameworks: asStringArray(r.frameworks),
          certifications: asStringArray(r.certifications),
          aptitudeTopics: asStringArray(r.aptitudeTopics),
          status: r.status || "active",
          users: 0,
          assessments: 0,
        })),
      };
    }
    case "topics": {
      // Topics are AptitudeTopic rows grouped under a category ("module").
      const where: AnyRec = search ? { name: contains(search) } : {};
      const [total, rows] = await Promise.all([
        prisma.aptitudeTopic.count({ where }),
        prisma.aptitudeTopic.findMany({ where, orderBy: { name: "asc" }, skip, take, include: { category: true, levels: true } }),
      ]);
      return {
        total,
        rows: rows.map((t) => ({
          id: t.id,
          name: t.name,
          module: t.category?.name === "Skill Test" ? "Skill Test" : "Aptitude",
          categoryId: t.categoryId,
          status: "active",
          questionCount: 0,
          createdAt: t.createdAt,
          subtopics: t.levels.flatMap((l) => l.subtopics || []),
        })),
      };
    }
     case "aptitudeTopics": {
      // Aptitude topics are category to topic to level (with subtopics array);
      // flatten to one row per level.
      const categories = await prisma.aptitudeTopicCategory.findMany({
        include: { topics: { include: { levels: true }, orderBy: { name: "asc" } } },
        orderBy: { name: "asc" },
      });
      let rows = categories.flatMap((cat) =>
        cat.topics.flatMap((topic) =>
          topic.levels.map((lvl) => ({
            id: lvl.id,
            category: cat.name,
            topic: topic.name,
            level: lvl.level,
            subtopics: lvl.subtopics || [],
            createdAt: lvl.createdAt,
          })),
        ),
      );
      if (search) {
        const s = search.toLowerCase();
        rows = rows.filter((r) =>
          r.topic.toLowerCase().includes(s) ||
          r.category.toLowerCase().includes(s) ||
          (r.subtopics || []).some((x) => x.toLowerCase().includes(s)),
        );
      }
      const total = rows.length;
      return { rows: rows.slice(skip, skip + take), total };
    }

    case "challenges": {
      const where: AnyRec = search ? { OR: [{ title: contains(search) }, { description: contains(search) }, { type: contains(search) }] } : {};
      const [total, rows] = await Promise.all([
        prisma.dailyChallenge.count({ where }),
        prisma.dailyChallenge.findMany({ where, orderBy: { day: "asc" }, skip, take }),
      ]);
      return { rows, total };
    }
    case "interviewBank": {
      const category = extra.get("category");
      const where: AnyRec = {
        kind: { not: "Session" },
        ...(search ? { OR: [{ question: contains(search) }, { category: contains(search) }, { role: contains(search) }] } : {}),
        ...(category ? { category } : {}),
      };
      const [total, rows] = await Promise.all([
        prisma.interviewQuestion.count({ where }),
        prisma.interviewQuestion.findMany({ where, orderBy: [{ category: "asc" }, { createdAt: "desc" }], skip, take }),
      ]);
      return { rows, total };
    }
    case "interviewSession": {
      // AI session-flow questions: stored in the shared interview_questions
      // table but tagged kind="Session" so they stay separate from the bank.
      const where: AnyRec = {
        kind: "Session",
        ...(search ? { OR: [{ question: contains(search) }] } : {}),
      };
      const [total, rows] = await Promise.all([
        prisma.interviewQuestion.count({ where }),
        prisma.interviewQuestion.findMany({ where, orderBy: { createdAt: "asc" }, skip, take }),
      ]);
      return { rows, total };
    }
    case "achievements": {
      const where: AnyRec = search ? { OR: [{ name: contains(search) }, { description: contains(search) }, { category: contains(search) }] } : {};
      const [total, rows] = await Promise.all([
        prisma.achievement.count({ where }),
        prisma.achievement.findMany({ where, orderBy: { createdAt: "desc" }, skip, take }),
      ]);
      return { rows, total };
    }
    case "speedDrills": {
      const category = extra.get("category");
      const difficulty = extra.get("difficulty");
      const where: AnyRec = {
        ...(search ? { OR: [{ phrase: contains(search) }, { title: contains(search) }, { category: contains(search) }] } : {}),
        ...(category ? { category } : {}),
        ...(difficulty ? { difficulty } : {}),
      };
      const drills = prisma.speedDrill;
      const [total, rows] = await Promise.all([
        drills.count({ where }),
        drills.findMany({ where, orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }], skip, take }),
      ]);
      return { rows, total };
    }
    case "speakingScenarios": {
      const category = extra.get("category");
      const difficulty = extra.get("difficulty");
      const where: AnyRec = {
        ...(search ? { OR: [{ title: contains(search) }, { situation: contains(search) }, { objective: contains(search) }, { category: contains(search) }] } : {}),
        ...(category ? { category } : {}),
        ...(difficulty ? { difficulty } : {}),
      };
      const scenarios = prisma.speakingScenario;
      const [total, rows] = await Promise.all([
        scenarios.count({ where }),
        scenarios.findMany({ where, orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], skip, take }),
      ]);
      return { rows, total };
    }
    case "emailTemplates": {
      const status = extra.get("status");
      const where: AnyRec = {
        ...(search ? { OR: [{ key: contains(search) }, { name: contains(search) }, { subject: contains(search) }] } : {}),
        ...(status ? { status } : {}),
      };
      const [total, rows] = await Promise.all([
        prisma.emailTemplate.count({ where }),
        prisma.emailTemplate.findMany({ where, orderBy: { id: "asc" }, skip, take }),
      ]);
      return { rows, total };
    }
  }
}
