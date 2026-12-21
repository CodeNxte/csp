import { z } from "zod";

const DEVELOPMENT_DATABASE_URL =
  "postgresql://postgres:postgres@localhost:5432/careersphere_db?schema=public";

const optionalConnectionString = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().min(1).optional(),
);

const databaseEnvironmentSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  ENABLE_TESTING: z.enum(["true", "false"]).default("false"),
  DATABASE_URL: optionalConnectionString,
  DIRECT_URL: optionalConnectionString,
  TEST_DB_URL: optionalConnectionString,
  TEST_DATABASE_URL: optionalConnectionString,
  TEST_DIRECT_URL: optionalConnectionString,
});

export interface DatabaseConfig {
  isTestingDb: boolean;
  isConfigured: boolean;
  databaseUrl: string;
  directUrl: string;
  testDatabaseUrl?: string;
}

export function isDatabaseConfigured(): boolean {
  if (process.env.CS_DEMO_PREVIEW === "1") return false;
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.length > 0 && !url.includes("placeholder"));
}

export function resolveDatabaseConfig(
  source: Record<string, unknown> = process.env,
): DatabaseConfig {
  const parsed = databaseEnvironmentSchema.safeParse(source);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid database configuration: ${message}`);
  }

  const values = parsed.data;
  const isTestingDb = values.ENABLE_TESTING === "true";
  const testDatabaseUrl = values.TEST_DB_URL || values.TEST_DATABASE_URL;

  if (isTestingDb && !testDatabaseUrl) {
    throw new Error("TEST_DB_URL is required when ENABLE_TESTING=true.");
  }

  const databaseUrl = isTestingDb
    ? testDatabaseUrl
    : values.DATABASE_URL ||
      (values.NODE_ENV === "development" ? DEVELOPMENT_DATABASE_URL : undefined);

  if (!databaseUrl) {
    throw new Error(`DATABASE_URL is required when NODE_ENV=${values.NODE_ENV}.`);
  }

  return {
    isTestingDb,
    isConfigured: isDatabaseConfigured(),
    databaseUrl,
    directUrl: isTestingDb
      ? values.TEST_DIRECT_URL || databaseUrl
      : values.DIRECT_URL || databaseUrl,
    testDatabaseUrl,
  };
}
