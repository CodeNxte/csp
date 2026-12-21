import "server-only";

import { prisma } from "@/server/db";
import { normKey } from "./skill-roadmap";

/**
 * Question-bank capacities and difficulty targets.
 *
 * These replace the old single 500-question-per-topic threshold. Capacity is
 * the hard maximum of valid, active questions a canonical bank may hold;
 * targets are the intended difficulty distribution inside that capacity. Both
 * are maxima/targets, never fabricated counts - shortfalls are reported
 * truthfully by the refill service.
 */

export type BankScope = "aptitude" | "general" | "tool";

export type Difficulty = "Easy" | "Medium" | "Hard";

export const BANK_TIERS: Difficulty[] = ["Easy", "Medium", "Hard"];

export interface BankPolicy {
  scope: BankScope;
  /** Hard maximum of valid, active, distinct questions in the whole bank. */
  capacity: number;
  /** Intended counts per difficulty tier inside the capacity. */
  targets: Record<Difficulty, number>;
}

/** Canonical aptitude topic banks: 200 max, Easy 50 / Medium 50 / Hard 100. */
export const APTITUDE_BANK_POLICY: BankPolicy = {
  scope: "aptitude",
  capacity: 200,
  targets: { Easy: 50, Medium: 50, Hard: 100 },
};

/** General skill banks: 200 max, same default distribution. */
export const GENERAL_SKILL_BANK_POLICY: BankPolicy = {
  scope: "general",
  capacity: 200,
  targets: { Easy: 50, Medium: 50, Hard: 100 },
};

/**
 * Specialised tools, frameworks, libraries and narrow technologies: 50 max.
 * The distribution is compressed by the same 1:1:2 shape so the smaller bank
 * still covers easy→hard basics of the tool.
 */
export const TOOL_BANK_POLICY: BankPolicy = {
  scope: "tool",
  capacity: 50,
  targets: { Easy: 10, Medium: 20, Hard: 20 },
};

export type DifficultyCounts = Record<Difficulty, number>;

export interface BankPlan {
  capacity: number;
  targets: Record<Difficulty, number>;
  counts: DifficultyCounts;
  /** Valid rows outside the three canonical tiers (e.g. admin "Pro" rows). */
  otherCount: number;
  /** Valid bank total across every difficulty. */
  total: number;
  remaining: number; // capacity - total, never negative
  /** Per-tier deficit against the policy targets, already scaled to `remaining`. */
  deficits: DifficultyCounts;
  deficitsTotal: number;
}

/**
 * Diff the current tier counts against the policy targets and scale the
 * refill into the remaining capacity. Tier deficits are applied in
 * Easy → Medium → Hard order so a tight capacity always lands the
 * foundational coverage first.
 */
export function computeBankPlan(
  policy: BankPolicy,
  counts: DifficultyCounts,
  total: number,
  otherCount = 0,
): BankPlan {
  const realTotal = Math.max(total, counts.Easy + counts.Medium + counts.Hard + Math.max(0, otherCount));
  const remaining = Math.max(0, policy.capacity - realTotal);
  const raw: DifficultyCounts = {
    Easy: Math.max(0, policy.targets.Easy - counts.Easy),
    Medium: Math.max(0, policy.targets.Medium - counts.Medium),
    Hard: Math.max(0, policy.targets.Hard - counts.Hard),
  };
  const deficits: DifficultyCounts = { Easy: 0, Medium: 0, Hard: 0 };
  let budget = remaining;
  for (const tier of ["Easy", "Medium", "Hard"] as Difficulty[]) {
    const take = Math.min(raw[tier], budget);
    deficits[tier] = take;
    budget -= take;
  }
  return {
    capacity: policy.capacity,
    targets: { ...policy.targets },
    counts: { ...counts },
    otherCount: Math.max(0, otherCount),
    total: realTotal,
    remaining,
    deficits,
    deficitsTotal: deficits.Easy + deficits.Medium + deficits.Hard,
  };
}

/** Pick the tier whose deficit is largest (tie-break: Easy → Medium → Hard). */
export function largestDeficitTier(deficits: DifficultyCounts): Difficulty | null {
  let best: Difficulty | null = null;
  for (const tier of BANK_TIERS) {
    if (deficits[tier] <= 0) continue;
    if (best === null || deficits[tier] > deficits[best]) best = tier;
  }
  return best;
}

// ── Scope classification (Roles module is the source of truth) ───────────

interface CachedTools {
  at: number;
  keys: Set<string>;
}

const TOOL_CACHE_TTL_MS = 60_000;
let toolCache: CachedTools | null = null;

/** Flush the tool-scope cache (used by admin refreshes and tests). */
export function resetBankPolicyCache(): void {
  toolCache = null;
}

async function specializedToolKeys(): Promise<Set<string>> {
  if (toolCache && Date.now() - toolCache.at < TOOL_CACHE_TTL_MS) return toolCache.keys;
  const keys = new Set<string>();
  let rows: unknown = null;
  try {
    rows = await prisma.roleCatalog.findMany({ where: { status: "active" }, select: { tools: true } });
  } catch {
    rows = null; // catalog unavailable: keep general policy, never block a test on this lookup
  }
  for (const row of Array.isArray(rows) ? rows : []) {
    const tools = (row as { tools?: unknown } | null)?.tools;
    if (!Array.isArray(tools)) continue;
    for (const t of tools) {
      if (typeof t === "string" && t.trim()) keys.add(normKey(t));
    }
  }
  toolCache = { at: Date.now(), keys };
  return keys;
}

/**
 * A skill is a "specialised tool" only when the Roles module itself lists it
 * inside a role's `tools` array (canonical key match). Everything else -
 * including unclassified skills - is a general skill with the 200 bank.
 * This deliberately avoids classifying every technology as a tool merely to
 * shrink the question count.
 */
export async function resolveSkillBankPolicy(skillName: string): Promise<BankPolicy> {
  const key = normKey(String(skillName || ""));
  if (!key) return GENERAL_SKILL_BANK_POLICY;
  const tools = await specializedToolKeys();
  return tools.has(key) ? TOOL_BANK_POLICY : GENERAL_SKILL_BANK_POLICY;
}

/** Aptitude banks are all canonical aptitude topics with the static policy. */
export function resolveAptitudeBankPolicy(): BankPolicy {
  return APTITUDE_BANK_POLICY;
}
