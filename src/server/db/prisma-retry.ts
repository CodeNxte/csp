import { PrismaClient } from "@prisma/client";

// Supabase's pooled postgres occasionally reaps an idle connection mid-flight
// (P1017 "Server has closed the connection" / P1001 "Can't reach database
// server" / P2024 "Timed out fetching a new connection" / raw ECONNRESET),
// which surfaced as request-level 500s even though the very next request succeeded.
// Reads are idempotent, so one short retry lands them. Writes and transactions
// are never retried here: a lost response after commit must not run twice.
//
// Kept free of `server-only` so diagnostic scripts can share the exact same
// retry behavior as the app's db.ts singleton.

const RETRYABLE_READS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
]);

// Matched by error CODE first - Prisma's P1001/P1002/P1017/P2024 messages do not
// include the code string, so message-only matching missed them in practice.
const TRANSIENT_CODES = new Set(["P1001", "P1002", "P1017", "P2024"]);
const TRANSIENT_DROP = /can't reach database server|server has closed the connection|econnreset|econnaborted|econnrefused|connection reset|forcibly closed|timed out fetching a new connection|etimedout|57P01|08006|socket closed|broken pipe|unexpected eof/i;

export function isTransientReadError(e: unknown): boolean {
  if (!(e instanceof Error)) return false;
  const code = (e as { code?: unknown }).code;
  if (typeof code === "string" && TRANSIENT_CODES.has(code)) return true;
  if (TRANSIENT_DROP.test(e.message)) return true;
  const cause = (e as { cause?: unknown }).cause;
  if (cause instanceof Error && TRANSIENT_DROP.test(cause.message)) return true;
  return false;
}

const RETRY_DELAY_MS = 250;

/**
 * Extend a Prisma client so idempotent read operations survive one transient
 * connection drop. Everything else (writes, transactions, $queryRaw) passes
 * through untouched.
 */
export function withTransientReadRetry(client: PrismaClient): PrismaClient {
  const extended = client.$extends({
    name: "transient-read-retry",
    query: {
      $allModels: {
        async $allOperations({ operation, args, query }) {
          if (!RETRYABLE_READS.has(operation)) return query(args);
          try {
            return await query(args);
          } catch (e) {
            if (!isTransientReadError(e)) throw e;
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
            return query(args);
          }
        },
      },
    },
  });
  return extended as unknown as PrismaClient;
}
