/**
 * Pure row-shape payloads for single creates and bulk imports.
 *
 * Same validation and field mapping as the DB-touching write path, but these
 * builders only validate and coerce - they never touch Prisma - so the
 * single-create and bulk-import paths can never drift apart.
 */

import {
  asStringArray,
  optStr,
  optStrDefault,
  optionsToArray,
  optionsToObject,
  type AnyRec,
  type Key,
} from "./shared";
import { sanitizeFields, sessionNorm, interviewNorm, VOCAB_ALLOWED_FIELDS } from "./sanitize";
/** Prisma-shaped Speed Drill payload (mirrors the SpeedDrill model). */
export interface SpeedDrillUpsert {
  phrase: string;
  title: string | null;
  category: string;
  difficulty: string;
  focusSounds: string[];
  tip: string | null;
  timeLimitSec: number;
  sortOrder: number;
  status: string;
}

/**
 * Shared Speed Drill payload builder: same validation + defaults for single
 * creates and bulk imports, so both paths can never drift apart.
 */
export function buildSpeedDrillData(body: AnyRec): SpeedDrillUpsert {
  const phrase = String(body.phrase || "").trim();
  if (!phrase) throw Object.assign(new Error("Drill phrase is required"), { status: 400 });
  const allowed = ["phrase", "title", "category", "difficulty", "focusSounds", "tip", "timeLimitSec", "sortOrder", "status"];
  const s: AnyRec = {};
  for (const f of allowed) {
    if (f in body) s[f] = body[f];
  }
  return {
    phrase,
    title: optStr(s.title),
    category: optStrDefault(s.category, "General"),
    difficulty: optStrDefault(s.difficulty, "Medium"),
    focusSounds: asStringArray(s.focusSounds),
    tip: optStr(s.tip),
    timeLimitSec: Number(s.timeLimitSec) || 30,
    sortOrder: Number(s.sortOrder) || 0,
    status: optStrDefault(s.status, "active"),
  };
}

/**
 * URL-safe slug used when an admin does not supply an explicit scenario id.
 * Named distinctly from any other helper in this module.
 */
function speakingScenarioSlug(v: string): string {
  return v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
}

/** Mirrors the static library's difficulty → duration label. */
function estimateScenarioDuration(difficulty: string): string {
  if (difficulty === "Easy") return "2-5 minutes";
  if (difficulty === "Hard") return "4-5 minutes";
  return "3-5 minutes";
}

/** Prisma-shaped Speaking Scenario payload (mirrors the SpeakingScenario model). */
export interface SpeakingScenarioUpsert {
  scenarioNo: string;
  title: string;
  category: string;
  difficulty: string;
  situation: string;
  objective: string | null;
  instructions: string[];
  conversationGoal: string | null;
  estimatedDuration: string;
  timeLimit: number;
  sortOrder: number;
  status: string;
}

/**
 * Shared Speaking Mock payload builder: same validation + defaults for single
 * creates and bulk imports, so both paths can never drift apart.
 *
 * `scenarioNo` is the stable string id the learner-facing library keys drafts,
 * completion counts and /api/speaking-mock/complete on. Admins may set it
 * explicitly; otherwise one is derived from the title so every row stays
 * addressable.
 */
export function buildSpeakingScenarioData(body: AnyRec): SpeakingScenarioUpsert {
  const title = String(body.title || "").trim();
  if (!title) throw Object.assign(new Error("Scenario title is required"), { status: 400 });
  const situation = String(body.situation || "").trim();
  if (!situation) throw Object.assign(new Error("Situation is required"), { status: 400 });
  const allowed = ["scenarioNo", "title", "category", "difficulty", "situation", "objective", "instructions", "conversationGoal", "estimatedDuration", "timeLimit", "sortOrder", "status"];
  const s: AnyRec = {};
  for (const f of allowed) {
    if (f in body) s[f] = body[f];
  }
  const difficulty = optStrDefault(s.difficulty, "Medium");
  const explicitNo = String(s.scenarioNo || "").trim();
  return {
    scenarioNo: explicitNo || `speaking-${speakingScenarioSlug(title)}`,
    title,
    category: optStrDefault(s.category, "General"),
    difficulty,
    situation,
    objective: optStr(s.objective),
    instructions: asStringArray(s.instructions),
    conversationGoal: optStr(s.conversationGoal),
    estimatedDuration: optStrDefault(s.estimatedDuration, estimateScenarioDuration(difficulty)),
    timeLimit: Number(s.timeLimit) || 300,
    sortOrder: Number(s.sortOrder) || 0,
    status: optStrDefault(s.status, "active"),
  };
}

