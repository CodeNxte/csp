export interface DatabaseConfig {
  databaseUrl: string;
  directUrl: string;
  isConfigured: boolean;
  isTestingDb: boolean;
}

export function isDatabaseConfigured(): boolean {
  if (process.env.CS_DEMO_PREVIEW === "1") return false;
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.length > 0 && !url.includes("placeholder"));
}

export function resolveDatabaseConfig(): DatabaseConfig {
  const envDb = process.env.DATABASE_URL?.trim();
  const envDirect = process.env.DIRECT_URL?.trim();
  const fallback = "postgresql://postgres:postgres@localhost:5432/careersphereai";
  return {
    databaseUrl: envDb || fallback,
    directUrl: envDirect || envDb || fallback,
    isConfigured: isDatabaseConfigured(),
    isTestingDb: Boolean(process.env.TESTING_DATABASE_URL || process.env.ENABLE_TESTING === "true"),
  };
}
