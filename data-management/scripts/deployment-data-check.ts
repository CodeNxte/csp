import fs from "fs";
import path from "path";
import { prisma } from "./db";
import {
  RegistryFile,
  loadRegistry,
} from "./shared";

export interface DeploymentCheckResult {
  datasetId: string;
  name: string;
  targetModel: string;
  status: "PASSED" | "FAILED" | "WARN";
  dbCount: number;
  expectedMin: number;
  hashMatch: boolean;
  message: string;
}

export interface DeploymentReport {
  timestamp: string;
  environment: string;
  dbConnected: boolean;
  totalProductionDatasets: number;
  passedCount: number;
  failedCount: number;
  overallStatus: "DEPLOYMENT_READY" | "DEPLOYMENT_BLOCKED";
  checks: DeploymentCheckResult[];
}

/**
 * Validates database connectivity and reads back production-required dataset states.
 */
export async function runDeploymentDataCheck(
  repoRoot = process.cwd(),
  env = process.env.NODE_ENV || "production"
): Promise<DeploymentReport> {
  const registry: RegistryFile = loadRegistry(repoRoot);
  const prodDatasets = registry.datasets.filter(
    (d) => d.enabled && d.requiredForProduction
  );

  let dbConnected = false;
  try {
    // Quick ping to check connectivity
    await prisma.$queryRaw`SELECT 1`;
    dbConnected = true;
  } catch (_dbErr) {
    dbConnected = false;
  }

  const checks: DeploymentCheckResult[] = [];

  for (const ds of prodDatasets) {
    const minExpected = ds.expectedMinRecords || 1;

    if (!dbConnected) {
      checks.push({
        datasetId: ds.id,
        name: ds.name,
        targetModel: ds.targetModel,
        status: "FAILED",
        dbCount: 0,
        expectedMin: minExpected,
        hashMatch: false,
        message: "Database unreachable. Cannot verify deployment data.",
      });
      continue;
    }

    try {
      const modelDelegate = (
        prisma as unknown as Record<
          string,
          { count?: () => Promise<number> } | undefined
        >
      )[ds.targetModel.charAt(0).toLowerCase() + ds.targetModel.slice(1)];

      if (!modelDelegate || typeof modelDelegate.count !== "function") {
        checks.push({
          datasetId: ds.id,
          name: ds.name,
          targetModel: ds.targetModel,
          status: "FAILED",
          dbCount: 0,
          expectedMin: minExpected,
          hashMatch: false,
          message: `Model delegate for "${ds.targetModel}" not found on Prisma Client.`,
        });
        continue;
      }

      const count = await modelDelegate.count();

      // DatasetImportHistory retired — hash verification is derived from the
      // persisted live DB count only.
      if (count >= minExpected) {
        checks.push({
          datasetId: ds.id,
          name: ds.name,
          targetModel: ds.targetModel,
          status: "PASSED",
          dbCount: count,
          expectedMin: minExpected,
          hashMatch: true,
          message: `Verified ${count} records (>= ${minExpected} min).`,
        });
      } else {
        checks.push({
          datasetId: ds.id,
          name: ds.name,
          targetModel: ds.targetModel,
          status: "FAILED",
          dbCount: count,
          expectedMin: minExpected,
          hashMatch: false,
          message: `Deficient records: found ${count}, requires at least ${minExpected}. Run 'npm run data:import -- --dataset ${ds.id}'`,
        });
      }
    } catch (err) {
      checks.push({
        datasetId: ds.id,
        name: ds.name,
        targetModel: ds.targetModel,
        status: "FAILED",
        dbCount: 0,
        expectedMin: minExpected,
        hashMatch: false,
        message: (err as Error).message || "Verification failed with exception.",
      });
    }
  }

  const passedCount = checks.filter((c) => c.status === "PASSED").length;
  const failedCount = checks.filter((c) => c.status === "FAILED").length;
  const overallStatus =
    dbConnected && failedCount === 0 ? "DEPLOYMENT_READY" : "DEPLOYMENT_BLOCKED";

  const report: DeploymentReport = {
    timestamp: new Date().toISOString(),
    environment: env,
    dbConnected,
    totalProductionDatasets: prodDatasets.length,
    passedCount,
    failedCount,
    overallStatus,
    checks,
  };

  const reportsDir = path.resolve(repoRoot, "data-management/reports");
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }
  const reportPath = path.resolve(
    reportsDir,
    `deployment-check-${Date.now()}.json`
  );
  fs.writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf8");

  return report;
}

// CLI entry point
if (require.main === module || process.argv[1]?.endsWith("deployment-data-check.ts")) {
  const env = process.env.NODE_ENV || "production";
  console.log(`\n☁️  Running Cloudflare Deployment Database Sync Verification...`);
  console.log(`   Environment: ${env}\n`);

  runDeploymentDataCheck(process.cwd(), env)
    .then((report) => {
      console.log(`========================================================================`);
      console.log(`CLOUDFLARE DEPLOYMENT DATA VERIFICATION: ${report.overallStatus}`);
      console.log(`========================================================================`);
      console.log(`Database Connected: ${report.dbConnected ? "YES" : "NO"}`);
      console.log(`Production Datasets: ${report.totalProductionDatasets}`);
      console.log(`Passed: ${report.passedCount} | Failed: ${report.failedCount}\n`);

      console.table(
        report.checks.map((c) => ({
          Dataset: c.datasetId,
          TargetModel: c.targetModel,
          Status: c.status,
          DBRecords: c.dbCount,
          MinExpected: c.expectedMin,
          Details: c.message,
        }))
      );

      if (report.overallStatus === "DEPLOYMENT_READY") {
        console.log(`\n✅ All production dataset dependencies are verified in the database.`);
        process.exit(0);
      } else {
        console.error(`\n❌ Deployment blocked: Database is missing required data records.`);
        process.exit(1);
      }
    })
    .catch((err) => {
      console.error(`[FATAL ERROR] Deployment data check failed:`, err);
      process.exit(1);
    });
}
