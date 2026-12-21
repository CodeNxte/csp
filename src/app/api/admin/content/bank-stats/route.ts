import { prisma } from "@/server/db";
import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { ok, prismaError, unauthorized, forbidden } from "@/lib/api-response";
import { computeBankPlan, resolveAptitudeBankPolicy, resolveSkillBankPolicy, type Difficulty } from "@/lib/bank-policy";

export const runtime = "nodejs";

/**
 * GET /api/admin/content/bank-stats (admin/content_admin only)
 *
 * Monitoring view over the question banks - real database counts only, no
 * fabricated fill levels and no question content or answer keys:
 *   - canonical skill banks (capacity 200 general / 50 tool per policy)
 *   - canonical aptitude banks (capacity 200)
 *   - valid totals with Easy/Medium/Hard breakdown
 *   - duplicate + invalid (quarantined) counts
 *   - refill status derived from the policy targets and remaining capacity
 *   - last question timestamps as refill/validation recency
 */

interface BankStat {
  kind: "skill" | "aptitude";
  name: string;
  scope: string;
  capacity: number;
  targets: Record<string, number>;
  counts: Record<string, number>;
  validTotal: number;
  invalidCount: number;
  duplicateCount: number;
  deficits: Record<string, number>;
  deficitsTotal: number;
  remaining: number;
  status: "complete" | "needs-refill" | "shortfall" | "over-capacity";
  lastQuestionAt: string | null;
  lastAiAt: string | null;
}

