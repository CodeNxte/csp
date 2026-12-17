import crypto from "crypto";
import { prisma } from "@/lib/db";

export interface AiTraceRecorder {
  requestId: string;
  event: (name: string, data?: Record<string, unknown>) => void;
  addEvent: (name: string, data?: Record<string, unknown>) => void;
  markFallback: (provider: string, reason: string) => void;
  recordFallback: (provider: string, reason: string) => void;
  finish: (
    status: "SUCCESS" | "FAILED" | "FALLBACK" | "RECOVERED" | "TIMEOUT" | "CANCELLED",
    meta?: {
      providerSelected?: string;
      errorCode?: string;
      errorMessage?: string;
      finalEvent?: string;
    } | unknown,
  ) => Promise<void>;
}

export function startTrace(opts: {
  userId?: number | null;
  sessionId?: string | null;
  feature: string;
  operation: string;
  providerPrimary?: string;
}): AiTraceRecorder {
  const requestId = `tr_${crypto.randomBytes(8).toString("hex")}`;
  const startedAt = Date.now();
  const events: Array<{ at: string; event: string; data?: Record<string, unknown> }> = [
    { at: new Date().toISOString(), event: "started" },
  ];
  let fallbackTriggered = false;
  let fallbackProvider: string | null = null;
  let fallbackReason: string | null = null;

  const pushEvent = (name: string, data?: Record<string, unknown>) => {
    events.push({ at: new Date().toISOString(), event: name, ...(data ? { data } : {}) });
  };
  const setFallback = (provider: string, reason: string) => {
    fallbackTriggered = true;
    fallbackProvider = provider;
    fallbackReason = reason;
    pushEvent("fallback", { provider, reason });
  };

  return {
    requestId,
    event: pushEvent,
    addEvent: pushEvent,
    markFallback: setFallback,
    recordFallback: setFallback,
    async finish(finalStatus, meta) {
      const durationMs = Date.now() - startedAt;
      const metaObj =
        meta && typeof meta === "object" ? (meta as Record<string, unknown>) : null;
      const errMsg =
        meta instanceof Error
          ? meta.message
          : typeof metaObj?.errorMessage === "string"
            ? metaObj.errorMessage
            : typeof meta === "string"
              ? meta
              : null;
      const errCode = typeof metaObj?.errorCode === "string" ? metaObj.errorCode : null;
      const providerSelected =
        typeof metaObj?.providerSelected === "string"
          ? metaObj.providerSelected
          : fallbackTriggered
            ? fallbackProvider
            : opts.providerPrimary ?? "gemini";

      if (typeof metaObj?.finalEvent === "string") {
        pushEvent(metaObj.finalEvent);
      }

      try {
        await prisma.aiRequestTrace.create({
          data: {
            requestId,
            userId: opts.userId ?? null,
            sessionId: opts.sessionId ?? null,
            feature: opts.feature,
            operation: opts.operation,
            providerPrimary: opts.providerPrimary ?? "gemini",
            providerSelected,
            fallbackProvider,
            fallbackTriggered,
            fallbackReason,
            errorCode: errCode,
            errorMessage: errMsg,
            durationMs,
            finalStatus,
            events: events as unknown as object,
          },
        });
      } catch {
        /* tracing is best-effort */
      }
    },
  };
}
