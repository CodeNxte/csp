import "server-only";

import { prisma } from "@/server/db";
import { generateJson, resolveDefaultFreeModel, resolveFreeModelRotation } from "@/lib/ai/puter";
import { WHITELIST_MODELS } from "@/lib/puter-ai-router";
import { env } from "@/lib/env";

export type CreativityContentType =
  | "vocabulary"
  | "aptitude"
  | "skill_questions"
  | "speed_drills"
  | "speaking_scenarios"
  | "interview_questions";

export interface CreativityGenerateOptions {
  contentType: CreativityContentType;
  topic?: string;
  category?: string;
  role?: string;
  skillId?: number;
  difficulty?: "Easy" | "Medium" | "Hard" | "Mixed";
  distribution?: {
    Easy: number;
    Medium: number;
    Hard: number;
  };
  count?: number;
  instructions?: string;
  language?: string;
}

export interface GeneratedItemPreview {
  tempId: string;
  contentType: CreativityContentType;
  data: Record<string, unknown>;
  isValid: boolean;
  errors: string[];
  isDuplicate: boolean;
}

export interface GenerationBatchResult {
  contentType: CreativityContentType;
  requestedCount: number;
  generatedCount: number;
  validatedCount: number;
  rejectedCount: number;
  shortfall: number;
  items: GeneratedItemPreview[];
  modelUsed: string;
  jobId?: string;
}

/** Resolves model with primary AI priority or configurable env */
export async function getGenerationModel(): Promise<string> {
  const configuredModel = env.ai.questionGenerationModel || process.env.QUESTION_GENERATION_MODEL || WHITELIST_MODELS.GEMINI_2_5_FLASH;
  const rotation = await resolveFreeModelRotation();
  if (rotation.includes(`${configuredModel}:free`)) return `${configuredModel}:free`;
  if (rotation.includes(configuredModel)) return configuredModel;
  return rotation[0] || (await resolveDefaultFreeModel()) || configuredModel;
}

/** Normalizes difficulty */
export function normalizeDiff(val: unknown): "Easy" | "Medium" | "Hard" {
  const s = String(val || "Medium").toLowerCase();
  if (["easy", "basic", "beginner"].includes(s)) return "Easy";
  if (["hard", "advanced", "expert", "pro"].includes(s)) return "Hard";
  return "Medium";
}

// ── Validation Schemas per Content Type ──────────────────────────────────

export function validateVocabularyItem(raw: Record<string, unknown>, defaultCategory: string): { item: GeneratedItemPreview; isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const word = typeof raw.word === "string" ? raw.word.trim() : "";
  const meaning = typeof raw.meaning === "string" ? raw.meaning.trim() : "";
  const pronunciation = typeof raw.pronunciation === "string" ? raw.pronunciation.trim() : "";
  const example = typeof raw.example === "string" ? raw.example.trim() : "";
  const synonyms = typeof raw.synonyms === "string" ? raw.synonyms.trim() : Array.isArray(raw.synonyms) ? raw.synonyms.join(", ") : "";
  const antonyms = typeof raw.antonyms === "string" ? raw.antonyms.trim() : Array.isArray(raw.antonyms) ? raw.antonyms.join(", ") : "";
  const difficulty = normalizeDiff(raw.difficulty);
  const category = typeof raw.category === "string" && raw.category.trim() ? raw.category.trim() : defaultCategory;

  if (!word || word.length < 2) errors.push("Word is required (min 2 chars).");
  if (!meaning || meaning.length < 5) errors.push("Meaning is required (min 5 chars).");

  const isValid = errors.length === 0;
  return {
    isValid,
    errors,
    item: {
      tempId: `vocab-${Math.random().toString(36).substring(2, 9)}`,
      contentType: "vocabulary",
      data: { word, meaning, pronunciation, example, synonyms, antonyms, difficulty, category, status: "active" },
      isValid,
      errors,
      isDuplicate: false,
    },
  };
}

