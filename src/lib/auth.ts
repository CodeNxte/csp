import "server-only";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import { prisma } from "./db";
import { env } from "./env";
import type { Prisma } from "@prisma/client";

/**
 * Auth core - TypeScript port of server/src/utils/jwt.js + middleware/auth.js.
 * Behavior preserved: short-lived access JWT + hashed rotating refresh tokens,
 * Bearer header first, httpOnly cookie fallback (Next.js addition).
 */
export interface TokenPayload {
  userId: number;
  email: string;
  role: string;
  planId: string;
}

export interface SessionUser {
  id: number;
  email: string;
  name: string;
  username: string;
  role: string;
  planId: string;
  verified: boolean;
  suspended: boolean;
  banned: boolean;
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateAccessToken(user: { id: number; email: string; role: string; planId: string }): string {
  const payload: TokenPayload = {
    userId: Number(user.id),
    email: user.email,
    role: user.role,
    planId: user.planId,
  };
  return jwt.sign(payload, env.jwt.secret, { expiresIn: env.jwt.expiresIn } as jwt.SignOptions);
}

export function generateRefreshToken(userId: number): { token: string; tokenHash: string } {
  const token = jwt.sign(
    { userId: Number(userId), jti: crypto.randomUUID() },
    env.jwt.secret,
    { expiresIn: env.jwt.refreshExpiresIn } as jwt.SignOptions,
  );
  return { token, tokenHash: hashToken(token) };
}

export async function createSession(user: { id: number; email: string; role: string; planId: string }) {
  const accessToken = generateAccessToken(user);
  const { token: refreshToken, tokenHash } = generateRefreshToken(user.id);
  const decoded = jwt.decode(refreshToken) as { exp?: number } | null;
  await prisma.refreshToken.create({
    data: {
      userId: Number(user.id),
      tokenHash,
      expiresAt: new Date((decoded?.exp ?? Date.now() / 1000 + 7 * 86400) * 1000),
    },
  });
  return { accessToken, refreshToken };
}

function bearerFrom(req: Request): string | null {
  const h = req.headers.get("authorization");
  if (h?.startsWith("Bearer ")) return h.slice(7);
  const cookie = req.headers.get("cookie") ?? "";
  const m = cookie.match(/(?:^|;\s*)token=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : null;
}

export async function getSessionUser<T = SessionUser>(
  req: Request,
  options?: { include?: Prisma.UserInclude }
): Promise<(SessionUser & T) | null> {
  const token = bearerFrom(req);
  if (!token) return null;
  let payload: TokenPayload;
  try {
    payload = jwt.verify(token, env.jwt.secret) as TokenPayload;
  } catch {
    return null;
  }
  const userId = Number(payload.userId);
  if (!Number.isSafeInteger(userId)) return null;
  const user = await prisma.user.findUnique({
    where: { id: userId },
    ...(options?.include ? { include: options.include } : {}),
  });
  if (!user || user.suspended || user.banned) return null;
  return {
    ...user,
    id: user.id,
    email: user.email,
    name: user.name,
    username: user.username,
    role: user.role,
    planId: user.planId,
    verified: user.verified,
    suspended: user.suspended,
    banned: user.banned,
  } as unknown as SessionUser & T;
}

/** Rotate refresh token - create-new-then-delete-old by id in one txn (no placeholder rows, race-safe). */
export async function rotateRefreshToken(oldToken: string) {
  let payload: { userId: number };
  try {
    payload = jwt.verify(oldToken, env.jwt.secret) as { userId: number };
  } catch {
    return null;
  }
  const userId = Number(payload.userId);
  if (!Number.isSafeInteger(userId)) return null;
  const row = await prisma.refreshToken.findUnique({ where: { tokenHash: hashToken(oldToken) } });
  if (!row || row.expiresAt < new Date()) return null;
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user || user.suspended || user.banned) return null;
  const { token: refreshToken, tokenHash } = generateRefreshToken(userId);
  const decoded = jwt.decode(refreshToken) as { exp?: number } | null;
  // Consume the old row by (id + hash): a concurrent refresh racing the same
  // token deletes zero rows and fails closed - strictly single-use rotation.
  const created = await prisma.$transaction(async (tx) => {
    const claimed = await tx.refreshToken.deleteMany({ where: { id: row.id, tokenHash: hashToken(oldToken) } });
    if (claimed.count === 0) return null;
    return tx.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: new Date((decoded?.exp ?? Date.now() / 1000 + 7 * 86400) * 1000),
      },
    });
  });
  if (!created) return null;
  const accessToken = generateAccessToken({
    id: user.id,
    email: user.email,
    role: user.role,
    planId: user.planId,
  });
  return { accessToken, refreshToken, user };
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export const isAdminRole = (role?: string): boolean =>
  role === "admin" || role === "super_admin" || role === "content_admin";

export const isFullAdmin = (role?: string): boolean => role === "admin" || role === "super_admin";
