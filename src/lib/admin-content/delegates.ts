/**
 * Leaf-table delegate resolution for the admin content collections.
 *
 * Each `rawLeafDelegate` case returns Prisma's fully-typed per-model delegate;
 * the thin wrappers below (`collectionDelegate`, `contentRowDelegate`) bridge
 * them to the small structural surfaces their callers actually need. The
 * bridge exists because Prisma generates one payload-union copy per model, so
 * 12 heterogeneous models cannot share one statically-comparable
 * create/update surface - validation of every field happens in `createRow` /
 * the builders, so the cast erases per-model payload typing, not validation.
 */

import { prisma } from "@/lib/db";

import type { AnyRec, Key } from "./shared";

/** Fully-commented write surface used by the bulk-import pipeline. */
interface CollectionWriteDelegate {
  create(args: { data: AnyRec }): Promise<unknown>;
  createMany(args: { data: AnyRec[]; skipDuplicates?: boolean }): Promise<unknown>;
  deleteMany(args?: { where?: AnyRec }): Promise<unknown>;
}

function rawLeafDelegate(key: string) {
  switch (key) {
    case "vocabulary": return prisma.vocabularyWord;
    case "aptitude": return prisma.aptitudeQuestion;
    case "skillQuestions": return prisma.skillQuestion;
    case "roles": return prisma.roleCatalog;
    case "challenges": return prisma.dailyChallenge;
    case "interviewBank":
    case "interviewSession": return prisma.interviewQuestion;
    case "achievements": return prisma.achievement;
    case "speedDrills": return prisma.speedDrill;
    case "speakingScenarios": return prisma.speakingScenario;
    // Relational collections: the delegate points at the leaf table so a
    // `replace` wipe clears the child rows (parents cascade-delete). Bulk
    // import never uses createMany on these - it goes through createRow.
    case "topics": return prisma.aptitudeTopic;
    case "aptitudeTopics": return prisma.aptitudeTopicLevel;
    case "emailTemplates": return prisma.emailTemplate;
    default: return null;
  }
}

/** Raw create delegate for a collection (create/createMany/deleteMany). */
export function collectionDelegate(key: Key): CollectionWriteDelegate {
  const leaf = rawLeafDelegate(key);
  if (!leaf) throw new Error(`Unknown content collection: ${key}`);
  return leaf as unknown as CollectionWriteDelegate;
}

/** Row-level surface used by the generic PATCH/DELETE content routes. */
export interface ContentRowDelegate {
  delete(args: { where: { id: number } }): Promise<unknown>;
  update(args: { where: { id: number }; data: AnyRec }): Promise<unknown>;
}

/** Per-collection leaf delegate for generic row updates/deletes. */
export function contentRowDelegate(key: string): ContentRowDelegate | null {
  const leaf = rawLeafDelegate(key);
  if (!leaf) return null;
  return leaf as unknown as ContentRowDelegate;
}

/** Single-query collection wipe for `replace=true` imports. */
export async function deleteCollection(key: Key): Promise<void> {
  // interviewSession shares interview_questions with the categorized bank, so a
  // replace must only clear its own kind="Session" rows - never the whole table.
  if (key === "interviewSession") {
    await prisma.interviewQuestion.deleteMany({ where: { kind: "Session" } });
    return;
  }
  await collectionDelegate(key).deleteMany({});
}
