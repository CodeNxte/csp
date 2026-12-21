import { NextResponse } from "next/server";
import { prisma } from "@/server/db";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

const DATABASE_TIMEOUT_MS = 3_000;

async function isDatabaseReady(): Promise<boolean> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      prisma.$queryRaw`SELECT 1`,
      new Promise<never>((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error("Database readiness check timed out")),
          DATABASE_TIMEOUT_MS,
        );
      }),
    ]);
    return true;
  } catch (error) {
    console.error(
      "[health/ready] database check failed:",
      error instanceof Error ? error.message : error,
    );
    return false;
  } finally {
    if (timeout) clearTimeout(timeout);
  }
}

/**
 * GET /api/health/ready - readiness probe.
 *
 * Verifies the database connection that every API route depends on. Relay
 * readiness is reported but does not fail the probe: voice is optional and
 * degrades independently of the rest of the app.
 */
export async function GET() {
  const databaseReady = await isDatabaseReady();
  const relayConfigured = Boolean(
    env.liveRelayUrl ||
      (process.env.GEMINI_API_KEY && process.env.JWT_SECRET && !env.usingDevJwtFallback),
  );

  const status = databaseReady ? (relayConfigured ? "ready" : "degraded") : "not_ready";

  return NextResponse.json(
    {
      success: databaseReady,
      status,
      checks: {
        database: databaseReady ? "up" : "down",
        liveRelay: relayConfigured ? "configured" : "not_configured",
      },
      service: "CareerSphereAI",
      timestamp: new Date().toISOString(),
    },
    {
      status: databaseReady ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
