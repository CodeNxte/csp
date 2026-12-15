/**
 * Bulk import write pipeline: replace-wipe, mapping, dedupe pre-filter and
 * batched inserts. Read-only pre-flight (dedupe keys, existence checks,
 * dry-run validation) lives in `dedupe.ts`; this module performs the writes.
 *
 * Why not a transaction: the previous implementation ran an existence check
 * plus a create per row (up to 3 x N sequential round-trips) inside a single
 * `prisma.$transaction`. Against pooled remote Postgres each round-trip can
 * take hundreds of ms, so a 500-row import held the interactive transaction
 * open for minutes and blew past the 20s transaction timeout ("Transaction
 * not found" / P2028), surfacing as HTTP 400 after ~5 minutes.
 *
 * Strategy (O(chunks) round-trips instead of O(rows)):
 *  1. Optional replace: single `deleteMany` per collection (no transaction).
 *  2. In-memory validation + payload building (same rules as `createRow`).
 *  3. In-batch dedupe via a Set of dedupe keys.
 *  4. ONE batched preload of existing keys per collection (chunked IN query).
 *  5. Chunked `createMany({ skipDuplicates: true })` with per-row fallback
 *     only for chunks that hit a unique violation, so a single bad row never
 *     fails the whole import.
 *
 * Partial success is intentional: returns added/skipped/failed counts plus
 * per-row messages (capped at 100) so the UI can report exactly what happened.
 */

import { prisma } from "@/lib/db";

import { collectionDelegate, deleteCollection } from "./delegates";
import { buildImportData } from "./builders";
import { createRow } from "./create-row";
import { ensureAptitudeHierarchy, syncRoleSkills } from "./sync";
import { dedupeKeyFor, fetchExistingKeys, type PendingImport } from "./dedupe";
import {
  RELATIONAL_KEYS,
  type AnyRec,
  type Key,
} from "./shared";

/** Chunk size for bulk `createMany` calls during import. Keeps each query
 *  well under Postgres parameter limits while minimizing round-trips. */
const IMPORT_CHUNK_SIZE = 200;

/**
 * `createMany` payloads must not carry `undefined` values - strip them so a
 * bulk chunk never degrades to per-row fallback for an avoidable reason.
 */
function stripUndefined(data: AnyRec): AnyRec {
  const out: AnyRec = {};
  for (const [k, v] of Object.entries(data)) {
    if (v !== undefined) out[k] = v;
  }
  return out;
}

