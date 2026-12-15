/**
 * Import pre-flight: dedupe-key derivation, batched DB existence checks and
 * dry-run row validation. Everything here is read-only against the database -
 * only `import-rows.ts` performs writes.
 */

import { prisma } from "@/lib/db";

import { interviewNorm, sessionNorm } from "./sanitize";
import { optionsToArray, type AnyRec, type Key } from "./shared";

/** Max pairs per batched dedupe-preload query. */
const DEDUPE_LOOKUP_CHUNK = 500;

/** Pending validated row awaiting insert. */
export type PendingImport = { index: number; row: AnyRec; data: AnyRec; dedupeKey: string | null };

/**
 * Dedupe key for a validated row, mirroring the old per-row `rowExists`
 * semantics. Returns null when the collection has no dedupe rule
 * (aptitude / skillQuestions: every row is inserted).
 */
export function dedupeKeyFor(key: Key, row: AnyRec): string | null {
  switch (key) {
    case "vocabulary": {
      const word = String(row.word || "").trim();
      const meaning = String(row.meaning || "").trim();
      return word && meaning ? `vocab\x00${word}\x00${meaning}` : null;
    }
     case "roles":
     case "achievements": {
      const name = String(row.title || row.name || "").trim();
      return name ? `${key}\x00${name}` : null;
    }
    case "challenges": {
      const title = String(row.title || row.question || "").trim();
      return title ? `challenge\x00${title}` : null;
    }
    case "interviewBank": {
      const q = String(row.question || "").trim();
      const category = String(row.category || "").trim();
      return q ? `ibank\x00${interviewNorm(q)}\x00${category}` : null;
    }
    case "interviewSession": {
      const q = String(row.text || row.question || "").trim();
      return q ? `isession\x00${sessionNorm(q)}` : null;
    }
    case "speedDrills": {
      const phrase = String(row.phrase || "").trim();
      return phrase ? `drill\x00${phrase}` : null;
    }
    case "speakingScenarios": {
      const title = String(row.title || "").trim();
      return title ? `smock\x00${title}` : null;
    }
    case "topics": {
      const name = String(row.name || "").trim().toLowerCase();
      return name ? `topic\x00${name}` : null;
    }
    case "aptitudeTopics": {
      const k = `${row.category || "quantitative_aptitude"}::${row.topic || ""}::${row.level || ""}`.toLowerCase();
      return k ? `apttopic\x00${k}` : null;
    }
    case "emailTemplates": {
      const k = String(row.key || "").trim();
      return k ? `emailTemplate\x00${k}` : null;
    }
    default:
      return null;
  }
}

/**
 * Batched existence check: returns the subset of pending dedupe keys already
 * present in the DB, using chunked `IN` queries (one round-trip per 500
 * candidates instead of one query per row); callers compute per-row keys via
 * `dedupeKeyFor`.
 */
export async function fetchExistingKeys(key: Key, pendings: PendingImport[]): Promise<Set<string>> {
  const found = new Set<string>();
  const keyed = pendings.filter((p) => p.dedupeKey !== null);
  if (keyed.length === 0) return found;
  for (let s = 0; s < keyed.length; s += DEDUPE_LOOKUP_CHUNK) {
    const slice = keyed.slice(s, s + DEDUPE_LOOKUP_CHUNK);
    switch (key) {
      case "vocabulary": {
        const ors = slice.map((p) => ({
          word: String(p.row.word || "").trim(),
          meaning: String(p.row.meaning || "").trim(),
        }));
        const rows = await prisma.vocabularyWord.findMany({
          where: { OR: ors },
          select: { word: true, meaning: true },
        });
        for (const r of rows) found.add(`vocab\x00${r.word}\x00${r.meaning}`);
        break;
      }
      case "roles": {
        const titles = Array.from(new Set(slice.map((p) => String(p.row.title || "").trim())));
        const rows = await prisma.roleCatalog.findMany({
          where: { title: { in: titles } },
          select: { title: true },
        });
        for (const r of rows) found.add(`roles\x00${r.title}`);
        break;
      }
      case "achievements": {
        const names = Array.from(new Set(slice.map((p) => String(p.row.name || "").trim())));
        const rows = await prisma.achievement.findMany({
          where: { name: { in: names } },
          select: { name: true },
        });
        for (const r of rows) found.add(`achievements\x00${r.name}`);
        break;
      }
      case "challenges": {
        const titles = Array.from(new Set(slice.map((p) => String(p.row.title || p.row.question || "").trim())));
        const rows = await prisma.dailyChallenge.findMany({
          where: { title: { in: titles } },
          select: { title: true },
        });
        for (const r of rows) found.add(`challenge\x00${r.title}`);
        break;
      }
      case "interviewBank": {
        // Mirrors old rowExists semantics: { question, category } exact match.
        // The in-batch key uses the normalized question + raw category.
        const byQC = new Map<string, PendingImport[]>();
        for (const p of slice) {
          const k = `${interviewNorm(String(p.row.question || "").trim())}\x00${String(p.row.category || "").trim()}`;
          const arr = byQC.get(k);
          if (arr) arr.push(p);
          else byQC.set(k, [p]);
        }
        const ors = Array.from(byQC.keys()).map((k) => {
          const sep = k.indexOf("\x00");
          return { questionNorm: k.slice(0, sep), category: k.slice(sep + 1) || undefined };
        });
        const rows = await prisma.interviewQuestion.findMany({
          where: { OR: ors },
          select: { questionNorm: true, category: true },
        });
        for (const r of rows) {
          const k = `${r.questionNorm}\x00${r.category}`;
          if (byQC.has(k)) {
            for (const p of byQC.get(k)!) found.add(p.dedupeKey!);
          }
        }
        break;
      }
      case "interviewSession": {
        // Session questions are keyed only by their normalized text; scope the
        // existence check to kind="Session" so bank rows never collide here.
        const norms = Array.from(new Set(slice.map((p) => sessionNorm(String(p.row.text || p.row.question || "").trim()))));
        const rows = await prisma.interviewQuestion.findMany({
          where: { kind: "Session", questionNorm: { in: norms } },
          select: { questionNorm: true },
        });
        for (const r of rows) found.add(`isession\x00${r.questionNorm}`);
        break;
      }
      case "speedDrills": {
        const phrases = Array.from(new Set(slice.map((p) => String(p.row.phrase || "").trim())));
        const rows = await prisma.speedDrill.findMany({
          where: { phrase: { in: phrases } },
          select: { phrase: true },
        });
        for (const r of rows) found.add(`drill\x00${r.phrase}`);
        break;
      }
      case "speakingScenarios": {
        const titles = Array.from(new Set(slice.map((p) => String(p.row.title || "").trim())));
        const rows = await prisma.speakingScenario.findMany({
          where: { title: { in: titles } },
          select: { title: true },
        });
        for (const r of rows) found.add(`smock\x00${r.title}`);
        break;
      }
      case "emailTemplates": {
        const keys = Array.from(new Set(slice.map((p) => String(p.row.key || "").trim()).filter(Boolean)));
        const rows = await prisma.emailTemplate.findMany({
          where: { key: { in: keys } },
          select: { key: true },
        });
        for (const r of rows) found.add(`emailTemplate\x00${r.key}`);
        break;
      }
      default:
        break;
    }
  }
  return found;
}

