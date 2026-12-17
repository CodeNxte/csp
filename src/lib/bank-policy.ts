export type Difficulty = "Easy" | "Medium" | "Hard";

export interface BankPlan {
  scope: string;
  capacity: number;
  targets: Record<Difficulty, number>;
  targetPerDifficulty: Record<Difficulty, number>;
  totalTarget: number;
  deficits: Record<Difficulty, number>;
  deficitsTotal: number;
  remaining: number;
}

export function resolveSkillBankPolicy(_skillName?: string): BankPlan {
  const capacity = 200;
  const targets: Record<Difficulty, number> = { Easy: 70, Medium: 80, Hard: 50 };
  return {
    scope: "skill",
    capacity,
    targets,
    targetPerDifficulty: targets,
    totalTarget: capacity,
    deficits: { ...targets },
    deficitsTotal: capacity,
    remaining: capacity,
  };
}

export function resolveAptitudeBankPolicy(_category?: string, _topic?: string): BankPlan {
  const capacity = 200;
  const targets: Record<Difficulty, number> = { Easy: 70, Medium: 80, Hard: 50 };
  return {
    scope: "aptitude",
    capacity,
    targets,
    targetPerDifficulty: targets,
    totalTarget: capacity,
    deficits: { ...targets },
    deficitsTotal: capacity,
    remaining: capacity,
  };
}

export function computeBankPlan(
  policyOrTarget: BankPlan | number = 30,
  counts?: Record<Difficulty, number>,
  validTotal = 0,
  _otherCount = 0,
): BankPlan {
  if (typeof policyOrTarget === "number") {
    const easy = Math.round(policyOrTarget * 0.35);
    const medium = Math.round(policyOrTarget * 0.4);
    const hard = Math.max(0, policyOrTarget - easy - medium);
    const targets: Record<Difficulty, number> = { Easy: easy, Medium: medium, Hard: hard };
    return {
      scope: "custom",
      capacity: policyOrTarget,
      targets,
      targetPerDifficulty: targets,
      totalTarget: policyOrTarget,
      deficits: { ...targets },
      deficitsTotal: policyOrTarget,
      remaining: policyOrTarget,
    };
  }

  const dc = counts ?? { Easy: 0, Medium: 0, Hard: 0 };
  const deficits: Record<Difficulty, number> = {
    Easy: Math.max(0, policyOrTarget.targets.Easy - (dc.Easy || 0)),
    Medium: Math.max(0, policyOrTarget.targets.Medium - (dc.Medium || 0)),
    Hard: Math.max(0, policyOrTarget.targets.Hard - (dc.Hard || 0)),
  };
  const deficitsTotal = deficits.Easy + deficits.Medium + deficits.Hard;
  const remaining = Math.max(0, policyOrTarget.capacity - validTotal);
  return {
    ...policyOrTarget,
    deficits,
    deficitsTotal,
    remaining,
  };
}
