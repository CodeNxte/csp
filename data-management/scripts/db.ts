import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { resolveDatabaseConfig } from "../../src/server/db/database-config";

declare global {
  var __cliPrisma: PrismaClient | undefined;
}

const databaseConfig = resolveDatabaseConfig();

export const prisma =
  globalThis.__cliPrisma ??
  new PrismaClient({
    datasources: { db: { url: databaseConfig.databaseUrl } },
    log: process.env.DEBUG_PRISMA ? ["query", "warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalThis.__cliPrisma = prisma;
}

export default prisma;
