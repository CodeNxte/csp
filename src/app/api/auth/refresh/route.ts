import { rotateRefreshToken } from "@/server/auth/auth";
import { fail, ok, prismaError } from "@/lib/api-response";
import { formatZodError, schemas } from "@/lib/validation";
import { clearSessionCookies, setSessionCookies, stripPassword } from "@/server/auth/session";
import { rateLimit } from "@/lib/rate-limit";

/**
 * POST /api/auth/refresh - rotating refresh (old revoked), same envelope the
 * axios interceptor expects. Also enforces bans: a banned user's refresh
 * attempts are rejected before any token rotation happens.
 *
 * Session material is only ever transported in httpOnly cookies; the JSON body
 * carries the user (never the access/refresh tokens).
 */
export async function POST(req: Request) {
  const rl = rateLimit.auth(req);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const body = await req.json().catch(() => null);
    const cookie = req.headers.get("cookie") ?? "";
    const cookieRefresh = cookie.match(/(?:^|;\s*)refreshToken=([^;]+)/)?.[1];
    const parsed = schemas.refresh.safeParse({
      refreshToken: body?.refreshToken ?? (cookieRefresh ? decodeURIComponent(cookieRefresh) : undefined),
    });
    if (!parsed.success) return fail("Validation failed", 400, formatZodError(parsed.error));

    const rotated = await rotateRefreshToken(parsed.data.refreshToken);
    if (!rotated) {
      // The refresh cookie is unusable: drop the browser session now instead
      // of leaving stale cookies behind until they expire.
      return clearSessionCookies(fail("Invalid or expired refresh token", 401), req);
    }

    // Enforce bans on every refresh: a banned user's existing sessions
    // must not be renewed.
    if (rotated.user.banned) {
      return clearSessionCookies(
        fail(
          "Your account is banned. You cannot register or access this application.",
          403,
          { errorCode: "ACCOUNT_BANNED" },
        ),
        req,
      );
    }

    const res = ok({
      user: stripPassword(rotated.user),
    });
    return setSessionCookies(res, rotated.accessToken, rotated.refreshToken, req);
  } catch (e) {
    return prismaError(e);
  }
}
