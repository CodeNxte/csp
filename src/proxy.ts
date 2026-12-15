import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Route guard for the whole app (Next.js 16 Proxy - the renamed Middleware).
 *
 * Runs before rendering on the Node.js runtime. It performs cheap optimistic
 * checks only: token presence for the workspace and /admin. Real authorization
 * (signature verification, suspended / verified / role, DB-backed) happens
 * inside the Route Handlers and Server Components, which are the security
 * boundary - the proxy deliberately does NOT parse the JWT role claim, since
 * an unverified claim is forgeable and would imply a guarantee it can't keep.
 */
const PROTECTED_PREFIXES = [
  "/dashboard",
  "/career-score",
  "/ats-check",
  "/resume",
  "/content",
  "/studio",
  "/mentor",
  "/skills",
  "/roadmaps",
  "/voice",
  "/voice-practice",
  "/billing",
  "/settings",
  "/refer",
  "/aptitude",
  "/tests",
  "/ats-check",
  "/ats-scanner",
  "/studio",
  "/interviews",
  "/daily-challenge",
  "/explorers",
  "/leaderboard",
  "/achievements",
  "/notifications",
];

/** Read the bearer/cookie token for presence checks only (never trusted for authz). */
function tokenFrom(req: NextRequest): string | null {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7);
  return req.cookies.get("token")?.value ?? null;
}

export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Explicit bypass for search & crawler verification assets (ads.txt, robots.txt, sitemap.xml, root)
  // Ensures Google AdSense (Mediapartners-Google) and search crawlers are never redirected (302/307).
  if (
    pathname === "/ads.txt" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname === "/"
  ) {
    return NextResponse.next();
  }

  // Public share links must open logged-out (token-gated at the page level).
  if (pathname === "/resume/shared" || pathname.startsWith("/resume/shared/")) {
    return NextResponse.next();
  }

  if (pathname === "/admin" || pathname.startsWith("/admin/")) {
    // Presence gate only: role is enforced per-request by the admin Route
    // Handlers (verified JWT + DB role). A forged token gets the shell but
    // every data call 403s.
    if (!tokenFrom(req)) {
      return NextResponse.redirect(new URL("/admin-login", req.url));
    }
    return NextResponse.next();
  }

  if (PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    if (!tokenFrom(req)) {
      return NextResponse.redirect(new URL("/login", req.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  // Every permanent redirect source from next.config.ts is included too, so
  // alias URLs and their protected destinations run through the same guard
  // instead of relying on the browser-only redirect hop.
  matcher: [
    "/dashboard/:path*",
    "/career-score/:path*",
    "/ats-check/:path*",
    "/resume/:path*",
    "/content/:path*",
    "/studio/:path*",
    "/mentor/:path*",
    "/skills/:path*",
    "/roadmaps/:path*",
    "/voice/:path*",
    "/voice-practice/:path*",
    "/billing/:path*",
    "/settings/:path*",
    "/refer/:path*",
    "/aptitude/:path*",
    "/tests/:path*",
    "/ats-scanner/:path*",
    "/interviews/:path*",
    "/daily-challenge/:path*",
    "/explorers/:path*",
    "/leaderboard/:path*",
    "/achievements/:path*",
    "/notifications/:path*",
    "/explorer",
    "/live-speaking",
    "/resume-interview",
    "/wordlab",
    "/workspace/:path*",
    "/assessment/:path*",
    "/admin",
    "/admin/:path*",
  ],
};
