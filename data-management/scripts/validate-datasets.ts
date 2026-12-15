import fs from "fs";
import path from "path";
import {
  DatasetConfig,
  RegistryFile,
  loadRegistry,
  computeContentHash,
  normalizeSourceRecords,
  deriveRecordDedupeKey,
  expandSourceFiles,
  basenameGlobToRegExp,
} from "./shared";

export interface ValidationItemResult {
  datasetId: string;
  sourceFile: string;
  valid: boolean;
  recordCount: number;
  duplicateCount: number;
  sha256: string;
  errors: string[];
  warnings: string[];
}

export interface ValidationSummary {
  timestamp: string;
  totalDatasets: number;
  totalFiles: number;
  validFiles: number;
  invalidFiles: number;
  unregisteredFiles: string[];
  results: ValidationItemResult[];
}

/** Check a record for non-empty required fields based on importerKey. */
export function checkRecordFields(importerKey: string, record: Record<string, unknown>, index: number): string[] {
  const errs: string[] = [];
  const checkReq = (field: string, val: unknown) => {
    if (val === undefined || val === null || (typeof val === "string" && val.trim() === "")) {
      errs.push(`Row ${index}: Missing required field '${field}'`);
    }
  };

  switch (importerKey) {
    case "vocabulary":
      checkReq("word", record.word);
      checkReq("meaning", record.meaning);
      break;
    case "skillQuestions":
      checkReq("question", record.question);
      if (!record.skillName && !record.skillId) {
        errs.push(`Row ${index}: Missing required field 'skillName' or 'skillId'`);
      }
      if (!Array.isArray(record.options) || record.options.length < 2) {
        errs.push(`Row ${index}: 'options' must be an array with at least 2 choices`);
      }
      checkReq("correctAnswer", record.correctAnswer);
      break;
    case "aptitude":
      checkReq("question", record.question);
      if (!record.options) {
        errs.push(`Row ${index}: Missing 'options' object or array`);
      }
      break;
    case "roles": {
      checkReq("title", record.title);
      if (record.skillRequirements && typeof record.skillRequirements === "object") {
        const sr = record.skillRequirements as Record<string, unknown>;
        if (sr.mustHave && !Array.isArray(sr.mustHave)) {
          errs.push(`Row ${index}: 'skillRequirements.mustHave' must be an array`);
        }
        if (sr.goodToHave && !Array.isArray(sr.goodToHave)) {
          errs.push(`Row ${index}: 'skillRequirements.goodToHave' must be an array`);
        }
        if (sr.bonusAdvanced && !Array.isArray(sr.bonusAdvanced)) {
          errs.push(`Row ${index}: 'skillRequirements.bonusAdvanced' must be an array`);
        }
      }
      break;
    }
    case "challenges":
      if (!record.title && !record.question) {
        errs.push(`Row ${index}: Missing challenge title`);
      }
      break;
    case "interviewBank":
    case "interviewSession":
      if (!record.question && !record.text) {
        errs.push(`Row ${index}: Missing question text`);
      }
      break;
    case "speedDrills":
      checkReq("phrase", record.phrase);
      break;
    case "speakingScenarios":
      checkReq("title", record.title);
      checkReq("situation", record.situation);
      break;
    case "achievements":
      checkReq("name", record.name);
      break;
    case "emailTemplates":
      checkReq("key", record.key);
      checkReq("name", record.name);
      checkReq("subject", record.subject);
      checkReq("bodyHtml", record.bodyHtml);
      break;
    default:
      break;
  }

  return errs;
}

