export interface ErrorLogEntry {
  id: number;
  level: string;
  source: string;
  category?: string;
  errorCode?: string;
  message: string;
  stack?: string;
  createdAt: string;
}

const g = globalThis as unknown as { __csErrLogs?: ErrorLogEntry[] };
const logs = g.__csErrLogs ?? (g.__csErrLogs = []);

export async function logApplicationError(
  sourceOrPayload:
    | string
    | {
        errorCode?: string;
        route?: string;
        method?: string;
        error?: unknown;
        category?: string;
      },
  error?: unknown,
  level = "error",
) {
  const err = typeof sourceOrPayload === "string" ? error : sourceOrPayload.error;
  const source =
    typeof sourceOrPayload === "string"
      ? sourceOrPayload
      : `${sourceOrPayload.method || "REQ"} ${sourceOrPayload.route || "unknown"}`;
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const stack = err instanceof Error ? err.stack : undefined;
  logs.unshift({
    id: logs.length + 1,
    level,
    source,
    category: typeof sourceOrPayload === "string" ? undefined : sourceOrPayload.category,
    errorCode: typeof sourceOrPayload === "string" ? undefined : sourceOrPayload.errorCode,
    message: msg,
    stack,
    createdAt: new Date().toISOString(),
  });
  if (logs.length > 200) logs.length = 200;
}

export async function getErrorLogs(
  opts: number | { limit?: number; offset?: number; category?: string } = 50,
) {
  if (typeof opts === "number") {
    return logs.slice(0, opts);
  }
  const offset = opts.offset ?? 0;
  const limit = opts.limit ?? 50;
  const filtered = opts.category
    ? logs.filter((l) => l.category === opts.category || l.source.includes(opts.category!))
    : logs;
  return {
    items: filtered.slice(offset, offset + limit),
    total: filtered.length,
  };
}

export async function clearErrorLogs() {
  logs.length = 0;
}