export function validateAptitudeItem(raw: Record<string, unknown>, defaultTopic: string, defaultCat: string, defaultDiff: "Easy" | "Medium" | "Hard"): { item: GeneratedItemPreview; isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const question = typeof raw.question === "string" ? raw.question.trim() : "";
  const options = Array.isArray(raw.options) ? raw.options.map((o) => String(o ?? "").trim()).filter(Boolean) : [];
  const correctAnswer = typeof raw.correctAnswer === "string" ? raw.correctAnswer.trim() : "";
  const explanation = typeof raw.explanation === "string" ? raw.explanation.trim() : "";
  const difficulty = normalizeDiff(raw.difficulty ?? defaultDiff);
  const topic = typeof raw.topic === "string" && raw.topic.trim() ? raw.topic.trim() : defaultTopic;
  const category = typeof raw.category === "string" && raw.category.trim() ? raw.category.trim() : defaultCat;

  if (!question || question.length < 15) errors.push("Question must be at least 15 characters.");
  if (options.length !== 4) errors.push(`Question must have exactly 4 options (found ${options.length}).`);
  const uniqueOpts = new Set(options.map((o) => o.toLowerCase()));
  if (uniqueOpts.size !== options.length) errors.push("Options must be distinct.");
  if (!correctAnswer) errors.push("Correct answer is required.");
  else if (!options.some((o) => o.toLowerCase() === correctAnswer.toLowerCase())) {
    errors.push("Correct answer must match one of the 4 options.");
  }

  const isValid = errors.length === 0;
  return {
    isValid,
    errors,
    item: {
      tempId: `apt-${Math.random().toString(36).substring(2, 9)}`,
      contentType: "aptitude",
      data: { question, options, correctAnswer, explanation, difficulty, topic, category, status: "active" },
      isValid,
      errors,
      isDuplicate: false,
    },
  };
}

export function validateSkillQuestionItem(raw: Record<string, unknown>, skillCatalogId: number, defaultTopic: string, defaultDiff: "Easy" | "Medium" | "Hard"): { item: GeneratedItemPreview; isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const question = typeof raw.question === "string" ? raw.question.trim() : "";
  const options = Array.isArray(raw.options) ? raw.options.map((o) => String(o ?? "").trim()).filter(Boolean) : [];
  const correctAnswer = typeof raw.correctAnswer === "string" ? raw.correctAnswer.trim() : "";
  const explanation = typeof raw.explanation === "string" ? raw.explanation.trim() : "";
  const difficulty = normalizeDiff(raw.difficulty ?? defaultDiff);
  const topic = typeof raw.topic === "string" && raw.topic.trim() ? raw.topic.trim() : defaultTopic;

  if (!question || question.length < 15) errors.push("Question must be at least 15 characters.");
  if (options.length !== 4) errors.push(`Question must have exactly 4 options (found ${options.length}).`);
  const uniqueOpts = new Set(options.map((o) => o.toLowerCase()));
  if (uniqueOpts.size !== options.length) errors.push("Options must be distinct.");
  if (!correctAnswer) errors.push("Correct answer is required.");
  else if (!options.some((o) => o.toLowerCase() === correctAnswer.toLowerCase())) {
    errors.push("Correct answer must match one of the 4 options.");
  }

  const isValid = errors.length === 0;
  return {
    isValid,
    errors,
    item: {
      tempId: `sq-${Math.random().toString(36).substring(2, 9)}`,
      contentType: "skill_questions",
      data: { skillCatalogId, question, options, correctAnswer, explanation, difficulty, topic, status: "active" },
      isValid,
      errors,
      isDuplicate: false,
    },
  };
}

export function validateSpeedDrillItem(raw: Record<string, unknown>, defaultLevel: number, defaultPhase: number): { item: GeneratedItemPreview; isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const phrase = typeof raw.phrase === "string" ? raw.phrase.trim() : "";
  const level = Math.max(1, Math.min(10, Number(raw.level) || defaultLevel));
  const phase = Math.max(1, Math.min(5, Number(raw.phase) || defaultPhase));
  const targetWpm = Math.max(60, Math.min(220, Number(raw.targetWpm) || 120));
  const difficulty = normalizeDiff(raw.difficulty);
  const category = typeof raw.category === "string" && raw.category.trim() ? raw.category.trim() : "General";

  if (!phrase || phrase.length < 8) errors.push("Phrase must be at least 8 characters.");

  const isValid = errors.length === 0;
  return {
    isValid,
    errors,
    item: {
      tempId: `drill-${Math.random().toString(36).substring(2, 9)}`,
      contentType: "speed_drills",
      data: { level, phase, phrase, targetWpm, difficulty, category, status: "active" },
      isValid,
      errors,
      isDuplicate: false,
    },
  };
}

