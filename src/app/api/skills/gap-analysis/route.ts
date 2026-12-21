import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import type { RoleCatalog } from "@prisma/client";
import { extractRoleEvaluatedScope } from "@/lib/target-role-curriculum";

export const runtime = "nodejs";

interface SkillEntry {
  name: string;
  score: number;
  level: string;
  sources: string[];
  attempts: number;
}


function mapRole(r: RoleCatalog) {
  const scope = extractRoleEvaluatedScope(r);
  return {
    role: r.title,
    category: r.category,
    description: r.description,
    experience_level: r.experienceLevel,
    mustHave: scope.mustHave,
    goodToHave: scope.goodToHave,
    coreTopics: scope.coreTopics,
    // Preserved for backward compatibility
    normal_skills: scope.goodToHave,
    essential_skills: scope.mustHave,
    advanced_skills: scope.coreTopics,
    recommended_stack: scope.goodToHave,
    tools: [],
    core_topics: scope.coreTopics,
    languages: [],
    frameworks_and_libraries: [],
    certifications: [],
  };
}

type RoleShape = ReturnType<typeof mapRole>;

function normName(v: unknown): string {
  return (typeof v === "string" ? v : "")
    .toLowerCase()
    .replace(/[^a-z0-9+#. ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function levelFor(score: number): string {
  if (score < 25) return "missing";
  if (score < 55) return "weak";
  if (score < 75) return "partial";
  return "strong";
}

function requiredLevelFor(source: string): number {
  if (source === "mustHave" || source === "essential") return 80;
  if (source === "coreTopics") return 75;
  if (source === "goodToHave" || source === "recommended") return 65;
  return 60;
}

function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function asNumber(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

/** A persisted per-skill gap row, normalized into the response shape. */
interface PersistedSkillGapRow {
  skill: string;
  source: string;
  currentLevel: string;
  currentScore: number;
  requiredLevel: number;
  gap: number;
  priority: string;
  evidence: unknown[];
  recommendedAction: string;
  actions: unknown[];
}

/** Map a persisted SkillGapAnalysis result into the GapAnalysis response shape. */
function mapPersistedGapAnalysis(result: unknown, targetRole: string) {
  const rec = asRecord(result);
  const items = asArray(rec.items);
  const skills: PersistedSkillGapRow[] = items.map((item: unknown) => {
    const recItem = asRecord(item);
    return {
      skill: asString(recItem.skill),
      source: asString(recItem.source),
      currentLevel: asString(recItem.level, "missing"),
      currentScore: asNumber(recItem.currentScore),
      requiredLevel: asNumber(recItem.requiredLevel),
      gap: asNumber(recItem.gap),
      priority: asString(recItem.priority, "medium"),
      evidence: asArray(recItem.evidence || recItem.testScore !== undefined ? ["assessment"] : []),
      recommendedAction: asString(recItem.recommendedAction),
      actions: recItem.actions ? asArray(recItem.actions) : [asString(recItem.recommendedAction)].filter(Boolean),
    };
  });
  const existing = skills.filter((s) => s.gap === 0).length;
  const missing = skills.filter((s) => s.currentLevel === "missing").length;
  const weak = skills.filter((s) => ["weak", "partial"].includes(s.currentLevel)).length;
  const overallReadiness = typeof rec.overallReadiness === "number" ? rec.overallReadiness : skills.length > 0 ? Math.round((existing / skills.length) * 100) : 0;
  return {
    targetRole,
    roleFound: true,
    skills,
    recommendedRoles: [],
    summary: { existing, missing, weak, overallReadiness },
    _persisted: true,
    _source: rec.source || "ai",
    _version: rec.version || 1,
    _generatedAt: rec.generatedAt,
  };
}

async function getUserSkillMap(userId: number): Promise<Record<string, SkillEntry>> {
  const [attempts, latestAnalysis, careerTarget] = await Promise.all([
    prisma.assessmentAttempt.findMany({
      where: { userId, type: { in: ["skill", "aptitude"] } },
      orderBy: { created_at: "desc" },
      take: 100,
    }),
    prisma.resumeSkillAnalysis.findFirst({ where: { userId }, orderBy: { createdAt: "desc" } }),
    prisma.careerTarget.findUnique({ where: { userId } }),
  ]);
  const map = new Map<string, { name: string; score: number; sources: string[]; attempts: number }>();
  const addScore = (name: unknown, score: number, source: string) => {
    if (typeof name !== "string" || !name || !Number.isFinite(score)) return;
    const key = normName(name);
    if (!key) return;
    const existing = map.get(key);
    if (!existing) {
      map.set(key, { name, score, sources: [source], attempts: 1 });
    } else if (source === "test") {
      existing.score = (existing.score * existing.attempts + score) / (existing.attempts + 1);
      existing.attempts += 1;
      existing.sources.push(source);
    } else if (!existing.sources.includes(source)) {
      existing.score = Math.max(existing.score, score);
      existing.sources.push(source);
    }
  };
  for (const a of attempts) {
    const weight = (a.questions ?? 0) >= 5 ? 1 : 0.7;
    addScore(a.topic ?? a.name, (a.score ?? 0) * weight, "test");
  }
  for (const m of asArray(latestAnalysis?.matchedSkills)) {
    const rec = asRecord(m);
    const name =
      typeof m === "string"
        ? m
        : typeof rec["name"] === "string"
          ? rec["name"]
          : typeof rec["skill"] === "string"
            ? rec["skill"]
            : "";
    addScore(name, 60, "resume");
  }
  for (const s of careerTarget?.skills ?? []) addScore(s, 40, "profile");
  const out: Record<string, SkillEntry> = {};
  for (const [key, e] of map.entries()) {
    const s = Math.round(Math.min(100, e.score));
    out[key] = { name: e.name, score: s, level: levelFor(s), sources: [...new Set(e.sources)], attempts: e.attempts };
  }
  return out;
}

/** GET /api/skills/gap-analysis?role= - real gap analysis for the user. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;
  const url = new URL(req.url);
  const roleParam = url.searchParams.get("role");
  try {
    const [user, skillMap, rows] = await Promise.all([
      prisma.user.findUnique({ where: { id: session.id }, select: { id: true, target_role: true } }),
      getUserSkillMap(session.id),
      prisma.roleCatalog.findMany({ where: { status: "active" }, orderBy: { title: "asc" } }),
    ]);

    const target = roleParam || user?.target_role || null;

    // ── Persisted AI gap analysis takes precedence ──
    // The frontend must load the persisted analysis, not regenerate on every visit.
    const targetRoleForLookup = target;
    if (targetRoleForLookup) {
      const latestPersisted = await prisma.skillGapAnalysis.findFirst({
        where: {
          userId: session.id,
          targetRole: { equals: targetRoleForLookup, mode: "insensitive" },
          status: { in: ["completed", "archived"] },
        },
        orderBy: { version: "desc" },
        select: { version: true, source: true, overallReadiness: true, result: true, generatedAt: true },
      });
      if (latestPersisted) {
        return ok(mapPersistedGapAnalysis(latestPersisted.result, targetRoleForLookup));
      }
    }

    const mapped = rows.map(mapRole);
    const role: RoleShape | null =
      mapped.find((r) => target !== null && r.role.toLowerCase() === target.toLowerCase()) ?? null;
    if (!role) {
      return ok({
        targetRole: target,
        roleFound: false,
        availableRoles: mapped.slice(0, 30).map((r) => r.role),
        skills: [],
        summary: { existing: 0, missing: 0, weak: 0, overallReadiness: 0 },
      });
    }

    const requirements: { name: string; source: string; requiredLevel: number }[] = [];
    const seen = new Set<string>();
    const pushReq = (list: string[], source: string) => {
      for (const item of list) {
        const key = normName(item);
        if (!key || seen.has(key)) continue;
        seen.add(key);
        requirements.push({ name: item, source, requiredLevel: requiredLevelFor(source) });
      }
    };
    // Strictly evaluate ONLY mustHave, coreTopics, and goodToHave
    pushReq(role.mustHave, "mustHave");
    pushReq(role.coreTopics, "coreTopics");
    pushReq(role.goodToHave, "goodToHave");

    const skills = requirements.map((req) => {
      const current = skillMap[normName(req.name)] || null;
      const currentScore = current?.score ?? 0;
      const gap = Math.max(0, req.requiredLevel - currentScore);
      const level = current ? current.level : "missing";
      const priority = Math.round(gap * (req.source === "mustHave" || req.source === "essential" ? 1.5 : req.source === "coreTopics" ? 1.2 : 0.8));
      const actions: string[] = [];
      if (level === "missing") {
        actions.push(`Start learning ${req.name} - it is ${req.source === "essential" ? "essential" : "expected"} for ${role.role}`);
      } else if (level === "weak") {
        actions.push(`Practice ${req.name} with focused skill tests (current: ${currentScore}%)`);
      } else if (level === "partial") {
        actions.push(`Reinforce ${req.name} with an Advanced-difficulty skill test`);
      } else {
        actions.push(`${req.name} looks solid - maintain it with occasional practice tests`);
      }
      if (current?.sources.includes("resume") && !current?.sources.includes("test")) {
        actions.push(`${req.name} is on your resume but untested - verify it with a skill test`);
      }
      if (!current) actions.push(`Take the ${req.name} skill test to confirm your baseline`);
      return {
        skill: req.name,
        source: req.source,
        currentLevel: level,
        currentScore,
        requiredLevel: req.requiredLevel,
        gap,
        priority,
        evidence: current?.sources || [],
        recommendedAction: actions[0],
        actions,
      };
    });
    skills.sort((a, b) => b.priority - a.priority);

    const existing = skills.filter((s) => s.gap === 0).length;
    const missing = skills.filter((s) => s.currentLevel === "missing").length;
    const weak = skills.filter((s) => ["weak", "partial"].includes(s.currentLevel)).length;
    const essentialSkills = skills.filter((s) => s.source === "mustHave" || s.source === "essential");
    const essentialCoverage = essentialSkills.length
      ? Math.round(
          (essentialSkills.reduce((acc, s) => acc + Math.min(1, s.currentScore / s.requiredLevel), 0) /
            essentialSkills.length) *
            100,
        )
      : 0;
    const recommendedRoles = mapped
      .filter((r) => r.role !== role.role)
      .map((r) => {
        const reqs = [...r.mustHave, ...r.coreTopics, ...r.goodToHave];
        if (reqs.length === 0) return { role: r.role, category: r.category, match: 0, matchedSkills: [] as string[] };
        const matched = reqs.filter((item) => skillMap[normName(item)]);
        return {
          role: r.role,
          category: r.category,
          match: Math.round((matched.length / reqs.length) * 100),
          matchedSkills: matched.slice(0, 6),
        };
      })
      .sort((a, b) => b.match - a.match)
      .slice(0, 5);

    return ok({
      targetRole: role.role,
      roleFound: true,
      roleDescription: role.description,
      experienceLevel: role.experience_level,
      skills,
      recommendedRoles,
      summary: { existing, missing, weak, overallReadiness: essentialCoverage },
    });
  } catch (e) {
    return prismaError(e);
  }
}
