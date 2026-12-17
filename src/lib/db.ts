import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { isDatabaseConfigured, resolveDatabaseConfig } from "./database-config";
import { createDemoPrismaClient } from "./demo-store";

const g = globalThis as unknown as {
  __csPrisma?: PrismaClient;
  __csPool?: Pool;
};

function createRealPrisma(): PrismaClient {
  const { databaseUrl } = resolveDatabaseConfig();
  const pool =
    g.__csPool ??
    (g.__csPool = new Pool({
      connectionString: databaseUrl,
      max: 15,
      idleTimeoutMillis: 30_000,
    }));
  const adapter = new PrismaPg(pool);
  return new PrismaClient({ adapter });
}

export const prisma: PrismaClient = (() => {
  if (g.__csPrisma) return g.__csPrisma;
  if (isDatabaseConfigured()) {
    g.__csPrisma = createRealPrisma();
  } else {
    g.__csPrisma = createDemoPrismaClient() as unknown as PrismaClient;
  }
  return g.__csPrisma;
})();