export async function importRows(
  key: Key,
  rows: AnyRec[],
  opts?: { replace?: boolean },
) {
  let added = 0;
  let skipped = 0;
  let failed = 0;
  const failures: Array<{ index: number; row?: unknown; reason: string }> = [];
  const validationErrors: Array<{ row: number; field: string; message: string }> = [];

  if (!Array.isArray(rows)) {
    throw Object.assign(new Error("JSON must be an array of records"), { status: 400 });
  }
  const total = rows.length;

  // 1. Replace semantics: clear the collection first with a single query.
  //    This matches what the admin panel's "Replace existing data" checkbox
  //    promises (previously a no-op placeholder).
  if (opts?.replace && rows.length > 0) {
    try {
      await deleteCollection(key);
    } catch (e) {
      const err = e as Error & { code?: string; status?: number };
      // P2003 = FK violation (e.g. skills still referenced by skill_questions)
      if (err.code === "P2003") {
        throw Object.assign(
          new Error(`Cannot replace "${key}": existing rows are still referenced by other data. Import without "Replace" instead.`),
          { status: 409 },
        );
      }
      throw err;
    }
  }

  // 2. In-memory validation + payload building (no DB I/O, except one
  //    aggregate for the challenges day counter).
  const pendings: PendingImport[] = [];
  let challengeNextDay = 0;
  let challengeDayLoaded = false;
  const challengeUsedDays = new Set<number>();
  const dayCtx = {
    getNextDay: () => {
      while (challengeUsedDays.has(challengeNextDay)) challengeNextDay += 1;
      const d = challengeNextDay;
      challengeUsedDays.add(d);
      challengeNextDay += 1;
      return d;
    },
    claimDay: (d: number) => {
      challengeUsedDays.add(d);
    },
  };

  for (let i = 0; i < rows.length; i++) {
    let row = rows[i] as AnyRec;
    // interviewSession accepts plain-string rows (its sample template is an
    // array of strings); coerce them to { text } so the object pipeline runs.
    if (key === "interviewSession" && typeof row === "string") {
      row = { text: row } as AnyRec;
    }
    if (!row || typeof row !== "object" || Array.isArray(row)) {
      skipped += 1;
      failures.push({ index: i, row, reason: "Row must be an object" });
      continue;
    }
    try {
      if (key === "challenges" && !challengeDayLoaded) {
        const max = await prisma.dailyChallenge.aggregate({ _max: { day: true } });
        challengeNextDay = (max._max.day || 0) + 1;
        challengeDayLoaded = true;
      }
      // Relational collections build their parent/child chain inside createRow,
      // so there is no flat createMany payload - stash the raw row and let the
      // insert phase call createRow per row.
      const data = RELATIONAL_KEYS.has(key) ? row : buildImportData(key, row, dayCtx);
      pendings.push({ index: i, row, data, dedupeKey: dedupeKeyFor(key, row) });
    } catch (e) {
      failed += 1;
      const err = e as Error;
      const reason = err.message || "Validation failed";
      failures.push({ index: i, reason });
      validationErrors.push({ row: i, field: "*", message: reason });
    }
  }

  // 3. In-batch dedupe (duplicate keys within the uploaded file).
  const seen = new Set<string>();
  const uniquePendings: PendingImport[] = [];
  for (const p of pendings) {
    if (p.dedupeKey !== null) {
      if (seen.has(p.dedupeKey)) {
        skipped += 1;
        continue;
      }
      seen.add(p.dedupeKey);
    }
    uniquePendings.push(p);
  }

  // 4. Batched existence check against the DB (chunked IN queries, not N).
  let toInsert = uniquePendings;
  if (opts?.replace !== true) {
    try {
      const existing = await fetchExistingKeys(key, uniquePendings);
      if (existing.size > 0) {
        const fresh: PendingImport[] = [];
        for (const p of uniquePendings) {
          if (p.dedupeKey !== null && existing.has(p.dedupeKey)) {
            skipped += 1;
          } else {
            fresh.push(p);
          }
        }
        toInsert = fresh;
      }
    } catch (e) {
      // A failed dedupe preload must not fail the import: fall back to
      // relying on skipDuplicates + per-row fallback below.
      if (process.env.NODE_ENV === "development") {
        console.warn(`[IMPORT] dedupe preload failed for "${key}", continuing without it`, e);
      }
    }
  }

  // 5. Inserts.
    // Relational collections (topics/aptitudeTopics)
  //    build a parent→child chain per row, so they cannot use createMany; each
  //    row goes through createRow, which is idempotent for aptitudeTopics
  //    (re-importing a category+topic+level updates its subtopics).
  if (RELATIONAL_KEYS.has(key)) {
    for (const p of toInsert) {
      try {
        await createRow(key, p.row);
        added += 1;
      } catch (rowErr) {
        const r = rowErr as Error & { code?: string };
        if (r.code === "P2002") {
          skipped += 1;
        } else {
          failed += 1;
          const reason = r.message || "Failed to create record";
          failures.push({ index: p.index, reason });
          validationErrors.push({ row: p.index, field: "*", message: reason });
        }
      }
    }
    return {
      total,
      added,
      created: added,
      skipped,
      failed,
      validationErrors: validationErrors.slice(0, 100),
      failures: failures.slice(0, 100),
    };
  }

  // Email templates use upsert on key so that importing default data never
  // creates duplicates and updates modified definitions seamlessly.
  if (key === "emailTemplates") {
    for (const p of toInsert) {
      try {
        const rowData = p.data as {
          key: string;
          name: string;
          subject: string;
          bodyHtml: string;
          bodyText?: string;
          description?: string | null;
          variables?: string[];
          status?: string;
        };
        await prisma.emailTemplate.upsert({
          where: { key: rowData.key },
          update: {
            name: rowData.name,
            subject: rowData.subject,
            bodyHtml: rowData.bodyHtml,
            bodyText: rowData.bodyText ?? "",
            description: rowData.description ?? null,
            variables: rowData.variables ?? [],
            status: rowData.status ?? "active",
          },
          create: {
            key: rowData.key,
            name: rowData.name,
            subject: rowData.subject,
            bodyHtml: rowData.bodyHtml,
            bodyText: rowData.bodyText ?? "",
            description: rowData.description ?? null,
            variables: rowData.variables ?? [],
            status: rowData.status ?? "active",
          },
        });
        added += 1;
      } catch (rowErr) {
        failed += 1;
        const reason = (rowErr as Error).message || "Failed to upsert email template";
        failures.push({ index: p.index, reason });
        validationErrors.push({ row: p.index, field: "*", message: reason });
      }
    }
    return {
      total,
      added,
      created: added,
      skipped,
      failed,
      validationErrors: validationErrors.slice(0, 100),
      failures: failures.slice(0, 100),
    };
  }

  const delegate = collectionDelegate(key);
  for (let start = 0; start < toInsert.length; start += IMPORT_CHUNK_SIZE) {
    const chunk = toInsert.slice(start, start + IMPORT_CHUNK_SIZE);
    const payload = chunk.map((p) => stripUndefined(p.data));
    try {
      const res = (await delegate.createMany({ data: payload, skipDuplicates: true })) as { count?: number };
      const inserted = typeof res?.count === "number" ? res.count : payload.length;
      added += inserted;
      // Rows skipped by a DB unique constraint (race / slug collision).
      if (inserted < payload.length) skipped += payload.length - inserted;
    } catch (_e) {
      // Chunk-level failure (e.g. one bad row): isolate per-row so a single
      // bad record does not sink the other rows in the chunk.
      for (const p of chunk) {
        try {
          await delegate.create({ data: stripUndefined(p.data) });
          added += 1;
        } catch (rowErr) {
          const r = rowErr as Error & { code?: string };
          if (r.code === "P2002") {
            skipped += 1;
          } else {
            failed += 1;
            const reason = r.message || "Failed to create record";
            failures.push({ index: p.index, reason });
            validationErrors.push({ row: p.index, field: "*", message: reason });
          }
        }
      }
    }
  }

  // Post-import relational synchronization
  if (key === "roles") {
    for (const p of toInsert) {
      if (p.data) {
        // The bulk path builds dynamic rows; narrow to the role-sync shape here.
        const roleData = p.data as {
          title?: string;
          category?: string;
          essentialSkills?: string[];
          recommendedSkills?: string[];
          coreTopics?: string[];
          tools?: string[];
          languages?: string[];
          frameworks?: string[];
        };
        await syncRoleSkills({
          title: roleData.title ?? "",
          category: roleData.category,
          mustHave: roleData.essentialSkills,
          goodToHave: roleData.recommendedSkills,
          coreTopics: roleData.coreTopics,
          tools: roleData.tools,
          languages: roleData.languages,
          frameworks: roleData.frameworks,
        }).catch(() => null);
      }
    }
  } else if (key === "aptitude") {
    for (const p of toInsert) {
      if (p.data) {
        const topicData = p.data as {
          category?: string;
          topic?: string;
          level?: string;
          subtopic?: string;
        };
        await ensureAptitudeHierarchy({
          category: topicData.category,
          topic: topicData.topic,
          level: topicData.level,
          subtopic: topicData.subtopic,
        }).catch(() => null);
      }
    }
  }

  return {
    total,
    added,
    created: added,
    skipped,
    failed,
    validationErrors: validationErrors.slice(0, 100),
    failures: failures.slice(0, 100),
  };
}
