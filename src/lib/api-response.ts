import { NextResponse } from "next/server";

export function ok<T>(
  data: T,
  metaOrStatus?: number | Record<string, unknown>,
  statusOrHeaders?: number | HeadersInit | Record<string, unknown>,
) {
  if (typeof metaOrStatus === "number") {
    return NextResponse.json(data, { status: metaOrStatus });
  }
  if (metaOrStatus && typeof metaOrStatus === "object") {
    const status = typeof statusOrHeaders === "number" ? statusOrHeaders : 200;
    return NextResponse.json({ data, meta: metaOrStatus }, { status });
  }
  return NextResponse.json(data, { status: 200 });
}

export function created<T>(data: T, _extra?: unknown) {
  return NextResponse.json(data, { status: 201 });
}

export function fail(message: string, status = 400, details?: unknown) {
  return NextResponse.json(
    details !== undefined ? { error: message, details } : { error: message },
    { status },
  );
}

export function badRequest(message = "Bad request", details?: unknown) {
  return fail(message, 400, details);
}

export function unauthorized(message = "Unauthorized") {
  return fail(message, 401);
}

export function forbidden(message = "Forbidden") {
  return fail(message, 403);
}

export function notFound(message = "Not found") {
  return fail(message, 404);
}

export function serverError(
  err?: unknown,
  fallbackOrCtx: string | Record<string, unknown> = "Internal server error",
  _extra?: unknown,
) {
  const fallback = typeof fallbackOrCtx === "string" ? fallbackOrCtx : "Internal server error";
  const message = err instanceof Error ? err.message : typeof err === "string" ? err : fallback;
  return fail(message || fallback, 500);
}

export function prismaError(
  err: unknown,
  fallbackOrCtx: string | Record<string, unknown> = "Database error",
  _extra?: unknown,
) {
  if (err && typeof err === "object" && "code" in err) {
    const code = String((err as { code?: string }).code);
    if (code === "P2002") return fail("Resource already exists", 409);
    if (code === "P2025") return fail("Record not found", 404);
  }
  return serverError(err, fallbackOrCtx);
}

export function toIntId(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const n = typeof raw === "number" ? raw : Number.parseInt(String(raw), 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}
