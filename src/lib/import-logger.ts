import { writeAdminAudit } from "@/lib/admin-audit";

export async function logImportEvent(
  eventOrOpts:
    | string
    | {
        adminId?: number | null;
        collection: string;
        imported?: number;
        skipped?: number;
      },
  details?: Record<string, unknown>,
) {
  if (typeof eventOrOpts === "string") {
    const adminId = typeof details?.adminId === "number" ? details.adminId : null;
    const collection = String(details?.collection ?? "content");
    await writeAdminAudit({
      actor: { id: adminId },
      action: `${eventOrOpts}:${collection}`,
      target: collection,
      after: details ?? {},
    });
    return;
  }

  await writeAdminAudit({
    actor: { id: eventOrOpts.adminId ?? null },
    action: `import:${eventOrOpts.collection}`,
    target: eventOrOpts.collection,
    after: {
      imported: eventOrOpts.imported ?? 0,
      skipped: eventOrOpts.skipped ?? 0,
    },
  });
}