/**
 * Pure row-shape builder for imports (part 1: vocabulary/aptitude/skills).
 * Same validation and field mapping as `createRow`, but returns the `data`
 * payload instead of hitting the DB.
 */
function buildImportDataPart1(key: Key, body: AnyRec): AnyRec | null {
  switch (key) {
    case "vocabulary": {
      const s = sanitizeFields(key, body, VOCAB_ALLOWED_FIELDS);
      const word = String(s.word || "").trim();
      const meaning = String(s.meaning || "").trim();
      if (!word || !meaning) throw Object.assign(new Error("Word and meaning are required"), { status: 400 });
      return {
        word, meaning,
        example: s.example || null,
        tamilMeaning: s.tamilMeaning || null,
        synonyms: Array.isArray(s.synonyms) ? s.synonyms.join(", ") : s.synonyms || null,
        antonyms: Array.isArray(s.antonyms) ? s.antonyms.join(", ") : s.antonyms || null,
        difficulty: s.difficulty || "Medium",
        category: s.category || "General",
        pronunciation: s.pronunciation || null,
        status: s.status || "active",
      };
    }
    case "aptitude": {
      const question = String(body.question || "").trim();
      const options = optionsToArray(body.options);
      if (!question) throw Object.assign(new Error("Question text is required"), { status: 400 });
      if (options.length < 2) throw Object.assign(new Error("At least two options are required"), { status: 400 });
      return {
        question,
        options: optionsToObject(options),
        correctAnswer: String(body.correctAnswer || "A"),
        explanation: body.explanation || null,
        topic: body.topic || null,
        subtopic: body.subtopic || null,
        level: body.level || null,
        difficulty: body.difficulty || "Easy",
        category: body.category || "Quantitative",
        status: body.status || "active",
      };
    }
    case "skillQuestions": {
      const question = String(body.question || "").trim();
      const options = optionsToArray(body.options);
      const skillName = String(body.skillName || body.skillId || "").trim();
      if (!question) throw Object.assign(new Error("Question text is required"), { status: 400 });
      if (!skillName) throw Object.assign(new Error("Skill is required"), { status: 400 });
      if (options.length < 2) throw Object.assign(new Error("At least two options are required"), { status: 400 });
      if (!body.correctAnswer) throw Object.assign(new Error("Correct answer is required"), { status: 400 });
      return {
        skillName, question, options,
        correctAnswer: String(body.correctAnswer),
        topic: body.topic || null,
        difficulty: body.difficulty || "Medium",
        status: body.enabled === false ? "inactive" : body.status || "active",
      };
    }
    default:
      return null;
  }
}

/**
 * Pure row-shape builder for imports (part 2: roles/challenges/bank/badges).
 * `dayCtx` supplies sequential `day` values for challenges; the starting day
 * (max+1) is loaded once by the caller.
 */
