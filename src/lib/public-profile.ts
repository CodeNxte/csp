import { prisma } from "@/server/db";

export async function findPublicProfileUser(username: string) {
  const clean = username.trim();
  if (!clean) return null;
  return prisma.user.findFirst({
    where: {
      username: { equals: clean, mode: "insensitive" },
      banned: false,
      suspended: false,
    },
    select: {
      id: true,
      name: true,
      username: true,
      target_role: true,
      location: true,
      bio: true,
      profile_image: true,
      xp: true,
      streak: true,
    },
  });
}

export async function getPublicProfileBadges(userId: number) {
  const unlocks = await prisma.badgeUnlock.findMany({
    where: { userId },
    include: {
      badge: {
        select: { badgeId: true, name: true, description: true, category: true, icon: true, xpReward: true },
      },
    },
    orderBy: { unlockedAt: "desc" },
  });

  return unlocks.map((u) => ({
    badgeId: u.badgeId,
    name: u.badge?.name ?? u.badgeId,
    description: u.badge?.description ?? "",
    category: u.badge?.category ?? "general",
    icon: u.badge?.icon ?? "Award",
    unlockedAt: u.unlockedAt,
  }));
}
