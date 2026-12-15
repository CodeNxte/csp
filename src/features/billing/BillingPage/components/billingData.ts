"use client";
/**
 * Shared usage-meter helpers. Limits come from the server plan
 * (-1 = unlimited); this file only formats them.
 */

/** A limit as sent by the server: a positive number, or -1 / Infinity for unlimited. */
export type UsageLimit = number;

export const isUnlimited = (limit: UsageLimit): boolean =>
  limit === -1 || limit === Infinity;

/** Fill percentage for a meter, clamped to 0–100. Unlimited plans report 0. */
export const usagePercent = (used: number, limit: UsageLimit): number => {
  if (isUnlimited(limit)) return 0;
  if (!limit || limit <= 0) return used > 0 ? 100 : 0;
  return Math.min((used / limit) * 100, 100);
};

export const usageLabel = (used: number, limit: UsageLimit): string => {
  if (isUnlimited(limit)) return `${used} (Unlimited)`;
  return `${used}/${limit}`;
};
