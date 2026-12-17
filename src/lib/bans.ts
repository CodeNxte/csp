import { prisma } from "./db";

export function normalizeEmail(email: string): string {
  return String(email || "").trim().toLowerCase();
}

export async function isBannedEmail(email: string): Promise<boolean> {
  const norm = normalizeEmail(email);
  if (!norm) return false;
  const row = await prisma.bannedUser.findFirst({
    where: { email: norm, isActive: true },
    select: { id: true },
  }).catch(() => null);
  return Boolean(row);
}
