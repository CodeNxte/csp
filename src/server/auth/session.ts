import "server-only";
import type { NextResponse } from "next/server";

export function isHttpsRequest(req?: Request): boolean {
  if (req) {
    const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
    if (forwardedProto === "https") return true;
    if (forwardedProto === "http") return false;
    if (req.url.startsWith("https://")) return true;
    if (req.url.startsWith("http://localhost") || req.url.startsWith("http://127.0.0.1")) return false;
  }
  return process.env.NODE_ENV === "production";
}

export function getCookieOptions(
  req?: Request,
  overrides: { httpOnly?: boolean; maxAge?: number } = {},
) {
  const https = isHttpsRequest(req);
  return {
    httpOnly: overrides.httpOnly ?? true,
    sameSite: (https ? "none" : "lax") as "none" | "lax",
    secure: https,
    ...(https ? { partitioned: true } : {}),
    path: "/",
    ...(typeof overrides.maxAge === "number" ? { maxAge: overrides.maxAge } : {}),
  };
}

export function setSessionCookies<T>(
  res: NextResponse<T>,
  accessToken: string,
  refreshToken: string,
  req?: Request,
) {
  res.cookies.set("token", accessToken, getCookieOptions(req, { maxAge: 60 * 15 }));
  res.cookies.set("refreshToken", refreshToken, getCookieOptions(req, { maxAge: 60 * 60 * 24 * 7 }));
  res.cookies.set("cs_logged_out", "", getCookieOptions(req, { maxAge: 0 }));
  return res;
}

export function clearSessionCookies<T>(res: NextResponse<T>, req?: Request) {
  res.cookies.set("token", "", getCookieOptions(req, { maxAge: 0 }));
  res.cookies.set("cs_token", "", getCookieOptions(req, { maxAge: 0 }));
  res.cookies.set("refreshToken", "", getCookieOptions(req, { maxAge: 0 }));
  res.cookies.set("cs_demo_role", "", getCookieOptions(req, { httpOnly: false, maxAge: 0 }));
  res.cookies.set("cs_logged_out", "1", getCookieOptions(req, { maxAge: 60 * 60 * 24 }));
  return res;
}

export function stripPassword<T extends { password?: unknown }>(user: T): Omit<T, "password"> {
  const { password: _password, ...rest } = user;
  return rest;
}