/**
 * Dry-run validation for a bulk import: no writes. Reports per-row problems
 * (missing required fields, wrong types, too few options) so the admin panel
 * can preview a file before importing it.
 */
export function validateRows(key: Key, rows: unknown) {
  if (!Array.isArray(rows)) throw Object.assign(new Error("JSON must be an array of records"), { status: 400 });
  if (rows.length > 20000) throw Object.assign(new Error("JSON array too large (max 20000 rows)"), { status: 400 });
  const errors: Array<{ row: number; field: string; message: string }> = [];
  const check = (_row: unknown, index: number, field: string, ok: boolean, message: string) => {
    if (!ok) errors.push({ row: index, field, message });
  };
  rows.forEach((entry, index) => {
    // interviewSession accepts plain-string rows; coerce them to { text }.
    const normalized = key === "interviewSession" && typeof entry === "string" ? { text: entry } : entry;
    const row = (normalized && typeof normalized === "object" ? normalized : {}) as AnyRec;
    if (!normalized || typeof normalized !== "object") {
      errors.push({ row: index, field: "*", message: "Row must be an object" });
      return;
    }
    switch (key) {
      case "vocabulary":
        check(row, index, "word", String(row.word || "").trim() !== "", "word is required");
        check(row, index, "meaning", String(row.meaning || "").trim() !== "", "meaning is required");
        break;
      case "aptitude":
      case "skillQuestions":
        check(row, index, "question", String(row.question || "").trim() !== "", "question is required");
        check(row, index, "options", optionsToArray(row.options).length >= 2, "at least two options are required");
        check(row, index, "correctAnswer", row.correctAnswer !== undefined && row.correctAnswer !== null, "correctAnswer is required");
         break;
      case "roles":
        check(row, index, "title", String(row.title || "").trim() !== "", "title is required");
        break;
      case "challenges":
        check(row, index, "title", String(row.title || row.question || "").trim() !== "", "title is required");
        break;
      case "interviewBank":
        check(row, index, "question", String(row.question || "").trim() !== "", "question is required");
        break;
      case "interviewSession":
        check(row, index, "text", String(row.text || row.question || "").trim() !== "", "question is required");
        break;
      case "achievements":
        check(row, index, "name", String(row.name || "").trim() !== "", "name is required");
        break;
      case "speedDrills":
        check(row, index, "phrase", String(row.phrase || "").trim() !== "", "phrase is required");
        break;
      case "speakingScenarios":
        check(row, index, "title", String(row.title || "").trim() !== "", "title is required");
        check(row, index, "situation", String(row.situation || "").trim() !== "", "situation is required");
        break;
      case "topics":
        check(row, index, "name", String(row.name || "").trim() !== "", "name is required");
        break;
       case "aptitudeTopics":
        check(row, index, "topic", String(row.topic || row.name || "").trim() !== "", "topic is required");
        check(row, index, "level", String(row.level || "").trim() !== "", "level is required");
        check(row, index, "subtopics", Array.isArray(row.subtopics), "subtopics must be an array");
        break;
      case "emailTemplates":
        check(row, index, "key", String(row.key || "").trim() !== "", "key is required");
        check(row, index, "name", String(row.name || "").trim() !== "", "name is required");
        check(row, index, "subject", String(row.subject || "").trim() !== "", "subject is required");
        check(row, index, "bodyHtml", String(row.bodyHtml || "").trim() !== "", "bodyHtml is required");
        break;
      default:
        break;
    }
  });
  return { valid: errors.length === 0, checked: rows.length, errors: errors.slice(0, 100), errorCount: errors.length };
}
