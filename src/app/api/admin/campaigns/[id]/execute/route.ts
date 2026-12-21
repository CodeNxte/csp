import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, ok, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import { executeCampaign, getCampaign } from "@/lib/campaigns";

type Ctx = { params: Promise<{ id: string }> };

/**
 * POST /api/admin/campaigns/:id/execute - send a campaign now (admin/super_admin).
 *
 * dryRun reports the audience without sending. testEmail sends exactly one
 * message to an address the admin supplies, so the copy can be proofed before
 * the real audience. Neither path duplicates a live campaign, and a campaign
 * that already ran is refused.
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
  if (campaign.status === "cancelled") return fail("Campaign is cancelled", 409);

  const body = (await req.json().catch(() => ({}))) as { dryRun?: unknown; testEmail?: unknown };
  const dryRun = body.dryRun === true;
  const testEmail =
    typeof body.testEmail === "string" && body.testEmail.trim()
      ? body.testEmail.trim().slice(0, 254)
      : undefined;

  try {
    const result = await executeCampaign(id, { dryRun, testEmail });
    await writeAdminAudit({
      actor: session,
      action: dryRun ? "Dry-ran email campaign" : "Executed email campaign",
      target: "campaigns",
      entity: "AppConfig",
      entityId: id,
      after: {
        name: campaign.name,
        sent: result.sent,
        failed: result.failed,
        total: result.total,
        dryRun,
        testSend: Boolean(testEmail),
      },
      req,
      severity: result.sent > 0 ? "warning" : "info",
    });
    if (result.errors.length && result.sent === 0) return fail(result.errors[0], 409);
    return ok(result);
  } catch {
    return fail("Execution failed", 500);
  }
}