/** Validate a single dataset source file. */
export function validateSourceFile(
  dataset: DatasetConfig,
  sourceRelativePath: string,
  repoRoot: string
): ValidationItemResult {
  const fullPath = path.resolve(repoRoot, sourceRelativePath);
  const result: ValidationItemResult = {
    datasetId: dataset.id,
    sourceFile: sourceRelativePath,
    valid: true,
    recordCount: 0,
    duplicateCount: 0,
    sha256: "",
    errors: [],
    warnings: [],
  };

  if (!fs.existsSync(fullPath)) {
    result.valid = false;
    result.errors.push(`Source file does not exist: ${sourceRelativePath}`);
    return result;
  }

  let content = "";
  try {
    content = fs.readFileSync(fullPath, "utf8");
    result.sha256 = computeContentHash(content);
  } catch (err) {
    result.valid = false;
    result.errors.push(`Failed to read file: ${(err as Error).message}`);
    return result;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch (err) {
    result.valid = false;
    result.errors.push(`Invalid JSON syntax: ${(err as Error).message}`);
    return result;
  }

  const records = normalizeSourceRecords(dataset.importerKey, parsed);
  result.recordCount = records.length;

  if (dataset.expectedMinRecords && records.length < dataset.expectedMinRecords) {
    result.warnings.push(
      `Dataset has ${records.length} records, below expected minimum of ${dataset.expectedMinRecords}`
    );
  }

  // Deduplication & field-level check
  const seenKeys = new Set<string>();
  records.forEach((row, idx) => {
    const fieldErrors = checkRecordFields(dataset.importerKey, row, idx);
    if (fieldErrors.length > 0) {
      result.valid = false;
      result.errors.push(...fieldErrors.slice(0, 5));
    }

    if (dataset.uniqueKeys && dataset.uniqueKeys.length > 0) {
      const dedupeKey = deriveRecordDedupeKey(row, dataset.uniqueKeys);
      if (dedupeKey && dedupeKey !== "::") {
        if (seenKeys.has(dedupeKey)) {
          result.duplicateCount++;
          result.warnings.push(`Duplicate source record key '${dedupeKey}' at row ${idx}`);
        } else {
          seenKeys.add(dedupeKey);
        }
      }
    }
  });

  return result;
}

/** Find any JSON files in data-management/datasets that are not registered. */
export function findUnregisteredDatasets(registry: RegistryFile, repoRoot: string): string[] {
  const registeredFiles = new Set<string>();
  const registeredGlobs: Array<{ dir: string; pattern: RegExp }> = [];

  for (const ds of registry.datasets) {
    for (const source of ds.sources) {
      const full = path.resolve(repoRoot, source);
      if (/[*?]/.test(path.basename(source))) {
        registeredGlobs.push({
          dir: path.normalize(path.dirname(full)).toLowerCase(),
          pattern: basenameGlobToRegExp(path.basename(full)),
        });
      } else {
        registeredFiles.add(path.normalize(path.relative(repoRoot, full)).toLowerCase());
      }
    }
  }

  const baseDir = path.resolve(repoRoot, "data-management/datasets");
  const unregistered: string[] = [];

  function scan(dir: string) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const ent of entries) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) {
        scan(full);
      } else if (ent.isFile() && ent.name.endsWith(".json")) {
        const rel = path.relative(repoRoot, full);
        const relNorm = path.normalize(rel).toLowerCase();
        const globCovered = registeredGlobs.some(
          (g) => path.normalize(dir).toLowerCase() === g.dir && g.pattern.test(ent.name),
        );
        if (!registeredFiles.has(relNorm) && !globCovered) {
          unregistered.push(rel.replace(/\\/g, "/"));
        }
      }
    }
  }

  scan(baseDir);
  return unregistered;
}

/** Execute full validation over all registered datasets. */
export function runValidation(repoRoot = process.cwd()): ValidationSummary {
  const registry = loadRegistry(repoRoot);
  const unregistered = findUnregisteredDatasets(registry, repoRoot);
  const results: ValidationItemResult[] = [];

  for (const ds of registry.datasets) {
    // Source entries may be single files or directory globs (e.g. the ~540
    // per-skill skill-test files); validate every concrete expanded file.
    const expanded = expandSourceFiles(repoRoot, ds.sources);
    if (expanded.absolute.length === 0) {
      // Nothing reachable: report the raw source expression as a failure.
      for (const src of expanded.missing.length > 0 ? expanded.missing : ds.sources) {
        results.push({
          datasetId: ds.id,
          sourceFile: src,
          valid: false,
          recordCount: 0,
          duplicateCount: 0,
          sha256: "",
          errors: [`Source path does not exist or expands to zero files: ${src}`],
          warnings: [],
        });
      }
      continue;
    }
    for (const fullPath of expanded.absolute) {
      const rel = path.relative(repoRoot, fullPath).replace(/\\/g, "/");
      const res = validateSourceFile(ds, rel, repoRoot);
      results.push(res);
    }
  }

  const validFiles = results.filter((r) => r.valid).length;
  const invalidFiles = results.filter((r) => !r.valid).length;

  return {
    timestamp: new Date().toISOString(),
    totalDatasets: registry.datasets.length,
    totalFiles: results.length,
    validFiles,
    invalidFiles,
    unregisteredFiles: unregistered,
    results,
  };
}

// CLI runner
if (process.argv[1] && process.argv[1].endsWith("validate-datasets.ts")) {
  console.log("===============================================================================");
  console.log(" CareerSphereAI Central Dataset Validation Pipeline");
  console.log("===============================================================================\n");

  const summary = runValidation();

  console.log(`Datasets Registered: ${summary.totalDatasets}`);
  console.log(`Source Files Checked: ${summary.totalFiles}`);
  console.log(`Valid: ${summary.validFiles} | Invalid: ${summary.invalidFiles}`);

  if (summary.unregisteredFiles.length > 0) {
    console.log("\n[WARNING] Unregistered JSON datasets detected in data-management/datasets/:");
    summary.unregisteredFiles.forEach((f) => console.log(`  - ${f}`));
  }

  console.log("\nValidation Details:");
  for (const r of summary.results) {
    const status = r.valid ? "[PASS]" : "[FAIL]";
    console.log(` ${status} ${r.datasetId} (${r.sourceFile})`);
    console.log(`        Records: ${r.recordCount} | Duplicates: ${r.duplicateCount} | SHA256: ${r.sha256.slice(0, 16)}...`);
    if (r.errors.length > 0) {
      r.errors.forEach((e) => console.log(`        ERROR: ${e}`));
    }
    if (r.warnings.length > 0) {
      r.warnings.slice(0, 3).forEach((w) => console.log(`        WARN:  ${w}`));
    }
  }

  console.log("\n===============================================================================");
  if (summary.invalidFiles > 0) {
    console.error("FAILED: One or more datasets failed validation.");
    process.exit(1);
  } else {
    console.log("SUCCESS: All registered datasets passed validation.");
    process.exit(0);
  }
}
