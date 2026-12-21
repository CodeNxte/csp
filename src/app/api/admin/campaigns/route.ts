import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { created, fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { createCampaign, listCampaigns } from "@/lib/campaigns";
import { campaignDraftSchema } from "@/lib/campaign-schema";
import { formatZodError } from "@/lib/validation";

/** GET /api/admin/campaigns - list every campaign (admin/super_admin). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const status = new URL(req.url).searchParams.get("status")?.trim() ?? "";
  try {
    const rows = await listCampaigns();
    return ok(status ? rows.filter((c) => c.status === status) : rows);
  } catch (e) {
    return prismaError(e);
  }
}

/** POST /api/admin/campaigns - create a campaign (admin/super_admin). */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const parsed = campaignDraftSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return fail("Invalid campaign", 422, formatZodError(parsed.error));
  const data = parsed.data;

  // The template must exist and be active: a campaign on a retired template
  // could never render a body.
  const template = await prisma.emailTemplate.findUnique({
    where: { key: data.templateKey, status: "active" },
    select: { key: true, variables: true },
  });
  if (!template) return fail("Template not found or inactive", 400);

  // Every variable the admin supplied must be declared on the template,
  // otherwise the send ships a raw unreplaced placeholder.
  const declared = new Set(template.variables);
  const unknown = Object.keys(data.variables ?? {}).filter((key) => !declared.has(key));
  if (unknown.length) return fail(`Unknown template variables: ${unknown.join(", ")}`, 400);

  try {
    const campaign = await createCampaign(data, session.id);
    await writeAdminAudit({
      actor: session,
      action: "Created email campaign",
      target: "campaigns",
      entity: "AppConfig",
      entityId: campaign.id,
      after: {
        name: campaign.name,
        templateKey: campaign.templateKey,
        recipientType: campaign.recipientType,
        scheduleType: campaign.scheduleType,
      },
      req,
    });
    return created(campaign);
  } catch (e) {
    return prismaError(e);
  }
}