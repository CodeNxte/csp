import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { deleteCampaign, getCampaign, updateCampaign } from "@/lib/campaigns";
import type { EmailCampaign } from "@/lib/campaigns";
import { campaignDraftSchema } from "@/lib/campaign-schema";
import { formatZodError } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

/** Strip keys that are explicitly undefined so a partial patch cannot erase a field. */
function definedFields(data: Record<string, unknown>): Partial<EmailCampaign> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value !== undefined) out[key] = value;
  }
  return out as Partial<EmailCampaign>;
}

/** GET /api/admin/campaigns/:id - one campaign (admin/super_admin). */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const { id } = await ctx.params;
  const campaign = await getCampaign(id);
  if (!campaign) return fail("Campaign not found", 404);
  return ok(campaign);
}

/** PATCH /api/admin/campaigns/:id - edit a campaign (admin/super_admin). */
export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const { id } = await ctx.params;
  const existing = await getCampaign(id);
  if (!existing) return fail("Campaign not found", 404);
  if (existing.status === "running") return fail("A running campaign cannot be edited", 409);

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const patch = definedFields(body);

  // Merge the stored row with the patch and re-validate the RESULT, so an
  // incomplete or contradictory merge is rejected rather than half-applied.
  const merged = {
    name: existing.name,
    description: existing.description,
    templateKey: existing.templateKey,
    variables: existing.variables,
    recipientType: existing.recipientType,
    recipientFilters: existing.recipientFilters,
    scheduleType: existing.scheduleType,
    scheduleConfig: existing.scheduleConfig,
    batchSize: existing.batchSize,
    maxRetries: existing.maxRetries,
    ...patch,
  };
  merged.scheduleConfig = { ...existing.scheduleConfig, ...(patch.scheduleConfig ?? {}) };

  const checked = campaignDraftSchema.safeParse(merged);
  if (!checked.success) return fail("Invalid campaign", 422, formatZodError(checked.error));
  const data = checked.data;

  const template = await prisma.emailTemplate.findUnique({
    where: { key: data.templateKey, status: "active" },
    select: { key: true, variables: true },
  });
  if (!template) return fail("Template not found or inactive", 400);

  const declared = new Set(template.variables);
  const unknown = Object.keys(data.variables ?? {}).filter((key) => !declared.has(key));
  if (unknown.length) return fail(`Unknown template variables: ${unknown.join(", ")}`, 400);

  try {
    const campaign = await updateCampaign(id, definedFields(data as Record<string, unknown>));
    await writeAdminAudit({
      actor: session,
      action: "Updated email campaign",
      target: "campaigns",
      entity: "AppConfig",
      entityId: campaign.id,
      before: { name: existing.name, status: existing.status, nextRunAt: existing.nextRunAt },
      after: { name: campaign.name, status: campaign.status, nextRunAt: campaign.nextRunAt },
      req,
    });
    return ok(campaign);
  } catch (e) {
    return prismaError(e);
  }
}

/** DELETE /api/admin/campaigns/:id - remove a campaign (admin/super_admin). */
export async function DELETE(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const { id } = await ctx.params;
  const existing = await getCampaign(id);
  if (!existing) return fail("Campaign not found", 404);
  if (existing.status === "running") return fail("A running campaign cannot be deleted", 409);

  const removed = await deleteCampaign(id);
  if (!removed) return fail("Campaign not found", 404);

  await writeAdminAudit({
    actor: session,
    action: "Deleted email campaign",
    target: "campaigns",
    entity: "AppConfig",
    entityId: id,
    before: { name: existing.name, status: existing.status },
    req,
    severity: "warning",
  });
  return ok({ id, deleted: true });
}