function isoOrNull(value: Date | null | undefined): string | null {
  return value ? value.toISOString() : null;
}

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");

  try {
    const [skillRows, skillTiers, skillDups, aptRows, aptTiers, aptDups] = await Promise.all([
      prisma.$queryRawUnsafe<Array<{ skill_name: string; active: bigint; invalid: bigint; last_q: Date | null; last_ai: Date | null }>>(
        `SELECT skill_name,
                count(*) FILTER (WHERE status = 'active') AS active,
                count(*) FILTER (WHERE status = 'invalid') AS invalid,
                max(created_at) AS last_q,
                max(created_at) FILTER (WHERE generation_model IS NOT NULL) AS last_ai
         FROM skill_questions GROUP BY skill_name ORDER BY lower(skill_name)`,
      ),
      prisma.$queryRawUnsafe<Array<{ skill_name: string; difficulty: string; n: bigint }>>(
        `SELECT skill_name, difficulty, count(*) AS n
         FROM skill_questions WHERE status = 'active' AND difficulty IN ('Easy','Medium','Hard')
         GROUP BY skill_name, difficulty`,
      ),
      prisma.$queryRawUnsafe<Array<{ bank: string; groups: bigint }>>(
        `SELECT bank, count(*) AS groups FROM (
           SELECT skill_name AS bank FROM skill_questions WHERE status = 'active'
           GROUP BY skill_name, coalesce(topic,''), difficulty, lower(question)
           HAVING count(*) > 1
         ) d GROUP BY bank`,
      ),
      prisma.$queryRawUnsafe<Array<{ category: string | null; topic: string | null; active: bigint; invalid: bigint; last_q: Date | null; last_ai: Date | null }>>(
        `SELECT category, topic,
                count(*) FILTER (WHERE status = 'active') AS active,
                count(*) FILTER (WHERE status = 'invalid') AS invalid,
                max(created_at) AS last_q,
                max(created_at) FILTER (WHERE generation_model IS NOT NULL) AS last_ai
         FROM aptitude_questions
         GROUP BY category, topic ORDER BY lower(coalesce(category,'')), lower(coalesce(topic,''))`,
      ),
      prisma.$queryRawUnsafe<Array<{ category: string | null; topic: string | null; difficulty: string; n: bigint }>>(
        `SELECT category, topic, difficulty, count(*) AS n
         FROM aptitude_questions
         WHERE status = 'active' AND difficulty IN ('Easy','Medium','Hard')
         GROUP BY category, topic, difficulty`,
      ),
      prisma.$queryRawUnsafe<Array<{ bank: string; groups: bigint }>>(
        `SELECT bank, count(*) AS groups FROM (
           SELECT coalesce(category,'') || '|' || coalesce(topic,'') AS bank
           FROM aptitude_questions WHERE status = 'active'
           GROUP BY coalesce(category,''), coalesce(topic,''), difficulty, lower(question)
           HAVING count(*) > 1
         ) d GROUP BY bank`,
      ),
    ]);

    const keyOf = (a: string | null, b: string | null): string =>
      `${(a ?? "").trim().toLowerCase()}|${(b ?? "").trim().toLowerCase()}`;

    const tierMap = new Map<string, Record<string, number>>();
    for (const row of skillTiers) tierMap.set(row.skill_name.toLowerCase(), { ...tierMap.get(row.skill_name.toLowerCase()), [row.difficulty]: Number(row.n) });
    const dupMap = new Map<string, number>();
    for (const row of skillDups) dupMap.set(row.bank.toLowerCase(), Number(row.groups));

    const aptTierMap = new Map<string, Record<string, number>>();
    for (const row of aptTiers) aptTierMap.set(keyOf(row.category, row.topic), { ...aptTierMap.get(keyOf(row.category, row.topic)), [row.difficulty]: Number(row.n) });
    const aptDupMap = new Map<string, number>();
    for (const row of aptDups) aptDupMap.set(row.bank, Number(row.groups));

    let effectiveSkillRows = skillRows;
    let effectiveAptRows = aptRows;

    if (effectiveSkillRows.length === 0 && effectiveAptRows.length === 0) {
      const [allSkillQs, allAptQs] = await Promise.all([
        prisma.skillQuestion.findMany({ take: 2000 }),
        prisma.aptitudeQuestion.findMany({ take: 2000 }),
      ]);
      const skillAgg = new Map<string, { skill_name: string; active: number; invalid: number; last_q: Date | null; last_ai: Date | null }>();
      for (const q of allSkillQs) {
        const key = q.skillName;
        const cur = skillAgg.get(key) || { skill_name: key, active: 0, invalid: 0, last_q: null, last_ai: null };
        if (q.status === "active") {
          cur.active += 1;
          const t = tierMap.get(key.toLowerCase()) || { Easy: 0, Medium: 0, Hard: 0 };
          const d = q.difficulty === "Easy" || q.difficulty === "Hard" ? q.difficulty : "Medium";
          t[d] = (t[d] || 0) + 1;
          tierMap.set(key.toLowerCase(), t);
        } else if (q.status === "invalid") {
          cur.invalid += 1;
        }
        skillAgg.set(key, cur);
      }
      effectiveSkillRows = Array.from(skillAgg.values()).map((r) => ({
        skill_name: r.skill_name,
        active: BigInt(r.active),
        invalid: BigInt(r.invalid),
        last_q: r.last_q,
        last_ai: r.last_ai,
      }));

      const aptAgg = new Map<string, { category: string | null; topic: string | null; active: number; invalid: number; last_q: Date | null; last_ai: Date | null }>();
      for (const q of allAptQs) {
        const k = keyOf(q.category, q.topic);
        const cur = aptAgg.get(k) || { category: q.category, topic: q.topic, active: 0, invalid: 0, last_q: null, last_ai: null };
        if (q.status === "active") {
          cur.active += 1;
          const t = aptTierMap.get(k) || { Easy: 0, Medium: 0, Hard: 0 };
          const d = q.difficulty === "Easy" || q.difficulty === "Hard" ? q.difficulty : "Medium";
          t[d] = (t[d] || 0) + 1;
          aptTierMap.set(k, t);
        } else if (q.status === "invalid") {
          cur.invalid += 1;
        }
        aptAgg.set(k, cur);
      }
      effectiveAptRows = Array.from(aptAgg.values()).map((r) => ({
        category: r.category,
        topic: r.topic,
        active: BigInt(r.active),
        invalid: BigInt(r.invalid),
        last_q: r.last_q,
        last_ai: r.last_ai,
      }));
    }

    const banks: BankStat[] = [];

    for (const row of effectiveSkillRows) {
      const name = row.skill_name;
      const policy = await resolveSkillBankPolicy(name);
      const counts: Record<string, number> = { Easy: 0, Medium: 0, Hard: 0, ...(tierMap.get(name.toLowerCase()) ?? {}) };
      const dc: Record<Difficulty, number> = {
        Easy: counts.Easy ?? 0,
        Medium: counts.Medium ?? 0,
        Hard: counts.Hard ?? 0,
      };
      const validTotal = Number(row.active);
      const invalidCount = Number(row.invalid);
      const plan = computeBankPlan(policy, dc, validTotal, Math.max(0, validTotal - (dc.Easy + dc.Medium + dc.Hard)));
      const duplicates = dupMap.get(name.toLowerCase()) ?? 0;
      const status: BankStat["status"] =
        validTotal > policy.capacity
          ? "over-capacity"
          : plan.deficitsTotal > 0
            ? plan.remaining === 0
              ? "shortfall"
              : "needs-refill"
            : "complete";
      banks.push({
        kind: "skill",
        name,
        scope: policy.scope,
        capacity: policy.capacity,
        targets: policy.targets as unknown as Record<string, number>,
        counts,
        validTotal,
        invalidCount,
        duplicateCount: duplicates,
        deficits: plan.deficits as unknown as Record<string, number>,
        deficitsTotal: plan.deficitsTotal,
        remaining: plan.remaining,
        status,
        lastQuestionAt: isoOrNull(row.last_q),
        lastAiAt: isoOrNull(row.last_ai),
      });
    }

    for (const row of effectiveAptRows) {
      const name = [row.category, row.topic].filter(Boolean).join(" · ") || "General";
      const policy = resolveAptitudeBankPolicy();
      const counts: Record<string, number> = { Easy: 0, Medium: 0, Hard: 0, ...(aptTierMap.get(keyOf(row.category, row.topic)) ?? {}) };
      const dc: Record<Difficulty, number> = {
        Easy: counts.Easy ?? 0,
        Medium: counts.Medium ?? 0,
        Hard: counts.Hard ?? 0,
      };
      const validTotal = Number(row.active);
      const invalidCount = Number(row.invalid);
      const plan = computeBankPlan(policy, dc, validTotal, Math.max(0, validTotal - (dc.Easy + dc.Medium + dc.Hard)));
      const duplicates = aptDupMap.get(keyOf(row.category, row.topic)) ?? 0;
      const status: BankStat["status"] =
        validTotal > policy.capacity
          ? "over-capacity"
          : plan.deficitsTotal > 0
            ? plan.remaining === 0
              ? "shortfall"
              : "needs-refill"
            : "complete";
      banks.push({
        kind: "aptitude",
        name,
        scope: policy.scope,
        capacity: policy.capacity,
        targets: policy.targets as unknown as Record<string, number>,
        counts,
        validTotal,
        invalidCount,
        duplicateCount: duplicates,
        deficits: plan.deficits as unknown as Record<string, number>,
        deficitsTotal: plan.deficitsTotal,
        remaining: plan.remaining,
        status,
        lastQuestionAt: isoOrNull(row.last_q),
        lastAiAt: isoOrNull(row.last_ai),
      });
    }

    banks.sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === "aptitude" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });

    return ok({ banks });
  } catch (e) {
    return prismaError(e);
  }
}
