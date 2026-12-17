import { NextResponse } from "next/server";

function serializeBigInt<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_k, v) => (typeof v === "bigint" ? Number(v) : v)),
  ) as T;
}

export function ok<T>(data: T, status = 200, messageOrMeta?: string | Record<string, unknown>) {
  const extra =
    typeof messageOrMeta === "string"
      ? { message: messageOrMeta }
      : messageOrMeta && typeof messageOrMeta === "object"
        ? messageOrMeta
        : {};
  return NextResponse.json(
    serializeBigInt({ success: true, data, ...extra }),
    { status },
  );
}

export function created<T>(data: T, messageOrMeta?: string | Record<string, unknown>) {
  return ok(data, 201, messageOrMeta);
}

export function fail(message: string, status = 400, errors?: unknown) {
  return NextResponse.json(
    {
      success: false,
      message,
      error: message,
      ...(errors !== undefined ? { errors } : {}),
    },
    { status },
  );
}

export function badRequest(message = "Bad request", errors?: unknown) {
  return fail(message, 400, errors);
}

export function unauthorized(message = "Authentication required") {
  return fail(message, 401);
}

export function forbidden(message = "Forbidden") {
  return fail(message, 403);
}

export function notFound(message = "Resource not found") {
  return fail(message, 404);
}

export function serverError(message = "Internal server error") {
  return fail(message, 500);
}

export function toIntId(raw: string | number | undefined | null): number | null {
  if (typeof raw === "number") return Number.isInteger(raw) && raw > 0 ? raw : null;
  if (typeof raw !== "string") return null;
  const parsed = Number(raw.trim());
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function prismaError(err: unknown, _context?: Record<string, unknown>) {
  const rec = err as { code?: string; message?: string } | null;
  if (rec?.code === "P2002") {
    return fail("A record with those unique details already exists.", 409);
  }
  if (rec?.code === "P2025") {
    return notFound("Requested record was not found.");
  }
  console.error("[API Error]", _context ?? "", err);
  return fail(
    process.env.NODE_ENV === "development" && rec?.message
      ? rec.message
      : "An unexpected database error occurred.",
    500,
  );
}