function buildImportDataPart2(
  key: Key,
  body: AnyRec,
  dayCtx?: { getNextDay: () => number; claimDay: (d: number) => void },
): AnyRec | null {
  switch (key) {
    case "roles": {
      const title = String(body.title || "").trim();
      if (!title) throw Object.assign(new Error("Role title is required"), { status: 400 });
      const fields = [
        "title", "category", "description", "skillRequirements", "mustHave", "goodToHave", "coreTopics",
        "Tools", "tools", "softSkills", "certifications", "normalSkills",
        "essentialSkills", "advancedSkills", "recommendedSkills", "bonusAdvanced", "languages",
        "frameworks", "aptitudeTopics", "status",
      ];
      const s = sanitizeFields(key, body, fields);
      const sr = (s.skillRequirements && typeof s.skillRequirements === "object") ? (s.skillRequirements as AnyRec) : {};
      const mustHave = asStringArray(sr.mustHave || s.mustHave || s.essentialSkills);
      const goodToHave = asStringArray(sr.goodToHave || s.goodToHave || s.recommendedSkills);
      const bonusAdvanced = asStringArray(sr.bonusAdvanced || s.bonusAdvanced || s.advancedSkills);
      const softSkills = asStringArray(s.softSkills || s.normalSkills);
      const tools = asStringArray(s.Tools || s.tools);
      const coreTopics = asStringArray(s.coreTopics);
      const certifications = asStringArray(s.certifications);

      return {
        title: s.title,
        category: s.category || "General",
        description: s.description || null,
        skillRequirements: {
          mustHave,
          goodToHave,
          bonusAdvanced,
        },
        coreTopics,
        tools,
        softSkills,
        certifications,
        normalSkills: softSkills,
        essentialSkills: mustHave,
        advancedSkills: bonusAdvanced,
        recommendedSkills: goodToHave,
        languages: asStringArray(s.languages),
        frameworks: asStringArray(s.frameworks),
        aptitudeTopics: asStringArray(s.aptitudeTopics),
        status: s.status || "active",
      };
    }
    case "challenges": {
      const title = String(body.title || body.question || "").trim();
      if (!title) throw Object.assign(new Error("Challenge title is required"), { status: 400 });
      const fields = ["title", "type", "description", "instructions", "taskText", "category", "topic", "difficulty", "xpReward", "status"];
      const s = sanitizeFields(key, body, fields);
      const explicitDay = Number(s.day ?? body.day);
      const day = Number.isFinite(explicitDay) && explicitDay > 0
        ? explicitDay
        : (dayCtx?.getNextDay() ?? 1);
      dayCtx?.claimDay(day);
      return {
        day,
        type: s.type || body.category || "aptitude",
        title,
        description: s.description || body.explanation || title,
        instructions: s.instructions || "",
        taskText: s.taskText || null,
        category: s.category || null,
        topic: s.topic || null,
        difficulty: s.difficulty || "Medium",
        xpReward: Number(s.xpReward) || 50,
        status: s.status || "active",
      };
    }
    case "interviewBank": {
      const question = String(body.question || "").trim();
      if (!question) throw Object.assign(new Error("Question text is required"), { status: 400 });
      const fields = ["question", "questionNorm", "role", "category", "difficulty", "kind", "tips", "sampleAnswer", "status"];
      const s = sanitizeFields(key, body, fields);
      return {
        question,
        questionNorm: interviewNorm(question),
        role: s.role || "All Roles",
        category: s.category || "General",
        difficulty: s.difficulty || "Medium",
        kind: s.kind || "Technical",
        tips: s.tips || null,
        sampleAnswer: s.sampleAnswer || null,
        status: s.status || "active",
      };
    }
    case "interviewSession": {
      const question = String(body.text || body.question || "").trim();
      if (!question) throw Object.assign(new Error("Question text is required"), { status: 400 });
      return {
        question,
        questionNorm: sessionNorm(question),
        role: "All Roles",
        category: "Session",
        difficulty: "Medium",
        kind: "Session",
        tips: null,
        sampleAnswer: null,
        status: body.status || "active",
      };
    }
    case "achievements": {
      const name = String(body.name || "").trim();
      if (!name) throw Object.assign(new Error("Badge name is required"), { status: 400 });
      const fields = ["name", "description", "category", "icon", "points", "xpReward", "status"];
      const s = sanitizeFields(key, body, fields);
      const badgeId = String(body.badgeId || name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || `badge-${Date.now().toString(36)}`;
      return {
        badgeId,
        name: s.name,
        description: s.desc || s.description || "",
        category: s.category || "general",
        icon: s.icon || "Star",
        xpReward: Number(s.points ?? s.xpReward) || 50,
        status: s.status || "active",
      };
    }
    case "speedDrills": {
      // Fresh spread literal keeps the payload assignable to the dynamic
      // AnyRec row shape while the builder itself stays fully typed.
      return { ...buildSpeedDrillData(body) };
    }
    case "speakingScenarios": {
      return { ...buildSpeakingScenarioData(body) };
    }
    case "emailTemplates": {
      const tKey = String(body.key || "").trim();
      const name = String(body.name || "").trim();
      const subject = String(body.subject || "").trim();
      const bodyHtml = String(body.bodyHtml || "").trim();
      if (!tKey || !name || !subject || !bodyHtml) {
        throw Object.assign(new Error("key, name, subject, and bodyHtml are required"), { status: 400 });
      }
      return {
        key: tKey,
        name,
        subject,
        bodyHtml,
        bodyText: String(body.bodyText || ""),
        description: body.description ? String(body.description).trim() : null,
        variables: Array.isArray(body.variables) ? body.variables.map(String) : [],
        status: String(body.status || "active"),
      };
    }
    default:
      return null;
  }
}

/** Dispatch to the part builders above; throws for unknown keys. */
export function buildImportData(
  key: Key,
  body: AnyRec,
  dayCtx?: { getNextDay: () => number; claimDay: (d: number) => void },
): AnyRec {
  const data = buildImportDataPart1(key, body) ?? buildImportDataPart2(key, body, dayCtx);
  if (!data) throw Object.assign(new Error(`Unsupported collection "${key}"`), { status: 400 });
  return data;
}
