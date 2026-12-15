import fs from "fs";
import path from "path";
import { prisma } from "./db";
import {
  DatasetConfig,
  RegistryFile,
  loadRegistry,
  computeContentHash,
  expandSourceFiles,
} from "./shared";

export interface VerificationOptions {
  datasetId?: string;
  all?: boolean;
  environment?: string;
  strict?: boolean;
  saveReport?: boolean;
}

export interface SingleDatasetVerification {
  datasetId: string;
  name: string;
  targetModel: string;
  sourceHash: string;
  status: "VERIFIED" | "VERIFICATION_FAILED" | "PENDING_IMPORT" | "SKIPPED";
  expectedMinRecords: number;
  actualDbRecords: number;
  sampleChecked: boolean;
  sampleDetails?: string;
  error?: string;
  durationMs: number;
}

export interface VerificationReport {
  timestamp: string;
  environment: string;
  totalChecked: number;
  verifiedCount: number;
  failedCount: number;
  overallStatus: "PASSED" | "FAILED";
  results: SingleDatasetVerification[];
}

/**
 * Counts records and inspects sample records for a specific Prisma model name.
 */
async function inspectTargetModel(modelName: string): Promise<{ count: number; sampleOk: boolean; detail: string }> {
  const modelDelegate = (
    prisma as unknown as Record<
      string,
      {
        count?: () => Promise<number>;
        findMany?: (args: { take: number }) => Promise<unknown[]>;
      } | undefined
    >
  )[modelName.charAt(0).toLowerCase() + modelName.slice(1)];

  if (!modelDelegate || typeof modelDelegate.count !== "function") {
    throw new Error(`Target model delegate for "${modelName}" not found on Prisma Client.`);
  }

  const count = await modelDelegate.count();
  let sampleOk = true;
  let detail = `Table contains ${count} rows`;

  if (count > 0 && typeof modelDelegate.findMany === "function") {
    const samples = await modelDelegate.findMany({ take: 3 });
    if (!samples || samples.length === 0) {
      sampleOk = false;
      detail = "Count reported records, but sample query returned empty set.";
    } else {
      detail = `Verified ${count} records. Sample check passed on ${samples.length} items.`;
    }
  }

  return { count, sampleOk, detail };
}

/**
 * Verifies a single registered dataset against the actual target database.
 */
export async function verifySingleDataset(
  dataset: DatasetConfig,
  opts: VerificationOptions,
  repoRoot = process.cwd()
): Promise<SingleDatasetVerification> {
  const start = Date.now();

  // 1. Calculate source content hash (source entries may be files or globs)
  const expanded = expandSourceFiles(repoRoot, dataset.sources);
  if (expanded.missing.length > 0) {
    return {
      datasetId: dataset.id,
      name: dataset.name,
      targetModel: dataset.targetModel,
      sourceHash: "",
      status: "VERIFICATION_FAILED",
      expectedMinRecords: dataset.expectedMinRecords || 1,
      actualDbRecords: 0,
      sampleChecked: false,
      error: `Source file missing: ${expanded.missing.join(", ")}`,
      durationMs: Date.now() - start,
    };
  }
  let totalContent = "";
  for (const fullPath of expanded.absolute) {
    totalContent += fs.readFileSync(fullPath, "utf8");
  }
  const sourceHash = computeContentHash(totalContent);

  // 2. Query target database model
  try {
    const { count, sampleOk, detail } = await inspectTargetModel(dataset.targetModel);
    const minRequired = dataset.expectedMinRecords ?? 1;

    if (count < minRequired || !sampleOk) {
      const err = `Expected at least ${minRequired} rows in ${dataset.targetModel}, but found ${count}.`;
      return {
        datasetId: dataset.id,
        name: dataset.name,
        targetModel: dataset.targetModel,
        sourceHash,
        status: count === 0 ? "PENDING_IMPORT" : "VERIFICATION_FAILED",
        expectedMinRecords: minRequired,
        actualDbRecords: count,
        sampleChecked: sampleOk,
        sampleDetails: detail,
        error: err,
        durationMs: Date.now() - start,
      };
    }

    // 3. Verification is recorded in reports/ (JSON) - the legacy
    //    DatasetImportHistory table was retired with the old import pipeline.

    return {
      datasetId: dataset.id,
      name: dataset.name,
      targetModel: dataset.targetModel,
      sourceHash,
      status: "VERIFIED",
      expectedMinRecords: minRequired,
      actualDbRecords: count,
      sampleChecked: sampleOk,
      sampleDetails: detail,
      durationMs: Date.now() - start,
    };
  } catch (err) {
    const errorMsg = (err as Error).message || "Verification query failed";
    return {
      datasetId: dataset.id,
      name: dataset.name,
      targetModel: dataset.targetModel,
      sourceHash,
      status: "VERIFICATION_FAILED",
      expectedMinRecords: dataset.expectedMinRecords || 1,
      actualDbRecords: 0,
      sampleChecked: false,
      error: errorMsg,
      durationMs: Date.now() - start,
    };
  }
}

