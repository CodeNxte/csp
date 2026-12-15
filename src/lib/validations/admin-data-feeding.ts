import { z } from "zod";

/**
 * Enterprise Admin Data Feeding Zod Schemas
 * Strictly validates single entry & bulk feeding payloads (JSON/CSV)
 * with actionable row-level and field-level feedback.
 */

// Helper to coerce comma or semicolon separated string or array to string[]
const stringArrayPreprocessor = (val: unknown) => {
  if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
  if (typeof val === "string") {
    return val
      .split(/[,;\n|]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
};

// Coerce numeric inputs safely
const numberPreprocessor = (defaultVal: number) => (val: unknown) => {
  if (val === undefined || val === null || val === "") return defaultVal;
  const num = Number(val);
  return Number.isNaN(num) ? defaultVal : num;
};

// Coerce options to string array if given as object or CSV-flattened columns
const optionsPreprocessor = (val: unknown) => {
  if (Array.isArray(val)) return val.map((s) => String(s).trim());
  if (val && typeof val === "object") {
    return Object.values(val as Record<string, unknown>).map((s) => String(s).trim());
  }
  if (typeof val === "string") {
    // Semicolon or pipe separated options
    const parts = val.split(/[;|]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) return parts;
  }
  return val;
};

/* 1. Aptitude Question Schema */
export const AptitudeQuestionFeedingSchema = z.object({
  question: z.string().trim().min(5, "Question must be at least 5 characters long"),
  options: z.preprocess(
    optionsPreprocessor,
    z.array(z.string().trim().min(1, "Option text cannot be empty")).min(2, "At least 2 options are required").max(6, "At most 6 options allowed")
  ),
  correctAnswer: z.string().trim().min(1, "Correct answer is required"),
  explanation: z.string().trim().optional().nullable(),
  topic: z.string().trim().default("General"),
  subtopic: z.string().trim().optional().nullable(),
  level: z.string().trim().default("Basic"),
  difficulty: z.enum(["Easy", "Medium", "Hard", "Pro", "Expert"]).default("Easy").or(z.string().default("Easy")),
  category: z.enum(["Quantitative", "Logical", "Verbal"]).default("Quantitative").or(z.string().default("Quantitative")),
  status: z.enum(["active", "inactive"]).default("active").or(z.string().default("active")),
});

export type AptitudeQuestionFeeding = z.infer<typeof AptitudeQuestionFeedingSchema>;

/* 2. Aptitude Topic & Sub-Topics Schema */
export const AptitudeTopicFeedingSchema = z.object({
  category: z.string().trim().min(1, "Category is required (e.g. Quantitative, Logical, Verbal)"),
  topic: z.string().trim().min(2, "Topic name must be at least 2 characters long"),
  level: z.string().trim().default("Basic"),
  subtopics: z.preprocess(stringArrayPreprocessor, z.array(z.string()).min(1, "At least 1 subtopic is required")),
});

export type AptitudeTopicFeeding = z.infer<typeof AptitudeTopicFeedingSchema>;

/* 3. Vocabulary Word Schema */
export const VocabularyWordFeedingSchema = z.object({
  word: z.string().trim().min(1, "Word is required"),
  meaning: z.string().trim().min(2, "Meaning must be at least 2 characters long"),
  example: z.string().trim().optional().nullable(),
  pronunciation: z.string().trim().optional().nullable(),
  tamilMeaning: z.string().trim().optional().nullable(),
  synonyms: z.preprocess(
    (v) => (Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : null),
    z.string().optional().nullable()
  ),
  antonyms: z.preprocess(
    (v) => (Array.isArray(v) ? v.join(", ") : typeof v === "string" ? v : null),
    z.string().optional().nullable()
  ),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).default("Easy").or(z.string().default("Easy")),
  category: z.string().trim().default("General"),
  status: z.enum(["active", "inactive"]).default("active").or(z.string().default("active")),
});

export type VocabularyWordFeeding = z.infer<typeof VocabularyWordFeedingSchema>;

/* 4. Speed Drill Phrase Schema */
export const SpeedDrillPhraseFeedingSchema = z.object({
  phrase: z.string().trim().min(3, "Drill phrase must be at least 3 characters long"),
  title: z.string().trim().optional().nullable(),
  category: z.string().trim().default("General"),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).default("Medium").or(z.string().default("Medium")),
  focusSounds: z.preprocess(stringArrayPreprocessor, z.array(z.string()).default([])),
  tip: z.string().trim().optional().nullable(),
  timeLimitSec: z.preprocess(numberPreprocessor(30), z.number().int().min(10, "Minimum time is 10 seconds").max(300, "Maximum time is 300 seconds")),
  sortOrder: z.preprocess(numberPreprocessor(0), z.number().int().default(0)),
  status: z.enum(["active", "inactive"]).default("active").or(z.string().default("active")),
});

