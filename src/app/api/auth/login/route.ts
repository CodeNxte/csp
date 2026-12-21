import { prisma } from "@/server/db";
import { createSession, verifyPassword } from "@/server/auth/auth";
import { fail, ok, prismaError } from "@/lib/api-response";
import { formatZodError, schemas } from "@/lib/validation";
import { setSessionCookies, stripPassword } from "@/server/auth/session";
import { rateLimit } from "@/lib/rate-limit";
import { awardFlatXp } from "@/lib/awards";
import { normalizeEmail } from "@/server/auth/bans";
import { computeProfileCompletionServer } from "@/lib/profile-completion";

/**
 * POST /api/auth/login - identical behavior:
 * 401 invalid credentials · 403 suspended / banned / unverified · 200 { user }.
 * Session material is only transported in httpOnly cookies.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const parsed = schemas.login.safeParse(body);
  if (!parsed.success) return fail("Validation failed", 400, formatZodError(parsed.error));
  const { email, password } = parsed.data;
  const normalizedEmail = normalizeEmail(email);
  // Keyed on IP + target email: rotating X-Forwarded-For alone won't reset the counter.
  const rl = rateLimit.auth(req, normalizedEmail);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: {
        userSkills: { select: { id: true, skillName: true } },
        careerTarget: { select: { targetRole: true } },
      },
    });
    if (!user) return fail("Invalid email or password", 401);
    if (!(await verifyPassword(password, user.password))) {
      return fail("Invalid email or password", 401);
    }
    if (user.suspended) return fail("Account suspended. Contact support.", 403);
    if (user.banned) return fail("Your account is banned. You cannot register or access this application.", 403, { errorCode: "ACCOUNT_BANNED" });
    if (!user.verified) return fail("Please verify your email first", 403);

    // Track login activity, stamp lastLoginAt (feeds the admin panel's
    // last-active column and replaces the old user_number trigger), award XP.
    try {
      await prisma.userActivity.create({
        data: {
          userId: user.id,
          type: "login",
          detail: "User sign in",
          module: "Auth",
          status: "success",
        },
      });
      await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    } catch { /* activity feed is best-effort */ }

    // Login XP (5, first login only - established business rule, unchanged).
    //
    // Awarded through the central helper so the idempotency key is written into
    // xp_events.idempotency_key and the DB's UNIQUE index enforces exactly-once.
    // The previous non-atomic `findFirst` -> `$transaction` pattern had no key,
    // so NULL keys did not collide and two racing logins could both award.
    try {
      await awardFlatXp(user.id, "login", `login:${user.id}`);
    } catch { /* XP is best-effort; must never block a sign-in */ }

    const { accessToken, refreshToken } = await createSession({
      id: user.id,
      email: user.email,
      role: user.role,
      planId: user.planId,
    });
    const stripped = stripPassword(user);
    const completion = computeProfileCompletionServer(user);
    const res = ok({
      user: {
        ...stripped,
        profileCompletion: completion.pct,
        onboarded: completion.isComplete,
        isProfileComplete: completion.isComplete,
        is_profile_complete: completion.isComplete,
      },
    });
    return setSessionCookies(res, accessToken, refreshToken, req);
  } catch (e) {
    return prismaError(e);
  }
}
