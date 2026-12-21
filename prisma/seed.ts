import "dotenv/config";
import { Prisma, PrismaClient } from "@prisma/client";
import * as fs from "node:fs";
import * as path from "node:path";
import { BADGES } from "../src/lib/game";
import { DEFAULT_EMAIL_TEMPLATES_LIST } from "../src/lib/email-template-definitions";
import { resolveDatabaseConfig } from "../src/server/db/database-config";

const databaseConfig = resolveDatabaseConfig();
const dbUrl = databaseConfig.directUrl;

console.log(`[SEED DB Mode]: ${databaseConfig.isTestingDb ? "🧪 TESTING DATABASE" : "🚀 MAIN PRODUCTION DATABASE"}`);

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: dbUrl,
    },
  },
});
const CHUNK_SIZE = 1000;

async function withRetry<T>(fn: () => Promise<T>, retries = 5, delayMs = 1500): Promise<T> {
  let attempt = 0;
  while (attempt < retries) {
    try {
      return await fn();
    } catch (err: unknown) {
      attempt++;
      if (attempt >= retries) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[RETRY] DB operation failed (${msg.slice(0, 80)}...). Retrying attempt ${attempt}/${retries} in ${delayMs * attempt}ms...`);
      await new Promise((resolve) => setTimeout(resolve, delayMs * attempt));
    }
  }
  throw new Error("Retry failed");
}

function chunkArray<T>(items: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

function safeReadJson<T>(filePath: string): T | null {
  try {
    if (!fs.existsSync(filePath)) return null;
    const content = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(content) as T;
  } catch (err) {
    console.warn(`[WARN] Failed reading JSON at ${filePath}:`, err);
    return null;
  }
}

// ── 1. ACHIEVEMENTS & EMAIL TEMPLATES ───────────────────────────────────────
async function seedAchievements() {
  const achievementsFile = path.resolve(__dirname, "../data-management/datasets/achievements/source/achievements.json");
  const datasetAchievements = safeReadJson<Array<{
    badgeId: string;
    name: string;
    description: string;
    category: string;
    icon: string;
    xpReward: number;
    status?: string;
  }>>(achievementsFile) || [];

  const badgeMap = new Map<string, {
    badgeId: string;
    name: string;
    description: string;
    category: string;
    icon: string | null;
    xpReward: number;
    status: string;
  }>();

  // 1. Ingest dataset achievements
  for (const a of datasetAchievements) {
    if (!a.badgeId || !a.name) continue;
    badgeMap.set(a.badgeId, {
      badgeId: a.badgeId,
      name: a.name,
      description: a.description || "",
      category: a.category || "general",
      icon: a.icon || "Sparkles",
      xpReward: typeof a.xpReward === "number" ? a.xpReward : 50,
      status: a.status || "active",
    });
  }

  // 2. Also ensure built-in BADGES from game.ts are present
  for (const b of BADGES) {
    if (!badgeMap.has(b.id)) {
      badgeMap.set(b.id, {
        badgeId: b.id,
        name: b.name,
        description: b.description || "",
        category: b.category || "milestone",
        icon: b.icon || "🎯",
        xpReward: b.xpReward || 50,
        status: "active",
      });
    }
  }

  console.log(`[SEED] Ingesting ${badgeMap.size} achievements from dataset & catalog...`);
  for (const item of badgeMap.values()) {
    await withRetry(() =>
      prisma.achievement.upsert({
        where: { badgeId: item.badgeId },
        update: {
          name: item.name,
          description: item.description,
          category: item.category,
          icon: item.icon,
          xpReward: item.xpReward,
          status: item.status,
        },
        create: {
          badgeId: item.badgeId,
          name: item.name,
          description: item.description,
          category: item.category,
          icon: item.icon,
          xpReward: item.xpReward,
          status: item.status,
        },
      })
    );
  }
  console.log(`[SEED] Seeded ${badgeMap.size} achievements successfully`);
}

async function seedEmailTemplates() {
  console.log(`[SEED] Ingesting ${DEFAULT_EMAIL_TEMPLATES_LIST.length} standard email templates...`);
  for (const def of DEFAULT_EMAIL_TEMPLATES_LIST) {
    await withRetry(() =>
      prisma.emailTemplate.upsert({
        where: { key: def.key },
        update: {
          name: def.name,
          subject: def.subject,
          bodyHtml: def.bodyHtml,
          bodyText: def.bodyText,
          description: def.description,
          variables: def.variables,
          status: def.status,
        },
        create: {
          key: def.key,
          name: def.name,
          subject: def.subject,
          bodyHtml: def.bodyHtml,
          bodyText: def.bodyText,
          description: def.description,
          variables: def.variables,
          status: def.status,
        },
      })
    );
  }
  console.log(`[SEED] Seeded ${DEFAULT_EMAIL_TEMPLATES_LIST.length} standard email templates successfully`);
}

// ── 2. APTITUDE TOPICS & QUESTIONS ──────────────────────────────────────────
async function seedAptitude() {
  const existingQuestions = await prisma.aptitudeQuestion.count();
  if (existingQuestions >= 27000) {
    console.log(`[SEED] Aptitude Questions already populated (${existingQuestions} rows). Skipping redundant file ingestion.`);
    return;
  }

  const topicsFile = path.resolve(__dirname, "../data-management/datasets/aptitude-topics/source/Aptitude_topics.json");
  const topicsData = safeReadJson<Array<{ category: string; topic: string; level: string; subtopics: string[] }>>(topicsFile) || [];

  console.log(`[SEED] Ingesting ${topicsData.length} aptitude topic hierarchies...`);
  for (const item of topicsData) {
    if (!item.category || !item.topic) continue;

    // 1. Category
    const category = await withRetry(() =>
      prisma.aptitudeTopicCategory.upsert({
        where: { name: item.category },
        update: {},
        create: { name: item.category },
      })
    );

    // 2. Topic
    const topic = await withRetry(() =>
      prisma.aptitudeTopic.upsert({
        where: { name_categoryId: { name: item.topic, categoryId: category.id } },
        update: {},
        create: { name: item.topic, categoryId: category.id },
      })
    );

    // 3. Level & Sub-topics
    if (item.level) {
      await withRetry(() =>
        prisma.aptitudeTopicLevel.upsert({
          where: { topicId_level: { topicId: topic.id, level: item.level } },
          update: { subtopics: item.subtopics || [] },
          create: { topicId: topic.id, level: item.level, subtopics: item.subtopics || [] },
        })
      );
    }
  }

  // Seed MCQs
  const mcqDir = path.resolve(__dirname, "../data-management/datasets/aptitude-topics/source/AptitudeMCQ");
  if (fs.existsSync(mcqDir)) {
    const files = fs.readdirSync(mcqDir).filter((f) => f.endsWith(".json"));
    console.log(`[SEED] Ingesting Aptitude MCQs from ${files.length} dataset files...`);

    let totalInserted = 0;
    for (const file of files) {
      const filePath = path.join(mcqDir, file);
      const questions = safeReadJson<Array<Record<string, unknown>>>(filePath) || [];
      if (!Array.isArray(questions) || questions.length === 0) continue;

      const records = questions.map((q) => ({
        question: String(q.question || ""),
        options: Array.isArray(q.options) ? q.options : [],
        correctAnswer: String(q.correctAnswer || "A"),
        explanation: typeof q.explanation === "string" ? q.explanation : null,
        topic: typeof q.topic === "string" ? q.topic : null,
        subtopic: typeof q.subtopic === "string" ? q.subtopic : null,
        level: typeof q.level === "string" ? q.level : null,
        difficulty: typeof q.difficulty === "string" ? q.difficulty : "Easy",
        category: typeof q.category === "string" ? q.category : "Quantitative",
        status: "active",
        source: "dataset",
      })).filter((r) => r.question.length > 0);

      const chunks = chunkArray(records, CHUNK_SIZE);
      for (const chunk of chunks) {
        const res = await withRetry(() =>
          prisma.aptitudeQuestion.createMany({
            data: chunk,
            skipDuplicates: true,
          })
        );
        totalInserted += res.count;
      }
    }
    console.log(`[SEED] Seeded ${totalInserted} Aptitude Questions successfully`);
  }
}

// ── 3. ROLES, AUTO-EXTRACTED SKILLS & SKILL MCQS ────────────────────────────
async function seedRolesAndSkills() {
  const rolesFile = path.resolve(__dirname, "../data-management/datasets/roles-and-skills/source/IT_Roles.json");
  const rolesData = safeReadJson<Array<Record<string, unknown>>>(rolesFile) || [];

  const existingRoleCount = await prisma.roleCatalog.count();
  if (existingRoleCount >= 74) {
    console.log(`[SEED] Role Catalog already populated (${existingRoleCount} entries). Skipping upsert.`);
  } else {
    console.log(`[SEED] Ingesting ${rolesData.length} Role Catalog entries...`);
    for (const r of rolesData) {
      const title = String(r.title || "").trim();
      if (!title) continue;
      const category = String(r.category || "Software Development");
      const skillReqs = (r.skillRequirements && typeof r.skillRequirements === "object")
        ? (r.skillRequirements as Record<string, unknown>)
        : {};

      const mustHave = Array.isArray(skillReqs.mustHave) ? skillReqs.mustHave.map(String) : [];
      const goodToHave = Array.isArray(skillReqs.goodToHave) ? skillReqs.goodToHave.map(String) : [];
      const bonusAdvanced = Array.isArray(skillReqs.bonusAdvanced) ? skillReqs.bonusAdvanced.map(String) : [];
      const coreTopics = Array.isArray(r.coreTopics) ? r.coreTopics.map(String) : [];
      const rawTools = (r.Tools ?? r.tools) as unknown;
      const tools = Array.isArray(rawTools) ? rawTools.map(String) : [];
      const softSkills = Array.isArray(r.softSkills) ? r.softSkills.map(String) : [];
      const certifications = Array.isArray(r.certifications) ? r.certifications.map(String) : [];

      await withRetry(() =>
        prisma.roleCatalog.upsert({
          where: { title },
          update: {
            category,
            description: typeof r.description === "string" ? r.description : null,
            skillRequirements: skillReqs as Prisma.InputJsonValue,
            essentialSkills: mustHave,
            recommendedSkills: goodToHave,
            advancedSkills: bonusAdvanced,
            coreTopics,
            tools,
            softSkills,
            certifications,
            status: "active",
          },
          create: {
            title,
            category,
            description: typeof r.description === "string" ? r.description : null,
            skillRequirements: skillReqs as Prisma.InputJsonValue,
            essentialSkills: mustHave,
            recommendedSkills: goodToHave,
            advancedSkills: bonusAdvanced,
            coreTopics,
            tools,
            softSkills,
            certifications,
            status: "active",
          },
        })
      );
    }
  }

  const uniqueSkillsMap = new Map<string, { name: string; category: string; relatedRoles: Set<string> }>();

  // Auto-extract unique skills from mustHave, goodToHave, bonusAdvanced, coreTopics, and tools
  for (const r of rolesData) {
    const title = String(r.title || "").trim();
    if (!title) continue;
    const category = String(r.category || "Software Development");
    const skillReqs = (r.skillRequirements && typeof r.skillRequirements === "object")
      ? (r.skillRequirements as Record<string, unknown>)
      : {};

    const mustHave = Array.isArray(skillReqs.mustHave) ? skillReqs.mustHave.map(String) : [];
    const goodToHave = Array.isArray(skillReqs.goodToHave) ? skillReqs.goodToHave.map(String) : [];
    const bonusAdvanced = Array.isArray(skillReqs.bonusAdvanced) ? skillReqs.bonusAdvanced.map(String) : [];
    const coreTopics = Array.isArray(r.coreTopics) ? r.coreTopics.map(String) : [];
    const rawTools = (r.Tools ?? r.tools) as unknown;
    const tools = Array.isArray(rawTools) ? rawTools.map(String) : [];

    const allRoleSkills = [...mustHave, ...goodToHave, ...bonusAdvanced, ...coreTopics, ...tools];
    for (const raw of allRoleSkills) {
      const clean = raw.trim();
      if (!clean) continue;
      const lower = clean.toLowerCase();
      if (!uniqueSkillsMap.has(lower)) {
        uniqueSkillsMap.set(lower, { name: clean, category, relatedRoles: new Set([title]) });
      } else {
        uniqueSkillsMap.get(lower)!.relatedRoles.add(title);
      }
    }
  }

  // Also include any standalone skills definitions
  const skillsFile = path.resolve(__dirname, "../data-management/datasets/skill-topics/source/skills.json");
  const standaloneSkills = safeReadJson<Array<Record<string, unknown>>>(skillsFile) || [];
  for (const s of standaloneSkills) {
    const name = String(s.name || "").trim();
    if (!name) continue;
    const lower = name.toLowerCase();
    const category = String(s.category || "General");
    const roles = Array.isArray(s.relatedRoles) ? s.relatedRoles.map(String) : [];
    if (!uniqueSkillsMap.has(lower)) {
      uniqueSkillsMap.set(lower, { name, category, relatedRoles: new Set(roles) });
    } else {
      roles.forEach((r) => uniqueSkillsMap.get(lower)!.relatedRoles.add(r));
    }
  }

  const existingSkills = new Set(
    (await prisma.skillCatalog.findMany({ select: { name: true } })).map((s) => s.name)
  );
  const toInsert = Array.from(uniqueSkillsMap.values())
    .filter((s) => !existingSkills.has(s.name))
    .map((s) => ({
      name: s.name,
      category: s.category,
      relatedRoles: Array.from(s.relatedRoles),
      status: "active",
    }));

  if (toInsert.length > 0) {
    console.log(`[SEED] Inserting ${toInsert.length} new skills into SkillCatalog...`);
    const chunks = chunkArray(toInsert, CHUNK_SIZE);
    for (const chunk of chunks) {
      await withRetry(() => prisma.skillCatalog.createMany({ data: chunk, skipDuplicates: true }));
    }
  } else {
    console.log(`[SEED] SkillCatalog already contains all ${uniqueSkillsMap.size} role skills.`);
  }

  // Ingest Skill Questions
  const skillTestDir = path.resolve(__dirname, "../data-management/datasets/skill-test/source");
  if (fs.existsSync(skillTestDir)) {
    const files = fs.readdirSync(skillTestDir).filter((f) => f.endsWith(".json"));
    console.log(`[SEED] Scanning Skill MCQs from ${files.length} topic files...`);

    const allRecords: Array<{
      skillName: string;
      question: string;
      options: string[];
      correctAnswer: string;
      explanation: string | null;
      topic: string | null;
      difficulty: string;
      status: string;
      source: string;
    }> = [];

    const extraSkills = new Set<string>();

    for (const file of files) {
      const filePath = path.join(skillTestDir, file);
      const questions = safeReadJson<Array<Record<string, unknown>>>(filePath) || [];
      if (!Array.isArray(questions) || questions.length === 0) continue;

      for (const q of questions) {
        const skillName = String(q.skillName || file.replace(/\.json$/, "").replace(/_/g, " ")).trim();
        const questionText = String(q.question || "").trim();
        const opts = Array.isArray(q.options) ? q.options.map(String) : [];
        if (!questionText || opts.length === 0) continue;

        extraSkills.add(skillName);
        allRecords.push({
          skillName,
          question: questionText,
          options: opts,
          correctAnswer: String(q.correctAnswer || "A"),
          explanation: typeof q.explanation === "string" ? q.explanation : null,
          topic: typeof q.topic === "string" ? q.topic : null,
          difficulty: typeof q.difficulty === "string" ? q.difficulty : "Medium",
          status: "active",
          source: "dataset",
        });
      }
    }

    console.log(`[SEED] Found ${allRecords.length} Skill Questions across ${extraSkills.size} unique skills. Linking missing skills...`);
    const currentSkills = new Set(
      (await prisma.skillCatalog.findMany({ select: { name: true } })).map((s) => s.name)
    );
    const missing = Array.from(extraSkills)
      .filter((s) => !currentSkills.has(s))
      .map((name) => ({ name, category: "Technology", status: "active" }));
    if (missing.length > 0) {
      console.log(`[SEED] Adding ${missing.length} missing skills to SkillCatalog...`);
      const chunks = chunkArray(missing, CHUNK_SIZE);
      for (const chunk of chunks) {
        await withRetry(() => prisma.skillCatalog.createMany({ data: chunk, skipDuplicates: true }));
      }
    }

    console.log(`[SEED] Inserting ${allRecords.length} Skill Questions in chunks of ${CHUNK_SIZE}...`);
    let totalQuestionsInserted = 0;
    const chunks = chunkArray(allRecords, CHUNK_SIZE);
    let chunkIndex = 0;
    for (const chunk of chunks) {
      chunkIndex++;
      const res = await withRetry(() =>
        prisma.skillQuestion.createMany({
          data: chunk,
          skipDuplicates: true,
        })
      );
      totalQuestionsInserted += res.count;
      if (chunkIndex % 10 === 0 || chunkIndex === chunks.length) {
        console.log(`[SEED] Processed chunk ${chunkIndex}/${chunks.length} (+${res.count} rows)`);
      }
    }
    console.log(`[SEED] Seeded ${totalQuestionsInserted} Skill Questions successfully`);
  }
}

// ── 4. VOCABULARY, SPEED DRILLS & SPEAKING SCENARIOS ────────────────────────
async function seedVoiceAndSpeech() {
  // Vocabulary
  const vocabFile = path.resolve(__dirname, "../data-management/datasets/examly-vocabularies/source/Vocabulary.json");
  const vocabData = safeReadJson<Array<Record<string, unknown>>>(vocabFile) || [];
  if (vocabData.length > 0) {
    console.log(`[SEED] Ingesting ${vocabData.length} Vocabulary Words...`);
    const records = vocabData.map((v) => ({
      word: String(v.word || "").trim(),
      meaning: String(v.meaning || ""),
      example: typeof v.example === "string" ? v.example : null,
      tamilMeaning: typeof v.tamilMeaning === "string" ? v.tamilMeaning : null,
      synonyms: typeof v.synonyms === "string" ? v.synonyms : null,
      antonyms: typeof v.antonyms === "string" ? v.antonyms : null,
      difficulty: typeof v.difficulty === "string" ? v.difficulty : "Medium",
      category: typeof v.category === "string" ? v.category : "General",
      pronunciation: typeof v.pronunciation === "string" ? v.pronunciation : null,
      status: "active",
    })).filter((v) => v.word.length > 0 && v.meaning.length > 0);

    let inserted = 0;
    const chunks = chunkArray(records, CHUNK_SIZE);
    for (const chunk of chunks) {
      const res = await withRetry(() =>
        prisma.vocabularyWord.createMany({ data: chunk, skipDuplicates: true })
      );
      inserted += res.count;
    }
    console.log(`[SEED] Seeded ${inserted} Vocabulary Words successfully`);
  }

  // Speed Drills
  const speedDrillsFile = path.resolve(__dirname, "../data-management/datasets/speech-and-voice/source/SpeedDrill/Speed_drill.json");
  const speedDrillsData = safeReadJson<Array<Record<string, unknown>>>(speedDrillsFile) || [];
  if (speedDrillsData.length > 0) {
    console.log(`[SEED] Ingesting ${speedDrillsData.length} Speed Drills...`);
    // The phrase column is not unique, so a plain createMany would duplicate
    // the whole pool on every re-seed (the historical 1,500-row pool). Skip
    // phrases that already exist (case-insensitive) to remain idempotent.
    const existingDrills = await prisma.speedDrill.findMany({ select: { phrase: true } });
    const existingPhrases = new Set(
      existingDrills.map((d) => d.phrase.trim().toLowerCase()).filter(Boolean),
    );
    const records = speedDrillsData.map((d, index) => ({
      phrase: String(d.phrase || ""),
      title: typeof d.title === "string" ? d.title : `Speed Drill #${index + 1}`,
      category: typeof d.category === "string" ? d.category : "Tongue Twisters",
      difficulty: typeof d.difficulty === "string" ? d.difficulty : "Medium",
      focusSounds: Array.isArray(d.focusSounds) ? d.focusSounds.map(String) : [],
      tip: typeof d.tip === "string" ? d.tip : null,
      timeLimitSec: typeof d.timeLimitSec === "number" ? d.timeLimitSec : 30,
      sortOrder: typeof d.sortOrder === "number" ? d.sortOrder : index * 10,
      status: "active",
    })).filter((d) => d.phrase.length > 0 && !existingPhrases.has(d.phrase.trim().toLowerCase()));

    let inserted = 0;
    const chunks = chunkArray(records, CHUNK_SIZE);
    for (const chunk of chunks) {
      const res = await withRetry(() =>
        prisma.speedDrill.createMany({ data: chunk, skipDuplicates: true })
      );
      inserted += res.count;
    }
    console.log(`[SEED] Seeded ${inserted} Speed Drills successfully (${speedDrillsData.length - records.length} already present)`);
  }

  // Speaking Scenarios
  const scenariosFile = path.resolve(__dirname, "../data-management/datasets/speech-and-voice/source/SpeakingScenarios/Speaking_Mock.json");
  const scenariosData = safeReadJson<Array<Record<string, unknown>>>(scenariosFile) || [];
  if (scenariosData.length > 0) {
    console.log(`[SEED] Ingesting ${scenariosData.length} Speaking Scenarios...`);
    let inserted = 0;
    for (const s of scenariosData) {
      const scenarioNo = String(s.scenarioNo || `speaking-${inserted + 1}`);
      const title = String(s.title || "Speaking Scenario");
      const category = String(s.category || "General");
      const difficulty = String(s.difficulty || "Medium");
      const situation = String(s.situation || "");
      const objective = typeof s.objective === "string" ? s.objective : null;
      const instructions = Array.isArray(s.instructions) ? s.instructions.map(String) : [];
      const conversationGoal = typeof s.conversationGoal === "string" ? s.conversationGoal : null;
      const estimatedDuration = typeof s.estimatedDuration === "string" ? s.estimatedDuration : "5 minutes";
      const timeLimit = typeof s.timeLimit === "number" ? s.timeLimit : 300;
      const sortOrder = typeof s.sortOrder === "number" ? s.sortOrder : (inserted + 1) * 10;

      await withRetry(() =>
        prisma.speakingScenario.upsert({
          where: { scenarioNo },
          update: {
            title,
            category,
            difficulty,
            situation,
            objective,
            instructions,
            conversationGoal,
            estimatedDuration,
            timeLimit,
            sortOrder,
            status: "active",
          },
          create: {
            scenarioNo,
            title,
            category,
            difficulty,
            situation,
            objective,
            instructions,
            conversationGoal,
            estimatedDuration,
            timeLimit,
            sortOrder,
            status: "active",
          },
        })
      );
      inserted++;
    }
    console.log(`[SEED] Seeded ${inserted} Speaking Scenarios successfully`);
  }
}

