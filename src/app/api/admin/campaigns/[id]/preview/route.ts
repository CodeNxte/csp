import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getCampaign, previewCampaign } from "@/lib/campaigns";

type Ctx = { params: Promise<{ id: string }> };

/**
 * GET /api/admin/campaigns/:id/preview - rendered template plus audience size.
 *
 * The rendered body is returned only because this route is full-admin gated.
 * Recipient identities are never returned, only the count.
 */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const { id } = await ctx.params;
    const campaign = await getCampaign(id);
    if (!campaign) return fail("Campaign not found", 404);

    const preview = await previewCampaign(campaign);
    if (!preview.subject) return fail("Template not found or inactive", 400);

    return ok({
      subject: preview.subject,
      text: preview.text,
      html: preview.html,
      recipientCount: preview.recipientCount,
      templateKey: campaign.templateKey,
      scheduleType: campaign.scheduleType,
      nextRunAt: campaign.nextRunAt,
    });
  } catch (error) {
    return prismaError(error);
  }
}