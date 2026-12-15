import fs from "fs";
import path from "path";
import crypto from "crypto";

export interface DatasetConfig {
  id: string;
  name: string;
  category: string;
  description: string;
  sources: string[];
  targetModel: string;
  uniqueKeys: string[];
  dedupeStrategy: "unique_field" | "composite" | "normalized" | "relational";
  importMode: "upsert" | "insert_skip" | "replace";
  importerKey: string;
  enabled: boolean;
  requiredForProduction: boolean;
  expectedMinRecords?: number;
  allowDeletion?: boolean;
  version?: string;
}

export interface RegistryFile {
  version: string;
  updatedAt: string;
  datasets: DatasetConfig[];
}

/** Compute deterministic SHA-256 hash of a file or string content. */
export function computeContentHash(content: string): string {
  return crypto.createHash("sha256").update(content, "utf8").digest("hex");
}

/** Load the central datasets registry. */
export function loadRegistry(repoRoot = process.cwd()): RegistryFile {
  const file = path.resolve(repoRoot, "data-management/registry/datasets.json");
  if (!fs.existsSync(file)) {
    throw new Error(`Registry file not found at: ${file}`);
  }
  const raw = fs.readFileSync(file, "utf8");
  return JSON.parse(raw) as RegistryFile;
}

/** Convert a single-basename glob (e.g. `*.json`) to an anchored RegExp. */
export function basenameGlobToRegExp(basename: string): RegExp {
  return new RegExp(
    `^${basename
      .replace(/[.+^$]/g, (m) => `\\${m}`)
      .replace(/\*/g, ".*")
      .replace(/\?/g, ".")}$`,
  );
}

/**
 * Visual check helper: resolves a dataset's source paths to absolute files.
 *
 * A source entry may be (a) a concrete file path or (b) a simple directory
 * glob such as `.../source/*.json`, which expands to every matching file in
 * that single directory. Globs let large sharded datasets (e.g. the ~540
 * per-skill skill-test files) stay as separate files instead of one
 * unwieldy aggregate that must be regenerated on every edit.
 */
export function expandSourceFiles(repoRoot: string, sources: string[]): { absolute: string[]; missing: string[] } {
  const absoluteFiles: Set<string> = new Set();
  const missing: string[] = [];

  for (const source of sources) {
    const fullPath = path.resolve(repoRoot, source);

    // Simple filename glob: `*.json` (only the basename may contain wildcards)
    if (/[*?]/.test(path.basename(fullPath))) {
      const dir = path.dirname(fullPath);
      if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
        missing.push(source);
        continue;
      }
      const pattern = basenameGlobToRegExp(path.basename(fullPath));
      const matched = fs
        .readdirSync(dir)
        .filter((name) => pattern.test(name))
        .sort()
        .map((name) => path.join(dir, name));
      if (matched.length === 0) {
        missing.push(source);
        continue;
      }
      for (const file of matched) absoluteFiles.add(file);
      continue;
    }

    if (fs.existsSync(fullPath)) absoluteFiles.add(fullPath);
    else missing.push(source);
  }

  return { absolute: [...absoluteFiles].sort(), missing: [...new Set(missing)] };
}

/**
 * Normalizes source JSON into an array of flat record objects.
 * Handles grouped structures (e.g. interviewBank questions array, string arrays).
 */
export function normalizeSourceRecords(
  importerKey: string,
  rawData: unknown
): Record<string, unknown>[] {
  if (!rawData) return [];

  const rawArray = Array.isArray(rawData) ? rawData : [rawData];
  const normalized: Record<string, unknown>[] = [];

  for (const item of rawArray) {
    if (typeof item === "string") {
      normalized.push({ text: item, question: item });
      continue;
    }

    if (typeof item !== "object" || item === null) {
      continue;
    }

    const rec = item as Record<string, unknown>;

    // Explode grouped questions in interviewBank if present
    if (importerKey === "interviewBank" && Array.isArray(rec.questions)) {
      for (const q of rec.questions) {
        normalized.push({
          question: String(q),
          category: rec.category || "General",
          role: rec.role || "All Roles",
          difficulty: rec.difficulty || "Medium",
          kind: rec.kind || "Technical",
          status: rec.status || "active",
        });
      }
      continue;
    }

    normalized.push(rec);
  }

  return normalized;
}

/** Extract a deduplication key string for a record based on uniqueKeys. */
export function deriveRecordDedupeKey(
  record: Record<string, unknown>,
  uniqueKeys: string[]
): string {
  const parts = uniqueKeys.map((k) => {
    let val = record[k];
    if (val === undefined || val === null) {
      if (k === "questionNorm") {
        val = String(record.question || record.text || "").toLowerCase().replace(/\s+/g, " ").trim();
      } else {
        val = "";
      }
    }
    return String(val).toLowerCase().replace(/\s+/g, " ").trim();
  });
  return parts.join("::");
}
