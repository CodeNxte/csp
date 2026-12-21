import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { awardKeyedXpInTx } from "@/lib/awards";
import { rateLimit } from "@/lib/rate-limit";

/** Referee (claimant) share of a referral reward, in XP. */
const REFEREE_XP = 100;

/**
 * POST /api/gamify/referrals/claim - claim a referral code.
 *
 * Award amounts come from the referral row (`rewardXp` for the referrer,
 * REFEREE_XP for the claimant), so changing a reward is a data change, not a
 * code change. Both awards go through the shared ledger plumbing.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const code = String(body.code ?? "").trim();
  if (!code) return fail("Referral code is required", 400);
  try {
    const referral = await prisma.referral.findFirst({
      where: { code },
      include: { referrer: { select: { id: true, name: true } } },
    });
    if (!referral) return fail("Invalid referral code", 404);
    if (referral.referrerId === session.id) return fail("You cannot use your own referral code", 400);
    if (referral.status !== "pending") return fail("This referral code has already been used", 409);
    const alreadyClaimed = await prisma.referral.findFirst({ where: { refereeId: session.id } });
    if (alreadyClaimed) return fail("You have already used a referral code", 409);

    await prisma.$transaction(async (tx) => {
      await awardKeyedXpInTx(tx, {
        userId: referral.referrerId,
        type: "referral",
        amount: referral.rewardXp,
        idempotencyKey: `referral:${referral.id}:referrer`,
      });
      await awardKeyedXpInTx(tx, {
        userId: session.id,
        type: "referral",
        amount: REFEREE_XP,
        idempotencyKey: `referral:${referral.id}:referee`,
      });
      await tx.referral.update({ where: { id: referral.id }, data: { refereeId: session.id, status: "completed" } });
    });

    // Achievements: both XP awards used the InTx variant above, which bypasses
    // the central post-award hook - evaluate both parties once the commit
    // lands.
    try {
      const { checkAndUnlockAchievements } = await import("@/lib/achievements");
      await checkAndUnlockAchievements(referral.referrerId);
      await checkAndUnlockAchievements(session.id);
    } catch { /* best-effort */ }

    // Best-effort notification delivery to both parties
    try {
      const { notifyReferralSuccess, notifyReferralClaimed } = await import("@/lib/notifications");
      const refereeName = session.name || "A friend";
      const referrerName = referral.referrer?.name || "A friend";
      void notifyReferralSuccess(referral.referrerId, refereeName, referral.rewardXp);
      void notifyReferralClaimed(session.id, referrerName, REFEREE_XP);
    } catch { /* best-effort notification */ }

    return ok({
      message: `Referral applied! You earned ${REFEREE_XP} XP and the referrer earned ${referral.rewardXp} XP.`,
      xpEarned: REFEREE_XP,
    });
  } catch (e) {

    return prismaError(e);
  }
}
