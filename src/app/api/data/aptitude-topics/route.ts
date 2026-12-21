import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";
import * as fs from "node:fs";
import * as path from "node:path";
import type { Prisma } from "@prisma/client";

type TopicCategoryWithLevels = Prisma.AptitudeTopicCategoryGetPayload<{
  include: { topics: { include: { levels: true } } };
}>;

/**
 * GET /api/data/aptitude-topics - nested {category: {topics: {name: {levels}}}} tree.
 *
 * Reads from the Prisma database tables first. If those tables are empty
 * (e.g. the seed skipped topic hierarchy because questions were already
 * present), falls back to the bundled `Aptitude_topics.json` catalog so the
 * Topics UI never shows an empty list.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  let categories: TopicCategoryWithLevels[] = [];
  try {
    categories = await prisma.aptitudeTopicCategory.findMany({
      include: { topics: { include: { levels: true }, orderBy: { name: "asc" } } },
      orderBy: { name: "asc" },
    });
  } catch {
    categories = [];
  }

  // If DB tables are empty, fall back to the JSON seed catalog.
  if (!categories || categories.length === 0) {
    const jsonPath = path.resolve(
      process.cwd(),
      "data-management/datasets/aptitude-topics/source/Aptitude_topics.json",
    );
    let seedData: Array<{ category: string; topic: string; level: string; subtopics: string[] }> = [];
    try {
      const raw = fs.readFileSync(jsonPath, "utf-8");
      seedData = JSON.parse(raw);
    } catch {
      return ok({});
    }

    // Build category -> topics -> levels structure from JSON.
    const catMap = new Map<string, Array<{ name: string; levels: Array<{ level: string; subtopics: string[] }> }>>();
    for (const row of seedData) {
      if (!catMap.has(row.category)) catMap.set(row.category, []);
      const topics = catMap.get(row.category)!;
      let topicEntry = topics.find((t) => t.name === row.topic);
      if (!topicEntry) {
        topicEntry = { name: row.topic, levels: [] };
        topics.push(topicEntry);
      }
      const existingLevel = topicEntry.levels.find((l) => l.level === row.level);
      if (existingLevel) {
        existingLevel.subtopics = [...new Set([...existingLevel.subtopics, ...(row.subtopics || [])])];
      } else {
        topicEntry.levels.push({ level: row.level, subtopics: row.subtopics || [] });
      }
    }

    const aptitude: Record<string, unknown> = {};
    for (const [catName, topics] of catMap.entries()) {
      const topicsObj: Record<string, unknown> = {};
      for (const topic of topics) {
        const levels: Record<string, unknown> = {};
        for (const lvl of topic.levels) levels[lvl.level] = lvl.subtopics || [];
        topicsObj[topic.name] = { levels };
      }
      aptitude[catName] = { topics: topicsObj };
    }
    return ok(aptitude);
  }

  const aptitude: Record<string, unknown> = {};
  for (const cat of categories) {
    const topics: Record<string, unknown> = {};
    for (const topic of cat.topics) {
      const levels: Record<string, unknown> = {};
      for (const lvl of topic.levels) levels[lvl.level] = lvl.subtopics || [];
      topics[topic.name] = { levels };
    }
    aptitude[cat.name] = { topics };
  }
  return ok(aptitude);
}