export function validateSpeakingScenarioItem(raw: Record<string, unknown>): { item: GeneratedItemPreview; isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const title = typeof raw.title === "string" ? raw.title.trim() : "";
  const category = typeof raw.category === "string" ? raw.category.trim() : "Workplace";
  const difficulty = normalizeDiff(raw.difficulty);
  const situation = typeof raw.situation === "string" ? raw.situation.trim() : "";
  const objective = typeof raw.objective === "string" ? raw.objective.trim() : "";
  const instructions = Array.isArray(raw.instructions) ? raw.instructions.map(String).filter(Boolean) : [];
  const suggestedDurationSeconds = Math.max(30, Math.min(600, Number(raw.suggestedDurationSeconds) || 120));

  if (!title || title.length < 5) errors.push("Title must be at least 5 characters.");
  if (!situation || situation.length < 15) errors.push("Situation must be at least 15 characters.");
  if (!objective || objective.length < 10) errors.push("Objective must be at least 10 characters.");

  const isValid = errors.length === 0;
  return {
    isValid,
    errors,
    item: {
      tempId: `scen-${Math.random().toString(36).substring(2, 9)}`,
      contentType: "speaking_scenarios",
      data: { title, category, difficulty, situation, objective, instructions, suggestedDurationSeconds, status: "active" },
      isValid,
      errors,
      isDuplicate: false,
    },
  };
}

export function validateInterviewQuestionItem(raw: Record<string, unknown>, defaultRole?: string): { item: GeneratedItemPreview; isValid: boolean; errors: string[] } {
  const errors: string[] = [];
  const question = typeof raw.question === "string" ? raw.question.trim() : "";
  const category = typeof raw.category === "string" ? raw.category.trim() : "Technical";
  const role = typeof raw.role === "string" && raw.role.trim() ? raw.role.trim() : defaultRole || "Software Engineer";
  const difficulty = normalizeDiff(raw.difficulty);
  const kind = String(raw.kind || "technical").toLowerCase() === "behavioral" ? "behavioral" : "technical";
  const sampleAnswer = typeof raw.sampleAnswer === "string" ? raw.sampleAnswer.trim() : "";
  const keyPoints = Array.isArray(raw.keyPoints) ? raw.keyPoints.map(String).filter(Boolean) : [];

  if (!question || question.length < 15) errors.push("Question must be at least 15 characters.");

  const isValid = errors.length === 0;
  return {
    isValid,
    errors,
    item: {
      tempId: `intq-${Math.random().toString(36).substring(2, 9)}`,
      contentType: "interview_questions",
      data: { question, category, role, difficulty, kind, sampleAnswer, keyPoints, status: "active" },
      isValid,
      errors,
      isDuplicate: false,
    },
  };
}

// ── Chunked Generation Engine ──────────────────────────────────────────

const CHUNK_SIZE = 25;

