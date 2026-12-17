export const CACHE_TTL = {
  leaderboard: 5_000,
  aptitude: 60_000,
  roles: 60_000,
  skills: 60_000,
  content: 60_000,
  daily: 60_000,
} as const;

interface Entry<T> {
  value: T;
  expiresAt: number;
}

const g = globalThis as unknown as { __csCache?: Map<string, Entry<unknown>> };
const store = g.__csCache ?? (g.__csCache = new Map<string, Entry<unknown>>());

export async function getOrLoad<T>(
  key: string,
  ttlMs: number,
  loader: () => Promise<T>,
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key);
  if (hit && hit.expiresAt > now) {
    return hit.value as T;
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
