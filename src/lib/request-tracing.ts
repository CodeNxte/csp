import "server-only";
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { prisma as db } from "@/server/db";

/**
 * Centralized AI/voice request tracing (admin monitoring, Phase 6).
 *
 * Every traced request gets a unique requestId and an append-only structured
 * event timeline persisted once at terminal state into `ai_request_traces`
 * (prisma AiRequestTrace). The ORIGINAL primary-provider failure is always
 * retained even when a fallback recovers (finalStatus RECOVERED), so a
 * successful fallback can never silently hide what broke.
 *
 * CRITICAL CONTRACT: tracing is best-effort and NEVER throws — a tracing
 * failure must not crash or degrade the voice/AI pipeline. Call sites may
 * freely `await recorder.finish(...)` inside existing try/catch blocks; the
 * returned promise never rejects.
 */

export type TraceFeature =
  | "LIVE_COMMUNICATION"
  | "INTERVIEW"
  | "VOCABULARY"
  | "TTS"
  | "ASR"
  | "AI";

export type TraceOperation = "ASR" | "TTS" | "AI_RESPONSE" | "EVALUATION" | "SESSION";

/** Terminal status vocabulary (mirrors the prisma model comment). */
export type TraceFinalStatus =
  | "SUCCESS"
  | "FAILED"
  | "FALLBACK"
  | "RECOVERED"
  | "TIMEOUT"
  | "CANCELLED";

export interface TraceEvent {
  at: string;
  event: string;
  provider?: string | null;
  status?: string | null;
  errorCode?: string | null;
  message?: string | null;
  durationMs?: number | null;
}

export interface TraceContext {
  feature: TraceFeature;
  operation: TraceOperation;
  userId?: number | null;
  sessionId?: string | null;
  providerPrimary?: string | null;
  /** Provide to correlate with client telemetry; generated when omitted. */
  requestId?: string;
}

export interface TraceFinishExtra {
  providerSelected?: string | null;
  errorCode?: string | null;
  errorMessage?: string | null;
  /** Appends one final event to the timeline before persisting. */
  finalEvent?: string;
}

export interface AiTraceRecorder {
  requestId: string;
  /** Append a structured lifecycle event (in-memory until finish). */
  event(
    event: string,
    extra?: {
      provider?: string | null;
      status?: string | null;
      errorCode?: string | null;
      message?: string | null;
      durationMs?: number | null;
    },
  ): void;
  /** Record that a fallback engine was engaged (reason is preserved). */
  markFallback(fallbackProvider: string | null, reason: string | null): void;
  setRetryCount(count: number): void;
  /** Persist the trace at terminal state. Never rejects. */
  finish(status: TraceFinalStatus, extra?: TraceFinishExtra): Promise<void>;
}

/** Defensive scrub: strip control characters (log-injection guard), cap length. */
export function sanitizeTraceMessage(message: unknown, max = 500): string | null {
  if (message == null) return null;
  const text = String(message);
  if (!text.trim()) return null;
  return text.replace(/[\r\n\t\0\u0000-\u001f\u007f]/g, " ").slice(0, max);
}

function sanitizeEventName(event: unknown): string {
  return sanitizeTraceMessage(event, 64) || "UNKNOWN_EVENT";
}

export function startTrace(ctx: TraceContext): AiTraceRecorder {
  const requestId = ctx.requestId || `req-${randomUUID()}`;
  const startedAt = Date.now();

  const events: TraceEvent[] = [
    {
      at: new Date().toISOString(),
      event: "USER_REQUEST_RECEIVED",
      provider: ctx.providerPrimary ?? null,
    },
  ];

  let fallbackTriggered = false;
  let fallbackProvider: string | null = null;
  let fallbackReason: string | null = null;
  let retryCount = 0;
  let finished = false;

  const recorder: AiTraceRecorder = {
    requestId,
    event(event, extra) {
      if (finished) return;
      events.push({
        at: new Date().toISOString(),
        event: sanitizeEventName(event),
        provider: extra?.provider ?? null,
        status: extra?.status ?? null,
        errorCode: extra?.errorCode ?? null,
        message: sanitizeTraceMessage(extra?.message, 300),
        durationMs: Number.isFinite(extra?.durationMs) ? Math.round(extra!.durationMs as number) : null,
      });
    },
    markFallback(provider, reason) {
      if (finished) return;
      fallbackTriggered = true;
      fallbackProvider = provider;
      fallbackReason = sanitizeTraceMessage(reason, 300);
      events.push({
        at: new Date().toISOString(),
        event: "FALLBACK_TRIGGERED",
        provider,
        message: fallbackReason,
      });
    },
    setRetryCount(count) {
      if (Number.isSafeInteger(count) && count >= 0) retryCount = count;
    },
    async finish(status, extra) {
      if (finished) return;
      if (extra?.finalEvent) {
        recorder.event(extra.finalEvent, {
          provider: extra?.providerSelected ?? null,
          status,
          errorCode: extra?.errorCode ?? null,
          message: extra?.errorMessage ?? null,
        });
      }
      finished = true;
      const durationMs = Date.now() - startedAt;
      try {
        await db.aiRequestTrace.create({
          data: {
            requestId,
            userId: ctx.userId ?? null,
            sessionId: ctx.sessionId ? String(ctx.sessionId).slice(0, 128) : null,
            feature: ctx.feature,
            operation: ctx.operation,
            providerPrimary: ctx.providerPrimary ?? null,
            providerSelected: extra?.providerSelected ?? ctx.providerPrimary ?? null,
            fallbackProvider,
            fallbackTriggered,
            fallbackReason,
            errorCode: sanitizeTraceMessage(extra?.errorCode, 120),
            errorMessage: sanitizeTraceMessage(extra?.errorMessage, 500),
            retryCount,
            durationMs,
            finalStatus: status,
            events: events as unknown as Prisma.InputJsonValue,
          },
        });
      } catch (err) {
        // Monitoring must never break the pipeline.
        console.warn("[request-tracing] persist failed:", (err as Error)?.message);
      }
    },
  };

  return recorder;
}

/** Record-only helper for fire-and-forget client telemetry appends. */
export async function appendClientTraceEvents(
  requestId: string,
  events: TraceEvent[],
  finalStatus?: TraceFinalStatus | null,
): Promise<boolean> {
  try {
    const existing = await db.aiRequestTrace.findUnique({ where: { requestId } });
    if (!existing) return false;
    const clean = events
      .filter((e) => e && typeof e.event === "string")
      .slice(0, 50)
      .map((e) => ({
        at: e.at || new Date().toISOString(),
        event: sanitizeEventName(e.event),
        provider: e.provider ?? null,
        status: e.status ?? null,
        errorCode: e.errorCode ?? null,
        message: sanitizeTraceMessage(e.message, 300),
        durationMs: Number.isFinite(e.durationMs) ? Math.round(e.durationMs as number) : null,
      }));
    await db.aiRequestTrace.update({
      where: { requestId },
      data: {
        events: [...(Array.isArray(existing.events) ? existing.events : []), ...clean],
        ...(finalStatus ? { finalStatus } : {}),
      },
    });
    return true;
  } catch (err) {
    console.warn("[request-tracing] append failed:", (err as Error)?.message);
    return false;
  }
}