/**
 * Runs dataset database verification across one or all datasets.
 */
export async function runDatasetVerification(
  opts: VerificationOptions = {},
  repoRoot = process.cwd()
): Promise<VerificationReport> {
  const registry: RegistryFile = loadRegistry(repoRoot);
  const env = opts.environment || process.env.NODE_ENV || "development";

  let targets = registry.datasets.filter((d) => d.enabled);
  if (opts.datasetId) {
    targets = targets.filter((d) => d.id === opts.datasetId);
    if (targets.length === 0) {
      throw new Error(`Dataset ID "${opts.datasetId}" not found or disabled.`);
    }
  }

  const results: SingleDatasetVerification[] = [];
  for (const ds of targets) {
    const res = await verifySingleDataset(ds, opts, repoRoot);
    results.push(res);
  }

  const verifiedCount = results.filter((r) => r.status === "VERIFIED").length;
  const failedCount = results.filter((r) => r.status === "VERIFICATION_FAILED" || r.status === "PENDING_IMPORT").length;
  const overallStatus = failedCount === 0 ? "PASSED" : "FAILED";

  const report: VerificationReport = {
    timestamp: new Date().toISOString(),
    environment: env,
    totalChecked: results.length,
    verifiedCount,
    failedCount,
    overallStatus,
    results,
  };

  if (opts.saveReport !== false) {
    const reportsDir = path.resolve(repoRoot, "data-management/reports");
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
    const reportFile = path.resolve(
      reportsDir,
      `verification-report-${Date.now()}.json`
    );
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2), "utf8");
    console.log(`[VERIFY REPORT] Saved to ${reportFile}`);
  }

  return report;
}

// CLI entry point
if (require.main === module || process.argv[1]?.endsWith("verify-datasets.ts")) {
  const args = process.argv.slice(2);
  const opts: VerificationOptions = {
    all: true,
    saveReport: true,
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--dataset" && args[i + 1]) {
      opts.datasetId = args[++i];
      opts.all = false;
    } else if (args[i] === "--all") {
      opts.all = true;
    } else if (args[i] === "--environment" && args[i + 1]) {
      opts.environment = args[++i];
    } else if (args[i] === "--strict") {
      opts.strict = true;
    }
  }

  console.log(`\n🔍 Running CareerSphereAI Central Database Verification`);
  console.log(`   Target: ${opts.datasetId ? opts.datasetId : "ALL enabled datasets"}`);
  console.log(`   Environment: ${opts.environment || process.env.NODE_ENV || "development"}\n`);

  runDatasetVerification(opts)
    .then((report) => {
      console.log(`========================================================================`);
      console.log(`DATASET DATABASE VERIFICATION RESULTS (${report.overallStatus})`);
      console.log(`========================================================================`);
      console.table(
        report.results.map((r) => ({
          Dataset: r.datasetId,
          Model: r.targetModel,
          Status: r.status,
          Records: r.actualDbRecords,
          MinExpected: r.expectedMinRecords,
          Duration: `${r.durationMs}ms`,
          Detail: r.error || r.sampleDetails || "OK",
        }))
      );
      console.log(`Total: ${report.totalChecked} | Verified: ${report.verifiedCount} | Failed: ${report.failedCount}\n`);

      if (opts.strict && report.overallStatus === "FAILED") {
        process.exit(1);
      } else {
        process.exit(0);
      }
    })
    .catch((err) => {
      console.error(`[FATAL ERROR] Verification run failed:`, err);
      process.exit(1);
    });
}
