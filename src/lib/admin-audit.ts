import { prisma } from "@/lib/db";

export async function writeAdminAudit(input: {
  actor: { id?: number | null; email?: string | null; name?: string | null; role?: string | null };
  action: string;
  target?: string | null;
  entity?: string | null;
  entityId?: string | number | null;
  before?: unknown;
  after?: unknown;
  severity?: "info" | "warning" | "critical";
  req?: Request;
}) {
  try {
    const ip =
      input.req?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      input.req?.headers.get("x-real-ip") ||
      null;

    await prisma.auditLog.create({
      data: {
        adminId: input.actor.id ?? null,
        adminName: input.actor.name || input.actor.email || "Admin",
        action: input.action,
        target: input.target ?? null,
        entity: input.entity ?? null,
        entityId: input.entityId != null ? String(input.entityId) : null,
        beforeData: input.before ? (input.before as object) : undefined,
        afterData: input.after ? (input.after as object) : undefined,
        ipAddress: ip,
        severity: input.severity ?? "info",
      },
    });
  } catch {
    /* best-effort audit write */
  }
}
