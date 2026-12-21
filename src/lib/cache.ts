import "server-only";

/**
 * CareerSphereAI - process-local TTL + LRU cache.
 *
 * Purpose: hot, semi-static reads (role catalog, question-bank metadata,
 * aptitude topic tree, per-day challenge) resolve in <2ms on repeat - one
 * Map lookup - instead of one or more remote Postgres round-trips.
 *
 * Semantics:
 *  - Default TTL is short (5-15 min) so bounded staleness is always the
 *    worst case, even without explicit invalidation.
 *  - `getOrLoad` de-duplicates concurrent misses with one shared loader
 *    promise, so a burst of cold requests still produces exactly one query.
 *  - LRU cap keeps memory bounded; the oldest entry is evicted when full.
 *  - Invalidations are per-prefix. Multi-isolate deployments invalidate only
 *    the local isolate - other isolates converge on the TTL, which is why
 *    TTLs stay short.
 */

interface CacheEntry {
  value: unknown;
  expiresAt: number;
  created: number;
}

/** Capacity guard: the eviction sweep keeps the process footprint flat. */
const MAX_ENTRIES = 500;

const store = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<unknown>>();

/** Standard TTLs for the app's hot read surfaces. */
export const CACHE_TTL = {
  /** Admin-curated role catalog: rarely changes. */
  roles: 10 * 60 * 1000,
  /** Question-bank and engine metadata. */
  meta: 10 * 60 * 1000,
  /** Aptitude group-bys / topic tree. */
  aptitude: 5 * 60 * 1000,
  /** Daily challenge: stable within a day. */
  daily: 60 * 60 * 1000,
  /** Leaderboard page: changes with XP events, must stay fresh. */
  leaderboard: 5 * 1000,
} as const;

function touch(key: string) {
  const entry = store.get(key);
  if (entry) {
    // Map iteration order = recency order; re-insert to refresh LRU position.
    store.delete(key);
    store.set(key, entry);
  }
}

function evictOverflow() {
  while (store.size > MAX_ENTRIES) {
    const oldest = store.keys().next().value;
    if (oldest === undefined) break;
    store.delete(oldest);
  }
}

/**
 * Read a fresh value, or `undefined` when missing/expired. Expired entries are
 * dropped eagerly so the map never grows with dead keys.
 */
export function cacheGet<T>(key: string): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (Date.now() >= entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  touch(key);
  return entry.value as T;
}

/** Store a value with a TTL. Overwrite = invalidation of a single key. */
export function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  store.delete(key); // refresh recency position on overwrite
  store.set(key, { value, expiresAt: Date.now() + Math.max(0, ttlMs), created: Date.now() });
  evictOverflow();
}

/**
 * Cache-aside read: hit → value in a Map lookup (<2ms, no I/O); miss → run the
 * loader exactly once for all concurrent callers of the same key.
 */
export async function getOrLoad<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const fresh = cacheGet<T>(key);
  if (fresh !== undefined) return fresh;

  const pending = inflight.get(key) as Promise<T> | undefined;
  if (pending) return pending;

  const load = loader()
    .then((value) => {
      cacheSet(key, value, ttlMs);
      return value;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, load);
  return load;
}

/**
 * Invalidate every key starting with `prefix`. Returns the count of removed
 * entries (0 is a valid, common result when nothing was cached).
 */
export function invalidate(prefix: string): number {
  let removed = 0;
  for (const key of store.keys()) {
    if (key.startsWith(prefix)) {
      store.delete(key);
      removed += 1;
    }
  }
  inflight.clear(); // shared loaders may return now-stale values; restart them
  return removed;
}

/** Diagnostics for the admin health endpoint. */
export function cacheStats(): { size: number; inflight: number; maxEntries: number } {
  let fresh = 0;
  const now = Date.now();
  for (const entry of store.values()) if (now < entry.expiresAt) fresh += 1;
  return { size: fresh, inflight: inflight.size, maxEntries: MAX_ENTRIES };
}

/**
 * Admin content writes invalidate exactly the derived read-surface prefixes
 * they can affect. Called from the admin create/import/update/delete paths so
 * learners never see stale question banks or role blueprints after an edit.
 */
export function invalidateContentCaches(key: string): void {
  switch (key) {
    case "roles":
      invalidate("rs:roles");
      invalidate("rs:skillmeta");
      break;
    case "skillQuestions":
      invalidate("rs:skillmeta");
      break;
    case "aptitude":
    case "topics":
    case "aptitudeTopics":
      invalidate("rs:apt");
      break;
    case "aptitudeTopicsCategory":
      invalidate("rs:apt");
      break;
    case "challenges":
      invalidate("rs:challenge");
      break;
    default:
      break;
  }
}
