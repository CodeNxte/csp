import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { env } from "@/lib/env";

export interface SessionUser {
  id: number;
  userId?: number;
  email: string;
  name?: string;
  role: string;
  plan?: string;
  planId?: string;
  [key: string]: unknown;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function isAdminRole(role?: string | null): boolean {
  const r = String(role ?? "").toLowerCase();
  return r === "admin" || r === "super_admin" || r === "superadmin" || r === "moderator";
}

export function isFullAdmin(role?: string | null): boolean {
  const r = String(role ?? "").toLowerCase();
  return r === "admin" || r === "super_admin" || r === "superadmin";
}

export async function createSession(user: {
  id: number;
  email: string;
  role?: string | null;
  name?: string | null;
  planId?: string | null;
  [key: string]: unknown;
}) {
  const payload: SessionUser = {
    id: user.id,
    userId: user.id,
    email: user.email,
    name: user.name ?? undefined,
    role: user.role ?? "user",
    planId: user.planId ?? undefined,
  };
  const accessToken = jwt.sign(payload, env.JWT_SECRET, { expiresIn: "7d" });
  const refreshToken = jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: "30d" });
  return { accessToken, refreshToken, user: payload };
}

export async function rotateRefreshToken(token: string) {
  try {
    const decoded = jwt.verify(token, env.JWT_REFRESH_SECRET) as SessionUser;
    return createSession(decoded);
  } catch {
    return null;
  }
}

export async function getSessionUser<T = SessionUser>(_req?: Request, _opts?: unknown): Promise<T | null> {
  try {
    const store = await cookies();
    const token = store.get("cs_access_token")?.value ?? store.get("accessToken")?.value;
    if (!token) return null;
    const decoded = jwt.verify(token, env.JWT_SECRET) as SessionUser;
    return { ...decoded, userId: decoded.id } as unknown as T;
  } catch {
    return null;
  }
}
