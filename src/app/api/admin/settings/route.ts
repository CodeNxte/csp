import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

const DEFAULT_FLAGS = [
  { key: "daily_challenge", label: "Daily Challenge" },
  { key: "ai_voice_v2", label: "AI Voice Interview v2" },
  { key: "interview_studio", label: "AI Interview Studio" },
  { key: "public_signup", label: "Public Signups" },
  { key: "referrals", label: "Referral Program" },
  { key: "maintenance", label: "Maintenance Mode" },
];

const FLAG_DESCRIPTIONS: Record<string, string> = {
  daily_challenge: "Daily practice challenge module",
  ai_voice_v2: "Streaming voice interview pipeline",
  interview_studio: "Behavioral & technical interview practice",
  public_signup: "Allow new user registrations",
  referrals: "Refer & earn module",
  maintenance: "Show maintenance page to all users",
};

/** Config group backing the feature-flag store (single AppConfig table). */
const FLAG_GRP = "system_flags";

/** GET /api/admin/settings - feature flags (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  try {
    const stored = await prisma.appConfig.findMany({ where: { grp: FLAG_GRP } });
    const map = Object.fromEntries(stored.map((s) => [s.key, s.value === "true"]));
    return ok(
      DEFAULT_FLAGS.map((f) => ({
        id: f.key,
        label: f.label,
        description: FLAG_DESCRIPTIONS[f.key] || f.label,
        enabled: map[f.key] ?? f.key !== "maintenance",
      })),
    );
  } catch (e) {
    return prismaError(e);
  }
}

/** PUT /api/admin/settings - toggle one feature flag { id, enabled }. */
export async function PUT(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => null)) as { id?: unknown; enabled?: unknown } | null;
  const id = typeof body?.id === "string" ? body.id : "";
  const flag = DEFAULT_FLAGS.find((f) => f.key === id);
  if (!flag) return fail("Unknown feature flag", 400);
  try {
    await prisma.appConfig.upsert({
      where: { key: id },
      update: { value: body?.enabled ? "true" : "false", label: flag.label, grp: FLAG_GRP },
      create: { key: id, label: flag.label, value: body?.enabled ? "true" : "false", grp: FLAG_GRP },
    });
    await prisma.auditLog
      .create({
        data: {
          adminId: session.id,
          adminName: session.email,
          action: `Toggled feature flag ${id}`,
          target: "settings",
          severity: "info",
        },
      })
      .catch(() => {});
    return ok({ message: "Setting saved" });
  } catch (e) {
    return prismaError(e);
  }
}
