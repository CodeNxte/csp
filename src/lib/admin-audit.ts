import "server-only";

import { prisma } from "@/server/db";

/**
 * Admin audit logging - one shared writer for every privileged mutation.
 *
 * The content CRUD routes already wrote audit rows inline; this helper exists
 * so the remaining sensitive surfaces (user role/plan/suspension changes,
 * user deletion, DB-explorer writes, AI prompts, broadcasts) record the same
 * before/after evidence instead of leaving security-relevant changes
 * unlogged.
 *
 * Best-effort by design: an audit failure must never roll back or fail the
 * operation it describes, but the error is reported to the caller through the
 * boolean return so routes can surface it in their response when useful.
 */
export interface AdminAuditInput {
  /**
   * The acting admin (a `SessionUser`-shaped object is enough). `id` is absent
   * or null for the scheduled-drain system actor, which owns no user row; the
   * `audit_logs.adminId` column is nullable, so such a row is written with a
   * null actor instead of being skipped.
   */
  actor: { id?: number | null; email: string; role: string };
  /** Short imperative description, e.g. "Updated user role". */
  action: string;
  /** Coarse area, e.g. "users", "db-explorer", "prompts", "broadcast". */
  target: string;
  /** Optional entity name + id for precise lookup. */
  entity?: string | null;
  entityId?: string | number | null;
  /** JSON-serializable snapshots; stored null when absent. */
  before?: unknown;
  after?: unknown;
  /** Request used only to read the client IP from forwarded headers. */
  req?: Request;
  severity?: "info" | "warning" | "critical";
}

function clientIp(req?: Request): string | null {
  if (!req) return null;
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return (req.headers.get("x-real-ip") ?? "").slice(0, 64) || null;
}

export async function writeAdminAudit(input: AdminAuditInput): Promise<boolean> {
  try {
    await prisma.auditLog.create({
      data: {
        adminId: input.actor.id ?? null,
        adminName: input.actor.email,
        action: input.action,
        target: input.target,
        entity: input.entity ?? null,
        entityId: input.entityId != null ? String(input.entityId) : null,
        beforeData: (input.before ?? undefined) as object | undefined,
        afterData: (input.after ?? undefined) as object | undefined,
        ipAddress: clientIp(input.req),
        severity: input.severity ?? "info",
      },
    });
    return true;
  } catch (e) {
    console.error("[audit] failed to record admin action", input.action, (e as Error).message);
    return false;
  }
}
