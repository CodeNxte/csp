import "server-only";
import { env } from "./env";

/**
 * In-memory sliding-window rate limiter (per-process).
 * Same policies as server/src/middleware/rateLimit.js:
 * general 600/15m, auth 20/15m, OTP 5/10m, AI 100/15m.
 * For multi-instance production, swap with Upstash Redis.
 *
 * Hardening notes:
 * - `x-forwarded-for` is attacker-controlled, so auth/OTP buckets ALSO key on
 *   the target identifier (email) - rotating IPs alone no longer resets them.
 * - Buckets are evicted (expired first, then oldest) past MAX_BUCKETS so the
 *   map cannot grow without bound.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 20000;

function sweep(now: number): void {
  if (buckets.size <= MAX_BUCKETS) return;
  for (const [k, b] of buckets) {
    if (b.resetAt <= now) buckets.delete(k);
    if (buckets.size <= MAX_BUCKETS) return;
  }
  if (buckets.size > MAX_BUCKETS) {
    const oldest = [...buckets.entries()].sort((a, b) => a[1].resetAt - b[1].resetAt);
    for (let i = 0; i < oldest.length - MAX_BUCKETS; i++) buckets.delete(oldest[i][0]);
  }
}

function hit(key: string, max: number, windowMs: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  sweep(now);
  const b = buckets.get(key);
  if (!b || b.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSec: 0 };
  }
  if (b.count >= max) {
    return { allowed: false, retryAfterSec: Math.ceil((b.resetAt - now) / 1000) };
  }
  b.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim().slice(0, 64);
  return (req.headers.get("x-real-ip") ?? "unknown").slice(0, 64);
}

/** Composite key: IP plus an optional stable identifier (e.g. normalized email). */
function scopedIp(req: Request, id?: string | number | null): string {
  const ip = clientIp(req);
  const clean = typeof id === "string" ? id.trim().toLowerCase().slice(0, 255) : id;
  return clean ? `${ip}|${clean}` : ip;
}

export const rateLimit = {
  general: (req: Request, userId?: number) =>
    hit(`g:${userId ?? clientIp(req)}`, env.rateLimit.max, env.rateLimit.windowMs),
  auth: (req: Request, id?: string | number | null) => hit(`a:${scopedIp(req, id)}`, env.rateLimit.authMax, 15 * 60 * 1000),
  otp: (req: Request, id?: string | null) => hit(`o:${scopedIp(req, id)}`, env.rateLimit.otpMax, 10 * 60 * 1000),
  ai: (req: Request, userId?: number) =>
    hit(`ai:${userId ?? clientIp(req)}`, env.rateLimit.aiMax, env.rateLimit.aiWindowMs),
  telemetry: (req: Request, userId?: number) =>
    hit(`t:${userId ?? clientIp(req)}`, 240, 60 * 1000),
};