export async function generateContentInBatches(opts: CreativityGenerateOptions): Promise<GenerationBatchResult> {
  const { contentType, topic = "General", category = "General", role, skillId, instructions = "" } = opts;
  const model = await getGenerationModel();

  // Determine requested quantities per tier
  let tiersToGenerate: Array<{ difficulty: "Easy" | "Medium" | "Hard"; targetCount: number }> = [];

  if (opts.distribution) {
    if (opts.distribution.Easy > 0) tiersToGenerate.push({ difficulty: "Easy", targetCount: opts.distribution.Easy });
    if (opts.distribution.Medium > 0) tiersToGenerate.push({ difficulty: "Medium", targetCount: opts.distribution.Medium });
    if (opts.distribution.Hard > 0) tiersToGenerate.push({ difficulty: "Hard", targetCount: opts.distribution.Hard });
  } else {
    const totalCount = Math.max(1, Math.min(300, opts.count || 20));
    if (opts.difficulty === "Mixed" || !opts.difficulty) {
      const perTier = Math.floor(totalCount / 3);
      const rem = totalCount % 3;
      tiersToGenerate = [
        { difficulty: "Easy", targetCount: perTier + (rem > 0 ? 1 : 0) },
        { difficulty: "Medium", targetCount: perTier + (rem > 1 ? 1 : 0) },
        { difficulty: "Hard", targetCount: perTier },
      ];
    } else {
      tiersToGenerate = [{ difficulty: opts.difficulty, targetCount: totalCount }];
    }
  }

  const requestedCount = tiersToGenerate.reduce((sum, t) => sum + t.targetCount, 0);
  const allValidatedItems: GeneratedItemPreview[] = [];
  let totalGenerated = 0;
  let totalRejected = 0;

  for (const tier of tiersToGenerate) {
    let remainingForTier = tier.targetCount;

    while (remainingForTier > 0) {
      const batchCount = Math.min(CHUNK_SIZE, remainingForTier);
      let prompt = "";

      if (contentType === "vocabulary") {
        prompt = `You are an expert lexicographer and language educator for CareerSphereAI.
Generate exactly ${batchCount} distinct vocabulary words for the category "${category}" at "${tier.difficulty}" difficulty.
${instructions ? `Additional instructions: ${instructions}` : ""}
Return ONLY a JSON array of objects with keys:
"word": string,
"meaning": string,
"pronunciation": string,
"example": string,
"synonyms": string,
"antonyms": string,
"difficulty": "${tier.difficulty}",
"category": "${category}"
No markdown fences.`;
      } else if (contentType === "aptitude") {
        prompt = `You are a professional aptitude test creator for CareerSphereAI.
Generate exactly ${batchCount} distinct multiple-choice questions for topic "${topic}" (category: "${category}") at "${tier.difficulty}" difficulty.
${instructions ? `Additional requirements: ${instructions}` : ""}
Rules:
1. Each question must have exactly 4 options.
2. "correctAnswer" must match exactly one of the options.
3. Provide a clear, educational "explanation".
Return ONLY a JSON array of objects with keys:
"question": string,
"options": ["opt1", "opt2", "opt3", "opt4"],
"correctAnswer": string,
"explanation": string,
"difficulty": "${tier.difficulty}",
"topic": "${topic}",
"category": "${category}"
No markdown fences.`;
      } else if (contentType === "skill_questions") {
        prompt = `You are a technical assessment engineer for CareerSphereAI.
Generate exactly ${batchCount} multiple-choice technical questions for skill/topic "${topic}" at "${tier.difficulty}" difficulty.
${instructions ? `Specific syllabus/instructions: ${instructions}` : ""}
Rules:
1. Exactly 4 distinct plausible options.
2. "correctAnswer" matches one option character-for-character.
3. Provide a step-by-step "explanation".
Return ONLY a JSON array of objects with keys:
"question": string,
"options": ["opt1", "opt2", "opt3", "opt4"],
"correctAnswer": string,
"explanation": string,
"difficulty": "${tier.difficulty}",
"topic": "${topic}"
No markdown fences.`;
      } else if (contentType === "speed_drills") {
        prompt = `You are a speech and communication coach for CareerSphereAI.
Generate exactly ${batchCount} speaking speed drill practice phrases for level 1 (category: "${category}") at "${tier.difficulty}" difficulty.
${instructions ? `Instructions: ${instructions}` : ""}
Return ONLY a JSON array of objects with keys:
"phrase": string (concise, natural professional sentence),
"level": 1,
"phase": 1,
"targetWpm": 120,
"difficulty": "${tier.difficulty}",
"category": "${category}"
No markdown fences.`;
      } else if (contentType === "speaking_scenarios") {
        prompt = `You are a workplace communication coach for CareerSphereAI.
Generate exactly ${batchCount} conversational roleplay scenarios for category "${category}" at "${tier.difficulty}" difficulty.
${instructions ? `Instructions: ${instructions}` : ""}
Return ONLY a JSON array of objects with keys:
"title": string,
"category": "${category}",
"difficulty": "${tier.difficulty}",
"situation": string,
"objective": string,
"instructions": ["bullet1", "bullet2"],
"suggestedDurationSeconds": 120
No markdown fences.`;
      } else if (contentType === "interview_questions") {
        prompt = `You are a senior hiring manager for CareerSphereAI.
Generate exactly ${batchCount} interview questions for the role "${role || "Software Engineer"}" (category: "${category}") at "${tier.difficulty}" difficulty.
${instructions ? `Instructions: ${instructions}` : ""}
Return ONLY a JSON array of objects with keys:
"question": string,
"category": "${category}",
"role": "${role || "Software Engineer"}",
"difficulty": "${tier.difficulty}",
"kind": "technical",
"sampleAnswer": string,
"keyPoints": ["point1", "point2"]
No markdown fences.`;
      }

      try {
        const rawArray = await generateJson<Record<string, unknown>[]>([{ text: prompt }], {
          model,
          temperature: 0.3,
          maxOutputTokens: 3500,
        });

        if (Array.isArray(rawArray)) {
          totalGenerated += rawArray.length;
          for (const raw of rawArray) {
            let valResult: { item: GeneratedItemPreview; isValid: boolean; errors: string[] };

            if (contentType === "vocabulary") {
              valResult = validateVocabularyItem(raw, category);
            } else if (contentType === "aptitude") {
              valResult = validateAptitudeItem(raw, topic, category, tier.difficulty);
            } else if (contentType === "skill_questions") {
              valResult = validateSkillQuestionItem(raw, skillId || 1, topic, tier.difficulty);
            } else if (contentType === "speed_drills") {
              valResult = validateSpeedDrillItem(raw, 1, 1);
            } else if (contentType === "speaking_scenarios") {
              valResult = validateSpeakingScenarioItem(raw);
            } else {
              valResult = validateInterviewQuestionItem(raw, role);
            }

            if (valResult.isValid) {
              allValidatedItems.push(valResult.item);
              remainingForTier -= 1;
            } else {
              totalRejected += 1;
            }
          }
        }
      } catch (e) {
        console.warn(`[creativity-ai] Batch generation warning:`, e instanceof Error ? e.message : String(e));
        break; // Partial failure handling: preserve items generated so far
      }

      // Safety escape if batch failed to add any items to avoid infinite loop
      if (batchCount === remainingForTier && totalGenerated === 0) break;
    }
  }

  // Deduplication against existing database items
  await checkDatabaseDuplicates(contentType, allValidatedItems);

  const validatedCount = allValidatedItems.filter((i) => i.isValid && !i.isDuplicate).length;
  const shortfall = Math.max(0, requestedCount - validatedCount);

  return {
    contentType,
    requestedCount,
    generatedCount: totalGenerated,
    validatedCount,
    rejectedCount: totalRejected,
    shortfall,
    items: allValidatedItems,
    modelUsed: model,
  };
}

