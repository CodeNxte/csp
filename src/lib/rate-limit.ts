interface Bucket {
  count: number;
  resetAt: number;
}

const g = globalThis as unknown as { __csRateLimit?: Map<string, Bucket> };
const buckets = g.__csRateLimit ?? (g.__csRateLimit = new Map<string, Bucket>());

function checkLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: Math.max(0, max - 1), resetAt: now + windowMs };
  }
  if (existing.count >= max) {
    return { allowed: false, remaining: 0, resetAt: existing.resetAt };
  }
  existing.count += 1;
  return { allowed: true, remaining: Math.max(0, max - existing.count), resetAt: existing.resetAt };
}

function getIp(req: Request): string {
  return (
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "127.0.0.1"
  );
}

export const rateLimit = {
  general(req: Request, userId?: number | string) {
    const id = userId !== undefined ? `u:${userId}` : `ip:${getIp(req)}`;
    return checkLimit(`gen:${id}`, 240, 60_000);
  },
  auth(req: Request, key?: string | number) {
    const id = `${getIp(req)}:${key !== undefined ? String(key) : "anon"}`;
    return checkLimit(`auth:${id}`, 30, 60_000);
  },
  ai(req: Request, userId?: number | string) {
    const id = userId !== undefined ? `u:${userId}` : `ip:${getIp(req)}`;
    return checkLimit(`ai:${id}`, 60, 60_000);
  },
  otp(req: Request, email: string) {
    return checkLimit(`otp:${getIp(req)}:${email.toLowerCase()}`, 12, 60_000);
  },
  signup(req: Request) {
    return checkLimit(`signup:${getIp(req)}`, 20, 60_000);
  },
  telemetry(req: Request, userId?: number | string) {
    const id = userId !== undefined ? `u:${userId}` : `ip:${getIp(req)}`;
    return checkLimit(`telemetry:${id}`, 120, 60_000);
  },
};
