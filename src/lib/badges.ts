/**
 * The subset of a Prisma client/transaction these helpers need. Kept minimal
 * and structural so both `PrismaClient` and a transaction client satisfy it.
 */
export type BadgeUnlockDelegate = {
  badgeUnlock: {
    findMany: (args: {
      where: { userId: number };
      select: { badgeId: true };
      orderBy: { unlockedAt: "desc" };
    }) => Promise<Array<{ badgeId: string }>>;
    create: (args: {
      data: { userId: number; badgeId: string; source: string };
    }) => Promise<{ badgeId: string }>;
  };
};

/** Unlocked badge ids for a user, newest first. */
export async function unlockedBadgeIds(client: BadgeUnlockDelegate, userId: number): Promise<string[]> {
  const rows = await client.badgeUnlock.findMany({
    where: { userId },
    select: { badgeId: true },
    orderBy: { unlockedAt: "desc" },
  });
  return rows.map((r) => r.badgeId);
}

/**
 * Unlock badges for a user, skipping ones already held. Returns only the ids
 * this call actually unlocked, so the caller can award XP/notifications for
 * exactly those.
 *
 * Rows are inserted one by one rather than via `createMany(skipDuplicates)`,
 * which cannot report which rows survived a concurrent insert - with
 * `skipDuplicates` two racing evaluations would both return the same badge id
 * and duplicate the "New Achievement" notification. A unique violation here
 * is an expected loss-of-race, not a failure: pass a non-transaction client.
 */
export async function unlockBadges(
  client: BadgeUnlockDelegate,
  userId: number,
  badgeIds: string[],
  source = "automatic",
): Promise<string[]> {
  const wanted = [...new Set(badgeIds)];
  if (wanted.length === 0) return [];
  const existing = new Set(await unlockedBadgeIds(client, userId));
  const fresh = wanted.filter((id) => !existing.has(id));
  if (fresh.length === 0) return [];
  const created: string[] = [];
  // Bounded by the badge catalog size (13) - sequential inserts are fine.
  for (const badgeId of fresh) {
    try {
      await client.badgeUnlock.create({ data: { userId, badgeId, source } });
      created.push(badgeId);
    } catch (e) {
      if (!isUniqueViolation(e)) throw e;
      // A concurrent evaluation unlocked this badge first; skip it.
    }
  }
  return created;
}

/** True when the error is a Prisma unique-constraint violation (P2002). */
function isUniqueViolation(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: unknown }).code === "P2002";
}

/** Ledger key that makes a badge's XP award exactly-once. */
export function badgeXpKey(userId: number, badgeId: string): string {
  return `badge:${userId}:${badgeId}`;
}