export type SpeedDrillPhraseFeeding = z.infer<typeof SpeedDrillPhraseFeedingSchema>;

/* 5. Skill Question Schema */
export const SkillQuestionFeedingSchema = z.object({
  question: z.string().trim().min(5, "Question must be at least 5 characters long"),
  skillName: z.string().trim().min(1, "Skill name is required"),
  options: z.preprocess(
    optionsPreprocessor,
    z.array(z.string().trim().min(1, "Option text cannot be empty")).min(2, "At least 2 options are required")
  ),
  correctAnswer: z.string().trim().min(1, "Correct answer is required"),
  topic: z.string().trim().optional().nullable(),
  difficulty: z.enum(["Easy", "Medium", "Hard"]).default("Medium").or(z.string().default("Medium")),
  status: z.enum(["active", "inactive"]).default("active").or(z.string().default("active")),
});

/* 6. Role Blueprint Schema (Strictly mustHave, goodToHave, coreTopics) */
export const RoleBlueprintFeedingSchema = z.object({
  title: z.string().trim().min(2, "Role title is required"),
  category: z.string().trim().default("General"),
  description: z.string().trim().optional().nullable(),
  mustHave: z.preprocess(stringArrayPreprocessor, z.array(z.string()).default([])),
  goodToHave: z.preprocess(stringArrayPreprocessor, z.array(z.string()).default([])),
  coreTopics: z.preprocess(stringArrayPreprocessor, z.array(z.string()).default([])),
  bonusAdvanced: z.preprocess(stringArrayPreprocessor, z.array(z.string()).default([])).optional(),
  tools: z.preprocess(stringArrayPreprocessor, z.array(z.string()).default([])).optional(),
  softSkills: z.preprocess(stringArrayPreprocessor, z.array(z.string()).default([])).optional(),
  certifications: z.preprocess(stringArrayPreprocessor, z.array(z.string()).default([])).optional(),
  status: z.enum(["active", "inactive"]).default("active").or(z.string().default("active")),
});

export type RoleBlueprintFeeding = z.infer<typeof RoleBlueprintFeedingSchema>;

/* Registry of Zod feeding schemas by collection key.
 * Payload shapes are admin-supplied records, so the parse result is kept
 * `unknown` and narrowed by the caller (`validateFeedingRows` casts to T). */
export const FEEDING_SCHEMAS: Record<string, z.ZodType<unknown>> = {
  aptitude: AptitudeQuestionFeedingSchema,
  aptitudeTopics: AptitudeTopicFeedingSchema,
  vocabulary: VocabularyWordFeedingSchema,
  speedDrills: SpeedDrillPhraseFeedingSchema,
  skillQuestions: SkillQuestionFeedingSchema,
  roles: RoleBlueprintFeedingSchema,
};

export interface FeedingValidationError {
  row: number;
  field: string;
  message: string;
}

export interface ValidationReport<T = unknown> {
  valid: boolean;
  total: number;
  validCount: number;
  errorCount: number;
  validatedRows: T[];
  errors: FeedingValidationError[];
}

/**
 * Validates a list of raw rows against the designated collection schema.
 * Collects precise per-row and per-field errors without early exit.
 */
export function validateFeedingRows<T = Record<string, unknown>>(
  collectionKey: string,
  rawRows: unknown[]
): ValidationReport<T> {
  const schema = FEEDING_SCHEMAS[collectionKey];
  const validatedRows: T[] = [];
  const errors: FeedingValidationError[] = [];

  if (!Array.isArray(rawRows)) {
    return {
      valid: false,
      total: 0,
      validCount: 0,
      errorCount: 1,
      validatedRows: [],
      errors: [{ row: 0, field: "*", message: "Data payload must be an array of records" }],
    };
  }

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      errors.push({
        row: i + 1,
        field: "*",
        message: "Record must be an object",
      });
      continue;
    }

    if (!schema) {
      // If collection has no specialized schema, keep raw object
      validatedRows.push(row as T);
      continue;
    }

    const result = schema.safeParse(row);
    if (result.success) {
      validatedRows.push(result.data as T);
    } else {
      for (const issue of result.error.issues) {
        errors.push({
          row: i + 1,
          field: issue.path.join(".") || "*",
          message: issue.message,
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    total: rawRows.length,
    validCount: validatedRows.length,
    errorCount: errors.length,
    validatedRows,
    errors: errors.slice(0, 100), // Cap at 100 errors for clean UI & API responses
  };
}