/** Checks for existing duplicates in the database */
async function checkDatabaseDuplicates(type: CreativityContentType, items: GeneratedItemPreview[]): Promise<void> {
  try {
    if (type === "vocabulary") {
      const words = items.map((i) => String(i.data.word || "").toLowerCase());
      const existing = await prisma.vocabularyWord.findMany({
        where: { word: { in: words, mode: "insensitive" } },
        select: { word: true },
      });
      const existingSet = new Set(existing.map((e) => e.word.toLowerCase()));
      for (const item of items) {
        if (existingSet.has(String(item.data.word || "").toLowerCase())) {
          item.isDuplicate = true;
          item.errors.push("Duplicate: Word already exists in Vocabulary bank.");
        }
      }
    } else if (type === "aptitude") {
      const questions = items.map((i) => String(i.data.question || "").toLowerCase());
      const existing = await prisma.aptitudeQuestion.findMany({
        where: { question: { in: questions, mode: "insensitive" } },
        select: { question: true },
      });
      const existingSet = new Set(existing.map((e) => e.question.toLowerCase()));
      for (const item of items) {
        if (existingSet.has(String(item.data.question || "").toLowerCase())) {
          item.isDuplicate = true;
          item.errors.push("Duplicate: Question already exists in Aptitude bank.");
        }
      }
    } else if (type === "skill_questions") {
      const questions = items.map((i) => String(i.data.question || "").toLowerCase());
      const existing = await prisma.skillQuestion.findMany({
        where: { question: { in: questions, mode: "insensitive" } },
        select: { question: true },
      });
      const existingSet = new Set(existing.map((e) => e.question.toLowerCase()));
      for (const item of items) {
        if (existingSet.has(String(item.data.question || "").toLowerCase())) {
          item.isDuplicate = true;
          item.errors.push("Duplicate: Question already exists in Skill bank.");
        }
      }
    }
  } catch {
    /* Best effort dedupe */
  }
}

/**
 * Commits approved items to the database within a safe transaction.
 * Never persists content before explicit admin confirmation.
 */
