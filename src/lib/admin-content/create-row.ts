/** Single-row write path: one validated create per collection (Create modal). */

import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

import {
  asStringArray,
  optStr,
  optStrDefault,
  optionsToArray,
  optionsToObject,
  type AnyRec,
  type Key,
} from "./shared";
import { sanitizeFields, sessionNorm, VOCAB_ALLOWED_FIELDS } from "./sanitize";
import { ensureAptitudeHierarchy, ensureAptitudeTopicCategory, syncRoleSkills } from "./sync";
import { buildSpeedDrillData, buildSpeakingScenarioData } from "./builders";

export async function createRow(key: Key, body: AnyRec, tx: Prisma.TransactionClient = prisma) {
  const db = tx as typeof prisma;
  switch (key) {
    case "vocabulary": {
      const bodySanitized = sanitizeFields(key, body, VOCAB_ALLOWED_FIELDS);
      const word = String(bodySanitized.word || "").trim();
      const meaning = String(bodySanitized.meaning || "").trim();
      if (!word || !meaning) throw Object.assign(new Error("Word and meaning are required"), { status: 400 });
      return db.vocabularyWord.create({
        data: {
          word, meaning,
          example: optStr(bodySanitized.example),
          tamilMeaning: optStr(bodySanitized.tamilMeaning),
          synonyms: Array.isArray(bodySanitized.synonyms) ? bodySanitized.synonyms.join(", ") : optStr(bodySanitized.synonyms),
          antonyms: Array.isArray(bodySanitized.antonyms) ? bodySanitized.antonyms.join(", ") : optStr(bodySanitized.antonyms),
          difficulty: optStrDefault(bodySanitized.difficulty, "Medium"),
          category: optStrDefault(bodySanitized.category, "General"),
          pronunciation: optStr(bodySanitized.pronunciation),
          status: optStrDefault(bodySanitized.status, "active"),
        },
      });
    }
    case "aptitude": {
      const question = String(body.question || "").trim();
      const options = optionsToArray(body.options);
      if (!question) throw Object.assign(new Error("Question text is required"), { status: 400 });
      if (options.length < 2) throw Object.assign(new Error("At least two options are required"), { status: 400 });
      // Coerce once so the created row and the derived topic hierarchy use the
      // exact same values - they must never drift apart.
      const rowTopic = optStr(body.topic);
      const hierarchy = {
        category: optStrDefault(body.category, "Quantitative"),
        topic: rowTopic,
        level: optStr(body.level),
        subtopic: optStr(body.subtopic),
      };
      const created = await db.aptitudeQuestion.create({
        data: {
          question,
          options: optionsToObject(options),
          correctAnswer: String(body.correctAnswer || "A"),
          explanation: optStr(body.explanation),
          topic: hierarchy.topic,
          subtopic: hierarchy.subtopic,
          level: hierarchy.level,
          difficulty: optStrDefault(body.difficulty, "Easy"),
          category: hierarchy.category,
          status: optStrDefault(body.status, "active"),
        },
      });
      await ensureAptitudeHierarchy(hierarchy).catch(() => null);
      return created;
    }
    case "skillQuestions": {
      const question = String(body.question || "").trim();
      const options = optionsToArray(body.options);
      const skillName = String(body.skillName || body.skillId || "").trim();
      if (!question) throw Object.assign(new Error("Question text is required"), { status: 400 });
      if (!skillName) throw Object.assign(new Error("Skill is required"), { status: 400 });
      if (options.length < 2) throw Object.assign(new Error("At least two options are required"), { status: 400 });
      if (!body.correctAnswer) throw Object.assign(new Error("Correct answer is required"), { status: 400 });
      return db.skillQuestion.create({
        data: {
          skillName, question, options,
          correctAnswer: String(body.correctAnswer),
          topic: optStr(body.topic),
          difficulty: optStrDefault(body.difficulty, "Medium"),
          status: body.enabled === false ? "inactive" : optStrDefault(body.status, "active"),
        },
      });
    }
    case "roles": {
      const title = String(body.title || "").trim();
      if (!title) throw Object.assign(new Error("Role title is required"), { status: 400 });
      const allowedRoleFields = [
        "title", "category", "description", "skillRequirements", "mustHave", "goodToHave", "coreTopics",
        "Tools", "tools", "softSkills", "certifications", "normalSkills",
        "essentialSkills", "advancedSkills", "recommendedSkills", "bonusAdvanced", "languages",
        "frameworks", "aptitudeTopics", "status",
      ];
      const s = sanitizeFields(key, body, allowedRoleFields);
      const sr = (s.skillRequirements && typeof s.skillRequirements === "object") ? (s.skillRequirements as AnyRec) : {};
      const mustHave = asStringArray(sr.mustHave || s.mustHave || s.essentialSkills);
      const goodToHave = asStringArray(sr.goodToHave || s.goodToHave || s.recommendedSkills);
      const bonusAdvanced = asStringArray(sr.bonusAdvanced || s.bonusAdvanced || s.advancedSkills);
      const softSkills = asStringArray(s.softSkills || s.normalSkills);
      const tools = asStringArray(s.Tools || s.tools);
      const coreTopics = asStringArray(s.coreTopics);
      const certifications = asStringArray(s.certifications);

      const roleTitle = String(s.title ?? title);
      const roleCategory = optStrDefault(s.category, "General");
      const created = await db.roleCatalog.create({
        data: {
          title: roleTitle,
          category: roleCategory,
          description: optStr(s.description),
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
          status: optStrDefault(s.status, "active"),
        },
      });
      await syncRoleSkills({
        title: roleTitle,
        category: roleCategory,
        mustHave,
        goodToHave,
        coreTopics,
        tools,
        languages: asStringArray(s.languages),
        frameworks: asStringArray(s.frameworks),
      }).catch(() => null);
      return created;
    }
    case "challenges": {
      const title = String(body.title || body.question || "").trim();
      if (!title) throw Object.assign(new Error("Challenge title is required"), { status: 400 });
      const allowedChallengeFields = ["title", "type", "description", "instructions", "taskText", "category", "topic", "difficulty", "xpReward", "status"];
      const bodySanitized = sanitizeFields(key, body, allowedChallengeFields);
      const max = await db.dailyChallenge.aggregate({ _max: { day: true } });
      const day = Number(bodySanitized.day) || (max._max.day || 0) + 1;
      return db.dailyChallenge.create({
        data: {
          day,
          type: optStrDefault(bodySanitized.type, optStrDefault(body.category, "aptitude")),
          title,
          description: optStrDefault(bodySanitized.description, optStrDefault(body.explanation, title)),
          instructions: optStrDefault(bodySanitized.instructions, ""),
          taskText: optStr(bodySanitized.taskText),
          category: optStr(bodySanitized.category),
          topic: optStr(bodySanitized.topic),
          difficulty: optStrDefault(bodySanitized.difficulty, "Medium"),
          xpReward: Number(bodySanitized.xpReward) || 50,
          status: optStrDefault(bodySanitized.status, "active"),
        },
      });
    }
    case "interviewBank": {
      const question = String(body.question || "").trim();
      if (!question) throw Object.assign(new Error("Question text is required"), { status: 400 });
      const allowedInterviewFields = ["question", "questionNorm", "role", "category", "difficulty", "kind", "tips", "sampleAnswer", "status"];
      const bodySanitized = sanitizeFields(key, body, allowedInterviewFields);
      return db.interviewQuestion.create({
        data: {
          question,
          questionNorm: question.toLowerCase().replace(/\s+/g, " ").trim(),
          role: optStrDefault(bodySanitized.role, "All Roles"),
          category: optStrDefault(bodySanitized.category, "General"),
          difficulty: optStrDefault(bodySanitized.difficulty, "Medium"),
          kind: optStrDefault(bodySanitized.kind, "Technical"),
          tips: optStr(bodySanitized.tips),
          sampleAnswer: optStr(bodySanitized.sampleAnswer),
          status: optStrDefault(bodySanitized.status, "active"),
        },
      });
    }
    case "interviewSession": {
      const question = String(body.text || body.question || "").trim();
      if (!question) throw Object.assign(new Error("Question text is required"), { status: 400 });
      return db.interviewQuestion.create({
        data: {
          question,
          questionNorm: sessionNorm(question),
          role: "All Roles",
          category: "Session",
          difficulty: "Medium",
          kind: "Session",
          tips: null,
          sampleAnswer: null,
          status: optStrDefault(body.status, "active"),
        },
      });
    }
    case "achievements": {
      const name = String(body.name || "").trim();
      if (!name) throw Object.assign(new Error("Badge name is required"), { status: 400 });
      const allowedAchievementFields = ["name", "description", "category", "icon", "points", "xpReward", "status"];
      const bodySanitized = sanitizeFields(key, body, allowedAchievementFields);
      const badgeId = String(bodySanitized.badgeId || name).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60) || `badge-${Date.now().toString(36)}`;
      return db.achievement.create({
        data: {
          badgeId,
          name: String(bodySanitized.name ?? name),
          description: String(bodySanitized.desc || bodySanitized.description || ""),
          category: optStrDefault(bodySanitized.category, "general"),
          icon: optStrDefault(bodySanitized.icon, "Star"),
          xpReward: Number(bodySanitized.points ?? bodySanitized.xpReward) || 50,
          status: optStrDefault(bodySanitized.status, "active"),
        },
      });
    }
    case "speedDrills": {
      return db.speedDrill.create({
        data: buildSpeedDrillData(body),
      });
    }
    case "speakingScenarios": {
      return db.speakingScenario.create({
        data: buildSpeakingScenarioData(body),
      });
    }
    case "topics": {
      const name = String(body.name || "").trim();
      if (!name) throw Object.assign(new Error("Topic name is required"), { status: 400 });
      const moduleLabel = body.module === "Skill Test"
        ? "Skill Test"
        : (typeof body.module === "string" && body.module ? body.module : "Aptitude");
      const cat = await ensureAptitudeTopicCategory(moduleLabel);
      const created = await db.aptitudeTopic.create({ data: { name, categoryId: cat.id } });
      const subtopics = Array.isArray(body.subtopics)
        ? body.subtopics.map(String).filter(Boolean)
        : typeof body.subtopics === "string"
        ? body.subtopics.split(/[,;]/).map((s: string) => s.trim()).filter(Boolean)
        : [];
      if (subtopics.length > 0) {
        await db.aptitudeTopicLevel.create({
          data: { topicId: created.id, level: body.level ? String(body.level) : "Basic", subtopics },
        });
      }
      return created;
    }
    case "aptitudeTopics": {
      const categoryName = String(body.category || "quantitative_aptitude");
      let category = await prisma.aptitudeTopicCategory.findUnique({ where: { name: categoryName } });
      if (!category) category = await prisma.aptitudeTopicCategory.create({ data: { name: categoryName } });
      const topicName = body.topic || body.name;
      if (!topicName) throw Object.assign(new Error("Topic name is required"), { status: 400 });
      let topic = await prisma.aptitudeTopic.findFirst({ where: { name: String(topicName), categoryId: category.id } });
      if (!topic) topic = await prisma.aptitudeTopic.create({ data: { name: String(topicName), categoryId: category.id } });
      const level = typeof body.level === "string" && body.level ? body.level : "Basic";
      const subtopics = body.subtopics || [];
      if (!Array.isArray(subtopics)) throw Object.assign(new Error("Subtopics must be an array"), { status: 400 });
      const subtopicsList = subtopics.map(String);
      const existing = await prisma.aptitudeTopicLevel.findFirst({ where: { topicId: topic.id, level } });
      if (existing) return prisma.aptitudeTopicLevel.update({ where: { id: existing.id }, data: { subtopics: subtopicsList } });
      return prisma.aptitudeTopicLevel.create({ data: { topicId: topic.id, level, subtopics: subtopicsList } });
    }
    case "emailTemplates": {
      const tKey = String(body.key || "").trim();
      const name = String(body.name || "").trim();
      const subject = String(body.subject || "").trim();
      const bodyHtml = String(body.bodyHtml || "").trim();
      if (!tKey || !name || !subject || !bodyHtml) {
        throw Object.assign(new Error("key, name, subject, and bodyHtml are required"), { status: 400 });
      }
      const bodyText = String(body.bodyText || "");
      const description = body.description ? String(body.description).trim() : null;
      const variables = Array.isArray(body.variables) ? body.variables.map(String) : [];
      const status = optStrDefault(body.status, "active");
      return db.emailTemplate.upsert({
        where: { key: tKey },
        update: {
          name,
          subject,
          bodyHtml,
          bodyText,
          description,
          variables,
          status,
        },
        create: {
          key: tKey,
          name,
          subject,
          bodyHtml,
          bodyText,
          description,
          variables,
          status,
        },
      });
    }
  }
}