// ── 5. DAILY CHALLENGES ─────────────────────────────────────────────────────
async function seedDailyChallenges() {
  const challengeFileCandidates = [
    path.resolve(__dirname, "../data-management/datasets/daily-challenges/daily-challenges.json"),
    path.resolve(__dirname, "../data-management/datasets/daily-challenge/source/challenges.json"),
  ];
  const challengeFile = challengeFileCandidates.find((f) => fs.existsSync(f)) || challengeFileCandidates[0];
  const challenges = safeReadJson<Array<Record<string, unknown>>>(challengeFile) || [];
  if (challenges.length > 0) {
    console.log(`[SEED] Ingesting ${challenges.length} Open-Search IQ Puzzles / Daily Challenges...`);
    for (const c of challenges) {
      const day = typeof c.day === "number" ? c.day : 1;
      const questionSpec = (c.questionSpec && typeof c.questionSpec === "object")
        ? (c.questionSpec as Prisma.InputJsonValue)
        : Prisma.JsonNull;

      await withRetry(() =>
        prisma.dailyChallenge.upsert({
          where: { day },
          update: {
            title: String(c.title || `Day ${day} Challenge`),
            type: String(c.type || "puzzle"),
            topic: typeof c.topic === "string" ? c.topic : null,
            description: String(c.description || ""),
            instructions: String(c.instructions || ""),
            difficulty: String(c.difficulty || "Medium"),
            questionSpec,
            xpReward: typeof c.xpReward === "number" ? c.xpReward : 50,
            status: "active",
          },
          create: {
            day,
            title: String(c.title || `Day ${day} Challenge`),
            type: String(c.type || "puzzle"),
            topic: typeof c.topic === "string" ? c.topic : null,
            description: String(c.description || ""),
            instructions: String(c.instructions || ""),
            difficulty: String(c.difficulty || "Medium"),
            questionSpec,
            xpReward: typeof c.xpReward === "number" ? c.xpReward : 50,
            status: "active",
          },
        })
      );
    }
    console.log(`[SEED] Seeded ${challenges.length} Open-Search Daily Challenges successfully`);
  }
}

