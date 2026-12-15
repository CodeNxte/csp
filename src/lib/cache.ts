export const CACHE_TTL = {
  SHORT: 30_000,
  MEDIUM: 300_000,
  LONG: 1_800_000,
  CONTENT: 600_000,
  aptitude: 300_000,
  leaderboard: 60_000,
  daily: 300_000,
} as const;

const store = new Map<string, { value: unknown; expiresAt: number }>();

export async function getOrLoad<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const now = Date.now();
  const cached = store.get(key);
  if (cached && cached.expiresAt > now) {
    return cached.value as T;
  }
  const value = await loader();
  store.set(key, { value, expiresAt: now + ttlMs });
  return value;
}

export function invalidateContentCaches(prefix?: string) {
  if (!prefix) {
    store.clear();
    return;
  }
  for (const k of store.keys()) {
    if (k.startsWith(prefix)) store.delete(k);
  }
}
