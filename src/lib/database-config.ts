export function resolveDatabaseConfig() {
  const fallback = "postgresql://postgres:postgres@localhost:5432/careersphere?schema=public";
  const databaseUrl = process.env.DATABASE_URL || fallback;
  const directUrl = process.env.DIRECT_URL || databaseUrl;
  return { databaseUrl, directUrl };
}
