import type { NextResponse } from "next/server";

export function setSessionCookies(
  res: NextResponse,
  tokensOrAccess: string | { accessToken: string; refreshToken?: string },
  maybeRefreshToken?: string,
) {
  const accessToken = typeof tokensOrAccess === "string" ? tokensOrAccess : tokensOrAccess.accessToken;
  const refreshToken =
    typeof tokensOrAccess === "string" ? maybeRefreshToken : tokensOrAccess.refreshToken;

  res.cookies.set("cs_access_token", accessToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  if (refreshToken) {
    res.cookies.set("cs_refresh_token", refreshToken, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return res;
}

export function clearSessionCookies(res: NextResponse) {
  res.cookies.delete("cs_access_token");
  res.cookies.delete("cs_refresh_token");
  return res;
}

export function stripPassword<T extends Record<string, unknown>>(user: T): Omit<T, "password" | "passwordHash"> {
  const copy = { ...user };
  delete copy.password;
  delete copy.passwordHash;
  return copy as Omit<T, "password" | "passwordHash">;
}
