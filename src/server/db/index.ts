import "server-only";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import { withTransientReadRetry } from "@/server/db/prisma-retry";
import { resolveDatabaseConfig } from "@/server/db/database-config";

// Prisma BigInt (paise / XP totals) cannot be serialized by Response.json().
// Emit a JSON number only while it is exactly representable; otherwise emit a
// decimal string so 64-bit values above Number.MAX_SAFE_INTEGER do not lose
// precision before reaching API consumers.
declare global {
  interface BigInt {
    toJSON(): number | string;
  }
}

if (typeof BigInt !== "undefined" && !(BigInt.prototype as unknown as { toJSON?: unknown }).toJSON) {
  BigInt.prototype.toJSON = function () {
    const asNumber = Number(this);
    return Number.isSafeInteger(asNumber) ? asNumber : this.toString();
  };
}

/**
 * Global singleton state on Node / Next.js development.
 * Tracks both the PrismaClient and the backing pg.Pool, along with the active
 * database URL to detect dynamic switches (e.g. ENABLE_TESTING).
 */
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  pgPool: Pool | undefined;
  activeDbUrl: string | undefined;
  /** Monotonic token so late async work from an old pool cannot clear a new pool. */
  dbGeneration?: number;
  __dbShutdownHooked?: boolean;
};

/**
 * Determine if testing database mode is enabled.
 */
export function getIsTestingDb(): boolean {
  return resolveDatabaseConfig().isTestingDb;
}

export const isTestingDb = getIsTestingDb();

/**
 * Select the active Database URL based on ENABLE_TESTING.
 */
export function getActiveDatabaseUrl(): string {
  return resolveDatabaseConfig().databaseUrl;
}

export const activeDatabaseUrl = getActiveDatabaseUrl();

/**
 * Select the active Direct URL based on ENABLE_TESTING.
 */
export function getActiveDirectUrl(): string {
  return resolveDatabaseConfig().directUrl;
}

export const activeDirectUrl = getActiveDirectUrl();

console.log(
  `[DB]: ${isTestingDb ? "🧪 TESTING DATABASE" : "🚀 MAIN PRODUCTION DATABASE"}`
);

/**
 * Resolves SSL configuration based on host:
 * - Localhost (localhost, 127.0.0.1, ::1): no SSL.
 * - Remote (Supabase pooler, Neon, AWS RDS): { rejectUnauthorized: false }
 *   to ensure resilient TLS connections without failing on self-signed/proxy certs.
 */
function resolveSslConfig(rawUrl?: string): boolean | { rejectUnauthorized: boolean } {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host === "localhost" || host === "127.0.0.1" || host === "::1") {
      return false;
    }
    return { rejectUnauthorized: false };
  } catch {
    return false;
  }
}

/**
 * Strips sslmode/ssl/pgbouncer query params from DATABASE_URL so
 * pg-connection-string does not override the programmatic Pool SSL config.
 */
function getCleanConnectionString(rawUrl: string): string {
  try {
    const url = new URL(rawUrl);
    url.searchParams.delete("sslmode");
    url.searchParams.delete("ssl");
    url.searchParams.delete("pgbouncer");
    return url.toString();
  } catch {
    return rawUrl;
  }
}

/**
 * Creates a PrismaClient backed by a dedicated pg.Pool
 * (max: 15, timeout: 30s, keepAlive: true). The pool is published to the
 * global slot only when this call still owns the current generation.
 */
function createPrismaClient(rawUrl: string, generation: number): PrismaClient {
  const connectionString = getCleanConnectionString(rawUrl);
  const ssl = resolveSslConfig(rawUrl);

  const pool = new Pool({
    connectionString,
    ssl,
    max: 15,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 30000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
  });

  // A newer database switch may have happened while this client was being
  // built; never let a stale generation take over the global slot.
  if (globalForPrisma.dbGeneration === generation) {
    globalForPrisma.pgPool = pool;
  } else {
    void pool.end().catch(() => {});
  }

  // Prevent background socket termination events from crashing the process.
  pool.on("error", (err) => {
    console.error("[prisma:pool] Background pool error:", err.message);
  });

  const adapter = new PrismaPg(pool);

  const client = new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    transactionOptions: { timeout: 30000, maxWait: 15000 },
  });

  // Wrap with transient-read retry so idempotent reads survive one connection
  // drop (Supabase pooler occasionally reaps idle connections).
  return withTransientReadRetry(client);
}

/**
 * Returns the PrismaClient for the current execution context:
 * a strict global singleton on Node (`next dev` via Turbopack, `node server.mjs`).
 */
function getPrismaForCurrentRequest(): PrismaClient {
  // Reuse the strict global singleton across hot-reload cycles.
  const targetUrl = getActiveDatabaseUrl();

  // If the active database URL changed (e.g. dynamic testing toggle), recycle
  // the pool. The generation token keeps the old pool's late shutdown handlers
  // from clearing the replacement pool; `pool.end()` itself drains checkouts
  // that are still in flight against the old client.
  if (!globalForPrisma.prisma || globalForPrisma.activeDbUrl !== targetUrl) {
    const previousPool = globalForPrisma.pgPool;
    const generation = (globalForPrisma.dbGeneration ?? 0) + 1;

    globalForPrisma.dbGeneration = generation;
    globalForPrisma.activeDbUrl = targetUrl;
    globalForPrisma.pgPool = undefined;
    globalForPrisma.prisma = undefined;

    if (previousPool) {
      void previousPool
        .end()
        .then(() => {
          if (
            globalForPrisma.dbGeneration === generation &&
            globalForPrisma.pgPool === previousPool
          ) {
            globalForPrisma.pgPool = undefined;
          }
        })
        .catch((err) => {
          console.error(
            "[prisma:pool] Failed to close previous pool:",
            err instanceof Error ? err.message : err,
          );
        });
    }

    globalForPrisma.prisma = createPrismaClient(targetUrl, generation);
  }

  return globalForPrisma.prisma;
}

/**
 * Graceful shutdown hook for the Node.js backend (server.mjs).
 * Drains open connections when the process receives termination signals.
 */
if (
  typeof process !== "undefined" &&
  typeof process.once === "function" &&
  !globalForPrisma.__dbShutdownHooked
) {
  globalForPrisma.__dbShutdownHooked = true;
  const drainPool = async () => {
    const pool = globalForPrisma.pgPool;
    if (pool) {
      // Invalidate pending generation callbacks before closing.
      globalForPrisma.dbGeneration = (globalForPrisma.dbGeneration ?? 0) + 1;
      try {
        await pool.end();
      } catch {
        // Pool already closed or draining
      }
      if (globalForPrisma.pgPool === pool) globalForPrisma.pgPool = undefined;
      globalForPrisma.prisma = undefined;
    }
  };
  process.once("SIGTERM", drainPool);
  process.once("SIGINT", drainPool);
}

/**
 * Lazy Proxy: Prisma is only instantiated when the first query method is
 * accessed. All existing routes import `{ prisma }` without any refactoring.
 */
export const prisma = new Proxy({} as PrismaClient, {
  get(_target, prop, receiver) {
    const client = getPrismaForCurrentRequest();
    const value = Reflect.get(client, prop, receiver);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export default prisma;