export async function commitApprovedContent(
  contentType: CreativityContentType,
  items: Array<Record<string, unknown>>,
): Promise<{ count: number; skippedDuplicates: number }> {
  if (!items || items.length === 0) return { count: 0, skippedDuplicates: 0 };

  let insertedCount = 0;
  let skippedDuplicates = 0;

  await prisma.$transaction(async (tx) => {
    if (contentType === "vocabulary") {
      for (const item of items) {
        const word = String(item.word || "").trim();
        if (!word) continue;
        const exists = await tx.vocabularyWord.findFirst({ where: { word: { equals: word, mode: "insensitive" } } });
        if (exists) {
          skippedDuplicates += 1;
          continue;
        }
        await tx.vocabularyWord.create({
          data: {
            word,
            meaning: String(item.meaning || "").trim(),
            pronunciation: item.pronunciation ? String(item.pronunciation).trim() : null,
            example: item.example ? String(item.example).trim() : null,
            synonyms: item.synonyms ? String(item.synonyms).trim() : null,
            antonyms: item.antonyms ? String(item.antonyms).trim() : null,
            difficulty: normalizeDiff(item.difficulty),
            category: String(item.category || "General").trim(),
            status: "active",
          },
        });
        insertedCount += 1;
      }
    } else if (contentType === "aptitude") {
      for (const item of items) {
        const question = String(item.question || "").trim();
        if (!question) continue;
        const exists = await tx.aptitudeQuestion.findFirst({ where: { question: { equals: question, mode: "insensitive" } } });
        if (exists) {
          skippedDuplicates += 1;
          continue;
        }
        await tx.aptitudeQuestion.create({
          data: {
            question,
            options: (Array.isArray(item.options) ? item.options : []).map(String),
            correctAnswer: String(item.correctAnswer || "").trim(),
            explanation: item.explanation ? String(item.explanation).trim() : null,
            difficulty: normalizeDiff(item.difficulty),
            topic: String(item.topic || "General").trim(),
            category: String(item.category || "Quantitative").trim(),
            status: "active",
          },
        });
        insertedCount += 1;
      }
    } else if (contentType === "skill_questions") {
      for (const item of items) {
        const question = String(item.question || "").trim();
        const skillName = String(item.skillName || item.topic || "General").trim();
        if (!question) continue;
        const exists = await tx.skillQuestion.findFirst({ where: { question: { equals: question, mode: "insensitive" } } });
        if (exists) {
          skippedDuplicates += 1;
          continue;
        }
        await tx.skillQuestion.create({
          data: {
            skillName,
            question,
            options: (Array.isArray(item.options) ? item.options : []).map(String),
            correctAnswer: String(item.correctAnswer || "").trim(),
            difficulty: normalizeDiff(item.difficulty),
            topic: item.topic ? String(item.topic).trim() : null,
            status: "active",
          },
        });
        insertedCount += 1;
      }
    } else if (contentType === "speed_drills") {
      for (const item of items) {
        const phrase = String(item.phrase || "").trim();
        if (!phrase) continue;
        await tx.speedDrill.create({
          data: {
            phrase,
            title: item.title ? String(item.title).trim() : null,
            category: String(item.category || "General").trim(),
            difficulty: normalizeDiff(item.difficulty),
            focusSounds: Array.isArray(item.focusSounds) ? item.focusSounds.map(String) : [],
            tip: item.tip ? String(item.tip).trim() : null,
            timeLimitSec: Number(item.timeLimitSec) || 30,
            sortOrder: Number(item.sortOrder) || 0,
            status: "active",
          },
        });
        insertedCount += 1;
      }
    } else if (contentType === "speaking_scenarios") {
      for (const item of items) {
        const title = String(item.title || "").trim();
        if (!title) continue;
        const scenarioNo = String(item.scenarioNo || `speaking-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`);
        await tx.speakingScenario.create({
          data: {
            scenarioNo,
            title,
            category: String(item.category || "Workplace").trim(),
            difficulty: normalizeDiff(item.difficulty),
            situation: String(item.situation || "").trim(),
            objective: item.objective ? String(item.objective).trim() : null,
            instructions: Array.isArray(item.instructions) ? item.instructions.map(String) : [],
            conversationGoal: item.conversationGoal ? String(item.conversationGoal).trim() : null,
            estimatedDuration: item.estimatedDuration ? String(item.estimatedDuration).trim() : "2-5 minutes",
            timeLimit: Number(item.timeLimit) || 300,
            sortOrder: Number(item.sortOrder) || 0,
            status: "active",
          },
        });
        insertedCount += 1;
      }
    } else if (contentType === "interview_questions") {
      for (const item of items) {
        const question = String(item.question || "").trim();
        if (!question) continue;
        const questionNorm = question.toLowerCase().replace(/\s+/g, " ").trim();
        await tx.interviewQuestion.create({
          data: {
            question,
            questionNorm,
            category: String(item.category || "Technical").trim(),
            role: item.role ? String(item.role).trim() : "All Roles",
            difficulty: normalizeDiff(item.difficulty),
            kind: String(item.kind || "technical"),
            sampleAnswer: item.sampleAnswer ? String(item.sampleAnswer).trim() : null,
            status: "active",
          },
        });
        insertedCount += 1;
      }
    }
  });

  return { count: insertedCount, skippedDuplicates };
}
