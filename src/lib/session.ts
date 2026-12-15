import "server-only";
import { NextResponse } from "next/server";

/**
 * Session cookies. These are the sole session transport: the API returns the
 * user in JSON but never exposes access/refresh tokens to JavaScript.
 *
 * Both cookies are intentionally host-only (no `domain` attribute):
 * - `token` is sent to the whole origin.
 * - `refreshToken` is path-scoped to `/api/auth`, so only the refresh/logout
 *   handlers ever receive it.
 *
 * Deployments must keep the app and relay same-origin (the relay URL is a
 * same-origin `/api/voice/live-ws` path by default). If the relay ever moves
 * to a separate public domain, do NOT widen these cookies; use the existing
 * short-lived relay ticket instead.
 */
const isProd = process.env.NODE_ENV === "production";

export function setSessionCookies(res: NextResponse, token: string, refreshToken: string) {
  res.cookies.set("token", token, {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",  // changed from "lax" to "strict" for CSRF protection
    path: "/",
    maxAge: 15 * 60,
  });
  res.cookies.set("refreshToken", refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: "strict",  // changed from "lax" to "strict" for CSRF protection
    path: "/api/auth",
    maxAge: 7 * 24 * 3600,
  });
  return res;
}

export function clearSessionCookies(res: NextResponse) {
  // ResponseCookies.delete() only reads its first argument - a second
  // { path } argument would be silently ignored. Pass a single options
  // object whose `path` matches the one used in setSessionCookies, or the
  // browser treats the deletion as a different cookie and keeps the
  // original path-scoped refresh token alive after logout.
  res.cookies.delete({ name: "token", path: "/" });
  res.cookies.delete({ name: "refreshToken", path: "/api/auth" });
  return res;
}

 
export function stripPassword<T extends { password?: unknown }>(user: T): Omit<T, "password"> {
  const { password: _password, ...safe } = user;
  void _password;
  return safe;
}
