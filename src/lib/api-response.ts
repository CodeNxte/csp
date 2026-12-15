import { NextResponse } from "next/server";
import { logApplicationError } from "./error-log";

/**
 * Standardized API envelope - TypeScript port of server/src/utils/response.js.
 * IDENTICAL wire format: { success, data, message?, errors?, pagination?, ...extra }
 * so the existing frontend services keep working without changes.
 */
export function ok<T>(data: T | null = null, status = 200, extra?: Record<string, unknown>) {
  return NextResponse.json({ success: true, data, ...extra }, { status });
}

export function created<T>(data: T | null = null, extra?: Record<string, unknown>) {
  return NextResponse.json({ success: true, data, ...extra }, { status: 201 });
}

export function fail(message = "An error occurred", status = 400, errors?: unknown) {
  const body: Record<string, unknown> = { success: false, message };
  if (errors !== undefined) body.errors = errors;
  return NextResponse.json(body, { status });
}

export const badRequest = (message = "Bad request", errors?: unknown) => fail(message, 400, errors);
export const notFound = (message = "Resource not found") => fail(message, 404);
export const unauthorized = (message = "Unauthorized") => fail(message, 401);
export const forbidden = (message = "Forbidden", extra?: Record<string, unknown>) =>
  NextResponse.json({ success: false, message, ...extra }, { status: 403 });
export const serverError = (message = "Internal server error") => fail(message, 500);

/**
 * Prisma unique-violation (P2002) / not-found (P2025) mapped like the Express errorHandler.
 *
 * P2002/P2025 are *expected* client errors and are intentionally not logged. Any
 * other error is unexpected, so it is recorded in the in-app error log (surfaced by
 * the admin Error Logs panel at /api/admin/error-logs) as well as the console.
 *
 * `context` is optional: call sites that can cheaply name the route may pass it,
 * otherwise the entry records `route`/`method` as "unknown".
 */
export function prismaError(
  e: unknown,
  context?: { route?: string; method?: string; userId?: number | null },
) {
  const err = e as { code?: string; meta?: { target?: string[] } };
  if (err?.code === "P2002") {
    return fail(`Already exists: ${(err.meta?.target ?? []).join(", ")}`, 409);
  }
  if (err?.code === "P2025") {
    return notFound("Resource not found");
  }
  logApplicationError({
    errorCode: err?.code || "UNEXPECTED_ERROR",
    userId: context?.userId ?? null,
    route: context?.route,
    method: context?.method,
    error: e,
    category: "api",
  });
  console.error("[api]", e);
  return serverError();
}

/** Parse Int PKs (v2 schema: all PKs Int autoincrement). Mirrors coerceIds middleware. */
export function toIntId(value: string | number | null | undefined): number | null {
  if (value === null || value === undefined) return null;
  const n = typeof value === "number" ? value : /^\d+$/.test(value) ? parseInt(value, 10) : NaN;
  return Number.isSafeInteger(n) ? (n as number) : null;
}
