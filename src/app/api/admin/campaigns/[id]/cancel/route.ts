import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { getCampaign, updateCampaign } from "@/lib/campaigns";

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/admin/campaigns/:id/cancel - stop a pending campaign (admin/super_admin).
 *
 * A campaign that is running is refused: the in-flight send is left to complete
 * rather than half-applied, so the delivery log stays accurate.
 */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const { id } = await ctx.params;
  const campaign = await getCampaign(id);
  if (!campaign) return fail("Campaign not found", 404);
  if (campaign.status === "cancelled") return fail("Campaign is already cancelled", 409);
  if (campaign.status === "running") return fail("A running campaign cannot be cancelled", 409);
  if (campaign.status === "completed") return fail("A completed campaign cannot be cancelled", 409);

  try {
    const updated = await updateCampaign(id, { status: "cancelled" });
    await writeAdminAudit({
      actor: session,
      action: "Cancelled email campaign",
      target: "campaigns",
      entity: "AppConfig",
      entityId: id,
      before: { status: campaign.status, nextRunAt: campaign.nextRunAt },
      after: { status: updated.status },
      req,
      severity: "warning",
    });
    return ok(updated);
  } catch {
    return fail("Could not cancel campaign", 500);
  }
}