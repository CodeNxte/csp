import "server-only";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "@/server/db";
import { env } from "@/lib/env";
import { isDatabaseConfigured } from "@/server/db/database-config";

export interface SessionUser {
  id: number;
  email: string;
  role: string;
  planId: string;
  name?: string;
  username?: string;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hashed: string): Promise<boolean> {
  if (!hashed) return false;
  return bcrypt.compare(plain, hashed);
}

export function isAdminRole(role: string | undefined | null): boolean {
  return role === "admin" || role === "super_admin" || role === "content_admin";
}

export function isFullAdmin(role: string | undefined | null): boolean {
  return role === "admin" || role === "super_admin";
}

export async function createSession(user: {
  id: number;
  email: string;
  role: string;
  planId: string;
}) {
  const accessToken = jwt.sign(
    { sub: user.id, email: user.email, role: user.role, planId: user.planId },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn as jwt.SignOptions["expiresIn"] },
  );
  const refreshRaw = crypto.randomBytes(40).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(refreshRaw).digest("hex");
  await prisma.refreshToken
    .create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 7 * 86400_000),
      },
    })
    .catch(() => {});

  return { accessToken, refreshToken: refreshRaw };
}

export async function rotateRefreshToken(rawToken: string) {
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const row = await prisma.refreshToken.findFirst({ where: { tokenHash } });
  if (!row || new Date(row.expiresAt) < new Date()) return null;
  const user = await prisma.user.findUnique({ where: { id: row.userId } });
  if (!user || user.suspended) return null;
  if (user.banned) {
    return { accessToken: "", refreshToken: "", user };
  }
  await prisma.refreshToken.deleteMany({ where: { id: row.id } }).catch(() => {});
  const tokens = await createSession({
    id: user.id,
    email: user.email,
    role: user.role,
    planId: user.planId,
  });
  return { ...tokens, user };
}

function parseCookies(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    try {
      out[k] = decodeURIComponent(v);
    } catch {
      out[k] = v;
    }
  }
  return out;
}

export async function getSessionUser<T = SessionUser & Record<string, unknown>>(
  req: Request,
  options?: { include?: Record<string, unknown> },
): Promise<T | null> {
  const cookies = parseCookies(req.headers.get("cookie"));
  const authHeader = req.headers.get("authorization");
  const bearer = authHeader?.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;
  const token = bearer || cookies.token || cookies.cs_token;

  let userId: number | null = null;
  if (token) {
    try {
      const payload = jwt.verify(token, env.jwt.secret) as { sub?: number | string };
      const sub = Number(payload.sub);
      if (Number.isInteger(sub) && sub > 0) userId = sub;
    } catch {
      userId = null;
    }
  }

  // In local preview mode without PostgreSQL, default to the Demo Candidate
  // unless the user explicitly signed out (`cs_logged_out=1`).
  if (!userId && !isDatabaseConfigured() && cookies.cs_logged_out !== "1") {
    userId = cookies.cs_demo_role === "admin" ? 2 : 1;
  }

  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    ...(options?.include ? { include: options.include as never } : {}),
  });
  if (!user || user.banned || user.suspended) return null;
  return user as unknown as T;
}
