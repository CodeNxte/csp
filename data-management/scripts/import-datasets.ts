import fs from "fs";
import path from "path";
import crypto from "crypto";
import { importRows, isKey } from "../../src/lib/admin-content";
import {
  DatasetConfig,
  loadRegistry,
  computeContentHash,
  normalizeSourceRecords,
  expandSourceFiles,
} from "./shared";

export interface ImportOptions {
  datasetId?: string;
  all?: boolean;
  replace?: boolean;
  environment?: string;
  dryRun?: boolean;
}

export interface DatasetImportResult {
  datasetId: string;
  name: string;
  attemptId: string;
  status: "IMPORTED_UNVERIFIED" | "FAILED" | "SKIPPED";
  totalSourceRecords: number;
  inserted: number;
  skipped: number;
  failed: number;
  sha256: string;
  durationMs: number;
  errorSummary?: string;
}

export interface BatchImportReport {
  timestamp: string;
  environment: string;
  dryRun: boolean;
  totalAttempted: number;
  successful: number;
  failed: number;
  results: DatasetImportResult[];
}

/** Import a single dataset using the central registry configuration and admin-content engine. */
export async function importSingleDataset(
  dataset: DatasetConfig,
  opts: ImportOptions,
  repoRoot = process.cwd()
): Promise<DatasetImportResult> {
  const startTime = Date.now();
  const attemptId = `imp_${dataset.id}_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;

  // 1. Read & concatenate all source files for this dataset
  // (source entries may be concrete files or directory globs)
  const expanded = expandSourceFiles(repoRoot, dataset.sources);
  if (expanded.missing.length > 0) {
    const err = `Missing source file(s): ${expanded.missing.join(", ")}`;
    return {
      datasetId: dataset.id,
      name: dataset.name,
      attemptId,
      status: "FAILED",
      totalSourceRecords: 0,
      inserted: 0,
      skipped: 0,
      failed: 0,
      sha256: "",
      durationMs: Date.now() - startTime,
      errorSummary: err,
    };
  }

  let totalContent = "";
  const allRecords: Record<string, unknown>[] = [];

  for (const fullPath of expanded.absolute) {
    const fileContent = fs.readFileSync(fullPath, "utf8");
    totalContent += fileContent;
    const parsed = JSON.parse(fileContent);
    const normalized = normalizeSourceRecords(dataset.importerKey, parsed);
    allRecords.push(...normalized);
  }

  const sha256 = computeContentHash(totalContent);

  if (opts.dryRun) {
    return {
      datasetId: dataset.id,
      name: dataset.name,
      attemptId,
      status: "IMPORTED_UNVERIFIED",
      totalSourceRecords: allRecords.length,
      inserted: allRecords.length,
      skipped: 0,
      failed: 0,
      sha256,
      durationMs: Date.now() - startTime,
    };
  }

  // 2. (DatasetImportHistory retired — import history lives in reports/)

  // 3. Execute bulk import through domain engine
  try {
    if (!isKey(dataset.importerKey)) {
      throw new Error(`Unsupported importer key: ${dataset.importerKey}`);
    }

    const importRes = await importRows(dataset.importerKey, allRecords, {
      replace: opts.replace && dataset.allowDeletion,
    });

    const durationMs = Date.now() - startTime;
    const inserted = importRes.added;
    const skipped = importRes.skipped;
    const failed = importRes.failed;

    // 4. (DatasetImportHistory retired — import history lives in reports/)

    return {
      datasetId: dataset.id,
      name: dataset.name,
      attemptId,
      status: "IMPORTED_UNVERIFIED",
      totalSourceRecords: allRecords.length,
      inserted,
      skipped,
      failed,
      sha256,
      durationMs,
    };
  } catch (err) {
    const errorMsg = (err as Error).message || "Unknown import error";

    return {
      datasetId: dataset.id,
      name: dataset.name,
      attemptId,
      status: "FAILED",
      totalSourceRecords: allRecords.length,
      inserted: 0,
      skipped: 0,
      failed: allRecords.length,
      sha256,
      durationMs: Date.now() - startTime,
      errorSummary: errorMsg,
    };
  }
}

/** Run import for datasets matching criteria. */
export async function runDatasetImport(
  opts: ImportOptions,
  repoRoot = process.cwd()
): Promise<BatchImportReport> {
  const registry = loadRegistry(repoRoot);
  let targets = registry.datasets.filter((d) => d.enabled);

  if (opts.datasetId) {
    targets = registry.datasets.filter((d) => d.id === opts.datasetId);
    if (targets.length === 0) {
      throw new Error(`Dataset with ID '${opts.datasetId}' not found in registry.`);
    }
  }

  const results: DatasetImportResult[] = [];

  for (const ds of targets) {
    const res = await importSingleDataset(ds, opts, repoRoot);
    results.push(res);
  }

  const report: BatchImportReport = {
    timestamp: new Date().toISOString(),
    environment: opts.environment || process.env.NODE_ENV || "development",
    dryRun: Boolean(opts.dryRun),
    totalAttempted: results.length,
    successful: results.filter((r) => r.status === "IMPORTED_UNVERIFIED").length,
    failed: results.filter((r) => r.status === "FAILED").length,
    results,
  };

  // Write timestamped report to data-management/reports/
  const reportsDir = path.resolve(repoRoot, "data-management/reports");
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }
  const reportFilename = `import-${opts.datasetId || "all"}-${Date.now()}.json`;
  fs.writeFileSync(path.join(reportsDir, reportFilename), JSON.stringify(report, null, 2), "utf8");

  return report;
}

// CLI runner
if (process.argv[1] && process.argv[1].endsWith("import-datasets.ts")) {
  const args = process.argv.slice(2);
  const datasetIdx = args.indexOf("--dataset");
  const datasetId = datasetIdx !== -1 ? args[datasetIdx + 1] : undefined;
  const isAll = args.includes("--all");
  const isReplace = args.includes("--replace");
  const isDryRun = args.includes("--dry-run");
  const envIdx = args.indexOf("--environment");
  const environment = envIdx !== -1 ? args[envIdx + 1] : undefined;

  if (!datasetId && !isAll) {
    console.log("Usage: npx tsx data-management/scripts/import-datasets.ts [--all | --dataset <id>] [--replace] [--dry-run] [--environment <env>]");
    process.exit(1);
  }

  console.log("===============================================================================");
  console.log(" CareerSphereAI Central Data Import Pipeline");
  console.log("===============================================================================");
  console.log(`Mode: ${isAll ? "All Enabled Datasets" : `Single Dataset (${datasetId})`}`);
  console.log(`Environment: ${environment || process.env.NODE_ENV || "development"} | Dry Run: ${isDryRun ? "YES" : "NO"}\n`);

  runDatasetImport({ datasetId, all: isAll, replace: isReplace, environment, dryRun: isDryRun })
    .then((report) => {
      console.log("Import Summary:");
      console.log(`  Total Datasets: ${report.totalAttempted}`);
      console.log(`  Successful:     ${report.successful}`);
      console.log(`  Failed:         ${report.failed}\n`);

      for (const r of report.results) {
        const flag = r.status === "IMPORTED_UNVERIFIED" ? "[IMPORTED]" : "[FAILED]";
        console.log(` ${flag} ${r.datasetId} (${r.name})`);
        console.log(`        Records: ${r.totalSourceRecords} | Inserted: ${r.inserted} | Skipped: ${r.skipped} | Failed: ${r.failed} | ${r.durationMs}ms`);
        if (r.errorSummary) {
          console.log(`        ERROR: ${r.errorSummary}`);
        }
      }

      console.log("\n===============================================================================");
      console.log("NOTE: Records are marked 'IMPORTED_UNVERIFIED'. Run 'npm run data:verify' to execute target database read-backs.");
      if (report.failed > 0) {
        process.exit(1);
      } else {
        process.exit(0);
      }
    })
    .catch((err) => {
      console.error("\nFATAL ERROR during import pipeline:", err.message);
      process.exit(1);
    });
}