// ── VERIFICATION SUMMARY TABLE ──────────────────────────────────────────────
async function printVerificationSummary() {
  const [
    achievements,
    emailTemplates,
    aptitudeCategories,
    aptitudeTopics,
    aptitudeLevels,
    aptitudeQuestions,
    roles,
    skills,
    skillQuestions,
    vocabulary,
    speedDrills,
    speakingScenarios,
    dailyChallenges,
  ] = await withRetry(() =>
    Promise.all([
      prisma.achievement.count(),
      prisma.emailTemplate.count(),
      prisma.aptitudeTopicCategory.count(),
      prisma.aptitudeTopic.count(),
      prisma.aptitudeTopicLevel.count(),
      prisma.aptitudeQuestion.count(),
      prisma.roleCatalog.count(),
      prisma.skillCatalog.count(),
      prisma.skillQuestion.count(),
      prisma.vocabularyWord.count(),
      prisma.speedDrill.count(),
      prisma.speakingScenario.count(),
      prisma.dailyChallenge.count(),
    ])
  );

  console.log("\n========================================================");
  console.log("       POSTGRESQL SEEDING VERIFICATION TABLE            ");
  console.log("========================================================");
  console.table([
    { Table: "achievements", "Total Rows": achievements, Status: achievements > 0 ? "OK" : "EMPTY" },
    { Table: "email_templates", "Total Rows": emailTemplates, Status: emailTemplates > 0 ? "OK" : "EMPTY" },
    { Table: "aptitude_topic_categories", "Total Rows": aptitudeCategories, Status: aptitudeCategories > 0 ? "OK" : "EMPTY" },
    { Table: "aptitude_topics", "Total Rows": aptitudeTopics, Status: aptitudeTopics > 0 ? "OK" : "EMPTY" },
    { Table: "aptitude_topic_levels", "Total Rows": aptitudeLevels, Status: aptitudeLevels > 0 ? "OK" : "EMPTY" },
    { Table: "aptitude_questions", "Total Rows": aptitudeQuestions, Status: aptitudeQuestions > 0 ? "OK" : "EMPTY" },
    { Table: "role_catalog", "Total Rows": roles, Status: roles > 0 ? "OK" : "EMPTY" },
    { Table: "skill_catalog", "Total Rows": skills, Status: skills > 0 ? "OK" : "EMPTY" },
    { Table: "skill_questions", "Total Rows": skillQuestions, Status: skillQuestions > 0 ? "OK" : "EMPTY" },
    { Table: "vocabulary_words", "Total Rows": vocabulary, Status: vocabulary > 0 ? "OK" : "EMPTY" },
    { Table: "speed_drills", "Total Rows": speedDrills, Status: speedDrills > 0 ? "OK" : "EMPTY" },
    { Table: "speaking_scenarios", "Total Rows": speakingScenarios, Status: speakingScenarios > 0 ? "OK" : "EMPTY" },
    { Table: "daily_challenges", "Total Rows": dailyChallenges, Status: dailyChallenges > 0 ? "OK" : "EMPTY" },
  ]);
  console.log("========================================================\n");
}

async function main() {
  console.log("[SEED] Starting comprehensive database seeding pipeline...");
  await seedAchievements();
  await seedEmailTemplates();
  await seedAptitude();
  await seedRolesAndSkills();
  await seedVoiceAndSpeech();
  await seedDailyChallenges();
  await printVerificationSummary();
  console.log("[SEED] All datasets successfully ingested into PostgreSQL!");
}

main()
  .catch((e) => {
    console.error("[ERROR] Seeding pipeline failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });