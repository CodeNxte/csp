import "server-only";

/**
 * In-process application error log. This intentionally mirrors the legacy
 * server's bounded in-memory buffer; it is cleared on process restart and is
 * not a replacement for external observability.
 */
export type ErrorLogEntry = {
  id: string;
  errorCode: string;
  userId: number | null;
  route: string;
  method: string;
  error: string;
  category: string;
  timestamp: string;
};

const logs: ErrorLogEntry[] = [];
const MAX_LOGS = 500;

export function logApplicationError(input: {
  errorCode: string;
  userId?: number | null;
  route?: string;
  method?: string;
  error: unknown;
  category?: string;
}) {
  const entry: ErrorLogEntry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    errorCode: input.errorCode,
    userId: input.userId ?? null,
    route: input.route || "unknown",
    method: input.method || "unknown",
    error: String(input.error).slice(0, 500),
    category: input.category || "general",
    timestamp: new Date().toISOString(),
  };
  logs.unshift(entry);
  if (logs.length > MAX_LOGS) logs.length = MAX_LOGS;
  return entry;
}

export function getErrorLogs({ limit = 50, offset = 0, category }: { limit?: number; offset?: number; category?: string } = {}) {
  const filtered = category ? logs.filter((entry) => entry.category === category) : logs;
  const safeOffset = Math.max(0, Number(offset) || 0);
  const safeLimit = Math.min(500, Math.max(1, Number(limit) || 50));
  return { logs: filtered.slice(safeOffset, safeOffset + safeLimit), total: filtered.length };
}

export function clearErrorLogs() {
  logs.length = 0;
}
