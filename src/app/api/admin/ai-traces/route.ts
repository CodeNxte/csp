import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import type { Prisma } from "@prisma/client";

/**
 * GET /api/admin/ai-traces - admin monitoring of AI/voice request traces.
 *
 * Full-admin only (server-side role check). Server-side filtering +
 * pagination (never loads unlimited rows into the browser). Two modes:
 *  - mode=list (default): paginated trace rows
 *  - mode=summary: overview aggregates for the dashboard cards
 */

export const dynamic = "force-dynamic";

const MAX_LIMIT = 100;

const VALID_FEATURES = ["LIVE_COMMUNICATION", "INTERVIEW", "VOCABULARY", "TTS", "ASR", "AI"];
const VALID_STATUS = ["SUCCESS", "FAILED", "FALLBACK", "RECOVERED", "TIMEOUT", "CANCELLED"];
const VALID_OPERATIONS = ["ASR", "TTS", "AI_RESPONSE", "EVALUATION", "SESSION"];

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const url = new URL(req.url);
  const sp = url.searchParams;

  const limit = Math.min(MAX_LIMIT, Math.max(1, Math.floor(Number(sp.get("limit")) || 25)));
  const offset = Math.max(0, Math.floor(Number(sp.get("offset")) || 0));
  const mode = sp.get("mode") === "summary" ? "summary" : "list";

  // ── Filters (all optional, server-side applied) ─────────────────────────
  const where: Prisma.AiRequestTraceWhereInput = {};

  const userId = Number(sp.get("userId"));
  if (Number.isSafeInteger(userId) && userId > 0) where.userId = userId;

  const requestId = sp.get("requestId")?.trim();
  if (requestId) where.requestId = { contains: requestId.slice(0, 80) };

  const feature = sp.get("feature")?.trim();
  if (feature && VALID_FEATURES.includes(feature)) where.feature = feature;

  const operation = sp.get("operation")?.trim();
  if (operation && VALID_OPERATIONS.includes(operation)) where.operation = operation;

  const status = sp.get("status")?.trim();
  if (status && VALID_STATUS.includes(status)) where.finalStatus = status;

  const provider = sp.get("provider")?.trim().slice(0, 80);
  if (provider) {
    // Any provider role in the chain (primary / selected / fallback).
    where.OR = [
      { providerPrimary: { contains: provider } },
      { providerSelected: { contains: provider } },
      { fallbackProvider: { contains: provider } },
    ];
  }

  const fallbackParam = sp.get("fallback")?.trim();
  if (fallbackParam === "true") where.fallbackTriggered = true;
  else if (fallbackParam === "false") where.fallbackTriggered = false;

  const errorType = sp.get("errorType")?.trim().slice(0, 60);
  if (errorType) where.errorCode = { contains: errorType };

  const from = sp.get("from");
  const to = sp.get("to");
  if (from || to) {
    const createdAt: Prisma.DateTimeFilter = {};
    const fromDate = from ? new Date(`${from}T00:00:00`) : null;
    const toDate = to ? new Date(`${to}T23:59:59.999`) : null;
    if (fromDate && !Number.isNaN(fromDate.getTime())) createdAt.gte = fromDate;
    if (toDate && !Number.isNaN(toDate.getTime())) createdAt.lte = toDate;
    if (createdAt.gte || createdAt.lte) where.createdAt = createdAt;
  }

  if (mode === "summary") {
    const [total, succeeded, failed, fallbacks, primaryFailures, avgAgg, last24h, health] =
      await Promise.all([
        prisma.aiRequestTrace.count({ where }),
        prisma.aiRequestTrace.count({ where: { ...where, finalStatus: "SUCCESS" } }),
        prisma.aiRequestTrace.count({
          where: { ...where, finalStatus: { in: ["FAILED", "TIMEOUT"] } },
        }),
        prisma.aiRequestTrace.count({ where: { ...where, fallbackTriggered: true } }),
        prisma.aiRequestTrace.count({
          where: {
            ...where,
            finalStatus: "FAILED",
            providerPrimary: { not: null },
          },
        }),
        prisma.aiRequestTrace.aggregate({ where, _avg: { durationMs: true } }),
        prisma.aiRequestTrace.count({
          where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } },
        }),
        // Live voice gateway state (active sessions, engine) — in-process
        // when unified; never throws.
        Promise.resolve().then(() => {
          try {
            const fn = (globalThis as { __voiceGatewayHealth?: () => Record<string, unknown> })
              .__voiceGatewayHealth;
            return typeof fn === "function" ? fn() : null;
          } catch {
            return null;
          }
        }),
      ]);

    const registry = (health?.registry ?? null) as { active?: number; total?: number } | null;

    return ok({
      mode: "summary",
      total,
      succeeded,
      failed,
      fallbacks,
      primaryFailures,
      avgDurationMs: avgAgg._avg.durationMs ? Math.round(avgAgg._avg.durationMs) : null,
      last24h,
      activeVoiceSessions: Number.isFinite(registry?.active) ? registry?.active : null,
      engine: (health?.engine as string) ?? null,
    });
  }

  const [total, traces] = await Promise.all([
    prisma.aiRequestTrace.count({ where }),
    prisma.aiRequestTrace.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: limit,
      skip: offset,
      // Events can be large; the list view does not need the full timeline.
      omit: { events: true },
    }),
  ]);

  return ok({ traces, total, limit, offset });
}
