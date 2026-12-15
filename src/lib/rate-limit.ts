import { NextResponse } from "next/server";

export interface RateLimitResult {
  allowed: boolean;
  ok: boolean;
  remaining: number;
  resetAt: number;
  response: NextResponse;
}

const buckets = new Map<string, { count: number; resetAt: number }>();

function checkLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.resetAt <= now) {
    const resetAt = now + windowMs;
    buckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      ok: true,
      remaining: Math.max(0, limit - 1),
      resetAt,
      response: NextResponse.json({ error: "Too many requests" }, { status: 429 }),
    };
  }
  entry.count += 1;
  return {
    allowed: true,
    ok: true,
    remaining: Math.max(0, limit - entry.count),
    resetAt: entry.resetAt,
    response: NextResponse.json({ error: "Too many requests" }, { status: 429 }),
  };
}

function makeBucket(prefix: string, limit: number, windowMs = 60_000) {
  return (_req: unknown, userId?: string | number | null): RateLimitResult =>
    checkLimit(`${prefix}:${userId ?? "anon"}`, limit, windowMs);
}

export const rateLimit = Object.assign(
  (key: string, limit = 60, windowMs = 60_000): RateLimitResult => checkLimit(key, limit, windowMs),
  {
    general: makeBucket("general", 120),
    ai: makeBucket("ai", 40),
    auth: makeBucket("auth", 30),
    otp: makeBucket("otp", 15),
    upload: makeBucket("upload", 20),
    strict: makeBucket("strict", 10),
  },
);
