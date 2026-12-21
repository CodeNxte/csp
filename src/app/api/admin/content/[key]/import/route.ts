import { prisma } from "@/server/db";
import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { importRows, isKey, type AnyRec } from "@/lib/admin-content";
import { invalidateContentCaches } from "@/lib/cache";
import { logImportEvent } from "@/lib/import-logger";
import { validateFeedingRows } from "@/lib/validations/admin-data-feeding";
import { parseJsonOrCsv } from "@/lib/csv-parser";

type Ctx = { params: Promise<{ key: string }> };

/** POST /api/admin/content/:key/import - bulk create rows from JSON or CSV with Zod validation. */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const key = (await ctx.params).key;
  if (!isKey(key)) return notFound("Unknown content collection");
  const body = ((await req.json().catch(() => ({}))) || {}) as {
    data?: unknown;
    rawText?: string;
    format?: "json" | "csv";
    replace?: boolean;
    requestId?: string;
    idempotencyKey?: string;
  };

  let rawRows: unknown[] = [];
  if (Array.isArray(body.data)) {
    rawRows = body.data;
  } else if (typeof body.rawText === "string" && body.rawText.trim()) {
    try {
      rawRows = parseJsonOrCsv(body.rawText, key);
    } catch (err) {
      return fail((err as Error).message || "Failed to parse input data", 400);
    }
  }

  if (rawRows.length === 0) return fail("No records provided to import", 400);
  if (rawRows.length > 20000) return fail("Dataset too large (max 20000 rows)", 400);

  // Strict Zod validation
  const validation = validateFeedingRows(key, rawRows);
  if (!validation.valid && validation.validCount === 0) {
    return fail(
      `Validation failed for all records: ${validation.errors[0]?.message || "Invalid schema"}`,
      400,
      {
        total: validation.total,
        errorCount: validation.errorCount,
        validationErrors: validation.errors,
      }
    );
  }

  const rowsToImport = (validation.validatedRows.length > 0 ? validation.validatedRows : rawRows) as AnyRec[];

  const requestId = body.requestId || body.idempotencyKey || `import-${key}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const idempotencyKey = `import:${key}:${requestId}`;

  // Idempotency guard: if the same import request is submitted again
  // (e.g. double-click), return the cached result instead of re-inserting.
  const cached = await prisma.auditLog.findFirst({
    where: {
      action: { startsWith: `IMPORT_COMPLETED:${idempotencyKey}` },
      adminId: session.id,
      createdAt: { gte: new Date(Date.now() - 5 * 60 * 1000) },
    },
    orderBy: { createdAt: "desc" },
  });
  if (cached) {
    try {
      const afterData = (cached.afterData as Record<string, unknown> | null) || {};
      if (afterData.result) {
        return ok(afterData.result);
      }
    } catch { /* ignore */ }
  }

  logImportEvent("IMPORT_STARTED", {
    requestId,
    idempotencyKey,
    collection: key,
    adminId: session.id,
    adminEmail: session.email,
    rowCount: rowsToImport.length,
    replace: !!body.replace,
  });

  try {
    const result = await importRows(key, rowsToImport, { replace: !!body.replace });
    invalidateContentCaches(key);
    const created = result.added;
    const skipped = result.skipped;
    const preValidationFailures = validation.errorCount;
    const failed = result.failed + preValidationFailures;
    const total = rawRows.length;
    const combinedValidationErrors = [
      ...validation.errors,
      ...(result.validationErrors || []),
    ].slice(0, 100);

    await prisma.auditLog.create({
      data: {
        adminId: session.id,
        adminName: session.email,
        action: `IMPORT_COMPLETED:${idempotencyKey}`,
        target: `content/${key}`,
        severity: "warning",
        afterData: {
          result: {
            total,
            inserted: created,
            skipped,
            failed,
            created,
            added: created,
          },
          requestId,
          idempotencyKey,
        },
      },
    });

    logImportEvent("IMPORT_COMPLETED", {
      requestId,
      idempotencyKey,
      collection: key,
      adminId: session.id,
      total,
      inserted: created,
      skipped,
      failed,
    });

    return ok({
      total,
      inserted: created,
      created,
      added: created,
      skipped,
      failed,
      validationErrors: combinedValidationErrors,
      failures: result.failures,
    });
  } catch (e) {
    const err = e as Error & { status?: number };

    logImportEvent("IMPORT_FAILED", {
      requestId,
      idempotencyKey,
      collection: key,
      adminId: session.id,
      error: err.message,
      status: err.status || 400,
    });

    return fail(err.message || "Import failed", err.status || 400);
  }
}
