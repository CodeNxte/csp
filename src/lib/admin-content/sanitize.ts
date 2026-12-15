/**
 * Pure sanitization helpers shared by `createRow` and the import builders:
 * allow-list field copying, the vocabulary allow-list and the interview
 * normalization rules. No database access here on purpose.
 */

import type { AnyRec, Key } from "./shared";

/** Vocabulary fields an admin payload may set (mass-assignment guard). */
export const VOCAB_ALLOWED_FIELDS = ["word", "meaning", "example", "tamilMeaning", "synonyms", "antonyms", "difficulty", "category", "pronunciation", "status"];

/** Copy only the allow-listed fields from a dynamic payload. */
export function sanitizeFields(_key: Key, body: AnyRec, allowedFields: string[]) {
  const sanitized: AnyRec = {};
  for (const field of allowedFields) {
    if (field in body) sanitized[field] = body[field];
  }
  return sanitized;
}

/** Normalized question norm, mirroring createRow's interviewBank logic. */
export function interviewNorm(question: string): string {
  return question.toLowerCase().replace(/\s+/g, " ").trim();
}

/**
 * question_norm is UNIQUE across the whole interview_questions table, and
 * session questions share that table with the categorized bank. Namespacing
 * the session norm keeps a session row and a bank row with identical text
 * from colliding on the unique constraint.
 */
export function sessionNorm(question: string): string {
  return `session:${interviewNorm(question)}`;
}
