import "server-only";

/**
 * Structured logging for the admin content import pipeline.
 *
 * Emits JSON lines with a consistent shape so they can be shipped to a log
 * aggregation pipeline, correlated by requestId, and queried by stage.
 *
 * SECURITY: never logs passwords, JWT tokens, cookies, secrets, database
 * credentials, or private user data beyond the admin email (which is already
 * visible in the audit log for the same action).
 */

type ImportLogEntry = {
  level: "info" | "warn" | "error";
  event: string;
  requestId: string;
  idempotencyKey: string;
  collection: string;
  adminId: string | number;
  timestamp: string;
  [key: string]: unknown;
};

const SENSITIVE_FIELDS = new Set([
  "password", "passwordHash", "token", "refreshToken", "accessToken",
  "jwt", "authorization", "cookie", "cookies", "apiKey", "secret",
  "apiToken", "database", "dbPassword",
]);

/** Strip known-sensitive fields from row data before logging. */
function redact(obj: unknown): unknown {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(redact);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
    if (SENSITIVE_FIELDS.has(k.toLowerCase())) {
      out[k] = "[REDACTED]";
    } else {
      out[k] = redact(v);
    }
  }
  return out;
}

export function logImportEvent(
  event: "IMPORT_STARTED" | "IMPORT_VALIDATION" | "IMPORT_PROCESSING" | "IMPORT_COMPLETED" | "IMPORT_FAILED",
  fields: {
    requestId: string;
    idempotencyKey?: string;
    collection: string;
    adminId: string | number;
    adminEmail?: string;
    rowCount?: number;
    replace?: boolean;
    total?: number;
    inserted?: number;
    skipped?: number;
    failed?: number;
    error?: string;
    status?: number;
  },
) {
  const entry: ImportLogEntry = {
    level: event === "IMPORT_FAILED" ? "error" : event === "IMPORT_COMPLETED" && (fields.failed ?? 0) > 0 ? "warn" : "info",
    event,
    requestId: fields.requestId,
    idempotencyKey: fields.idempotencyKey || "",
    collection: fields.collection,
    adminId: fields.adminId,
    timestamp: new Date().toISOString(),
  };

  // Copy allowed fields only (no raw rows/tokens)
  for (const k of ["rowCount", "replace", "total", "inserted", "skipped", "failed", "error", "status", "adminEmail"]) {
    if (fields[k as keyof typeof fields] !== undefined) {
      entry[k] = fields[k as keyof typeof fields];
    }
  }

  const line = JSON.stringify(entry);
  if (entry.level === "error") {
    console.error(`[IMPORT] ${line}`);
  } else if (entry.level === "warn") {
    console.warn(`[IMPORT] ${line}`);
  } else {
    console.log(`[IMPORT] ${line}`);
  }
}

export const importLogger = { logImportEvent, redact };
export default importLogger;
