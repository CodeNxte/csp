import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { isDatabaseConfigured } from "@/server/db/database-config";
import { prisma } from "@/server/db";
import { createSession, hashPassword } from "@/server/auth/auth";
import { getCookieOptions, setSessionCookies, stripPassword } from "@/server/auth/session";

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as { role?: string };
    const role = body.role === "admin" ? "admin" : "student";

    if (!isDatabaseConfigured()) {
      const userId = role === "admin" ? 2 : 1;
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) {
        return NextResponse.json(
          { ok: false, error: "Demo user account is unavailable." },
          { status: 500 },
        );
      }

      const { accessToken, refreshToken } = await createSession({
        id: Number(user.id),
        email: String(user.email),
        role: String(user.role),
        planId: String(user.planId ?? "free"),
      });

      const res = ok({
        user: stripPassword(user as Record<string, unknown>),
        role,
        token: accessToken,
      });
      res.cookies.set("cs_logged_out", "", getCookieOptions(req, { maxAge: 0 }));
      res.cookies.set(
        "cs_demo_role",
        role,
        getCookieOptions(req, { httpOnly: false, maxAge: 60 * 60 * 24 * 7 }),
      );
      return setSessionCookies(res, accessToken, refreshToken, req);
    }

    if (role === "student") {
      let user = await prisma.user.findUnique({
        where: { email: "demo@careersphere.ai" },
      });
      if (!user) {
        const password = await hashPassword("Demo@1234");
        user = await prisma.user.create({
          data: {
            name: "Aarav Sharma",
            email: "demo@careersphere.ai",
            username: `aarav_demo_${Date.now().toString().slice(-4)}`,
            password,
            role: "user",
            planId: "free",
            target_role: "Full Stack Developer",
            verified: true,
            xp: 1850,
            streak: 6,
          },
        });
      }
      if (user.banned || user.suspended) {
        return NextResponse.json(
          { ok: false, error: "Demo candidate account is unavailable." },
          { status: 403 },
        );
      }

      const { accessToken, refreshToken } = await createSession({
        id: Number(user.id),
        email: String(user.email),
        role: String(user.role),
        planId: String(user.planId ?? "free"),
      });

      const res = ok({
        user: stripPassword(user as Record<string, unknown>),
        role,
        token: accessToken,
      });
      return setSessionCookies(res, accessToken, refreshToken, req);
    }

    return NextResponse.json(
      { ok: false, error: "Demo admin shortcut is only enabled in sandbox preview mode." },
      { status: 403 },
    );
  } catch (err) {
    console.error("[/api/auth/demo] error:", err);
    return NextResponse.json(
      { ok: false, error: "Could not start demo session." },
      { status: 500 },
    );
  }
}
