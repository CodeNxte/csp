import crypto from "crypto";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/gamify/referrals - auto-create personal code on first visit and return comprehensive referral metrics. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    let activeRow = await prisma.referral.findFirst({ where: { referrerId: session.id, refereeId: null } });
    if (!activeRow) {
      const code = `CS-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
      activeRow = await prisma.referral.create({ data: { referrerId: session.id, code } });
    }

    const [allReferrals, claimedReferralRecord] = await Promise.all([
      prisma.referral.findMany({
        where: { referrerId: session.id },
        include: {
          referee: {
            select: { id: true, name: true, email: true, username: true, created_at: true },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.referral.findFirst({
        where: { refereeId: session.id },
        include: {
          referrer: {
            select: { id: true, name: true, username: true },
          },
        },
      }),
    ]);

    const completedReferrals = allReferrals.filter((r) => r.status === "completed");
    const claimed = completedReferrals.length;
    const totalInvites = allReferrals.length;
    const totalXpEarned = completedReferrals.reduce((sum, r) => sum + (r.rewardXp || 200), 0);
    const conversionRate = totalInvites > 0 ? Math.round((claimed / totalInvites) * 100) : 0;

    const referredUsers = completedReferrals.map((r) => {
      const rawEmail = r.referee?.email || "";
      const emailMasked = rawEmail.includes("@")
        ? rawEmail.replace(/^(.{2})(.*)(@.*)$/, "$1***$3")
        : "user@career.ai";
      return {
        id: r.id,
        friendName: r.referee?.name || r.referee?.username || "Friend",
        email: emailMasked,
        status: r.status,
        xpAwarded: r.rewardXp || 200,
        joinedAt: r.updatedAt.toISOString(),
      };
    });

    const milestones = [
      { count: 1, reward: "7-day Pro Trial", desc: "Instant access unlock", achieved: claimed >= 1 },
      { count: 3, reward: "1-Month Pro", desc: "Full feature suite", achieved: claimed >= 3 },
      { count: 10, reward: "6-Month Pro", desc: "Long-term career prep", achieved: claimed >= 10 },
      { count: 25, reward: "Lifetime Pro", desc: "Forever premium tier", achieved: claimed >= 25 },
    ];

    return ok({
      code: activeRow.code,
      claimed,
      totalInvites,
      totalXpEarned,
      conversionRate,
      hasClaimedCode: Boolean(claimedReferralRecord),
      claimedCodeInfo: claimedReferralRecord
        ? {
            referrerName: claimedReferralRecord.referrer?.name || "A friend",
            claimedAt: claimedReferralRecord.updatedAt.toISOString(),
          }
        : null,
      referredUsers,
      milestones,
      referralHistory: referredUsers,
      refereeReward: 100,
      xpPerReferral: 200,
    });
  } catch (e) {
    return prismaError(e);
  }
}

