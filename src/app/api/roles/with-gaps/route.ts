import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import type { RoleCatalog } from "@prisma/client";
import { extractRoleEvaluatedScope } from "@/lib/target-role-curriculum";

export const runtime = "nodejs";

/** GET /api/roles/with-gaps - roles enriched with the user's real gap summary per role. */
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
    // Preserved for backward-compat consumers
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

function asRecord(v: unknown): Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
}

function asArray(v: unknown): unknown[] {
  return Array.isArray(v) ? v : [];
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
    out[key] = {
      name: e.name,
      score: s,
      level: s < 25 ? "missing" : s < 55 ? "weak" : s < 75 ? "partial" : "strong",
      sources: [...new Set(e.sources)],
      attempts: e.attempts,
    };
  }
  return out;
}

function requiredLevelFor(source: string): number {
  if (source === "mustHave" || source === "essential") return 80;
  if (source === "coreTopics") return 75;
  if (source === "goodToHave" || source === "recommended") return 65;
  return 60;
}

interface GapSkill {
  skill: string;
  source: string;
  currentLevel: string;
  currentScore: number;
  requiredLevel: number;
  gap: number;
  priority: number;
  evidence: string[];
  recommendedAction: string;
  actions: string[];
}

async function getGapAnalysis(userId: number, roleTitle: string) {
  const [user, skillMap, roles] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, target_role: true },
    }),
    getUserSkillMap(userId),
    prisma.roleCatalog.findMany({ where: { status: "active" }, orderBy: { title: "asc" } }),
  ]);
  const mapped = roles.map(mapRole);
  const target = roleTitle || user?.target_role || null;
  const role: RoleShape | null =
    mapped.find((r) => target !== null && r.role.toLowerCase() === target.toLowerCase()) ?? null;
  if (!role) {
    return {
      targetRole: target,
      roleFound: false as const,
      availableRoles: mapped.slice(0, 30).map((r) => r.role),
      skills: [] as GapSkill[],
      summary: { existing: 0, missing: 0, weak: 0, overallReadiness: 0 },
    };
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

  const skills: GapSkill[] = requirements.map((req) => {
    const current = skillMap[normName(req.name)] || null;
    const currentScore = current?.score ?? 0;
    const gap = Math.max(0, req.requiredLevel - currentScore);
    const level = current ? current.level : "missing";
    const priority = Math.round(gap * (req.source === "mustHave" || req.source === "essential" ? 1.5 : req.source === "coreTopics" ? 1.2 : 0.8));
    const actions: string[] = [];
    if (level === "missing") actions.push(`Start learning ${req.name} - it is expected for ${role.role}`);
    else if (level === "weak") actions.push(`Practice ${req.name} with focused skill tests (current: ${currentScore}%)`);
    else if (level === "partial") actions.push(`Reinforce ${req.name} with an Advanced-difficulty skill test`);
    else actions.push(`${req.name} looks solid - maintain it with occasional practice tests`);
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
  return {
    targetRole: role.role,
    roleFound: true as const,
    skills,
    summary: { existing, missing, weak, overallReadiness: essentialCoverage },
  };
}

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const rows = await prisma.roleCatalog.findMany({
      where: { status: "active" },
      orderBy: { title: "asc" },
    });
    const roles = rows.map(mapRole);
    const url = new URL(req.url);
    const param = url.searchParams.get("roles");
    const wanted =
      param && param.trim()
        ? param
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 8)
        : roles.slice(0, 8).map((r) => r.role);
    const enriched = [];
    for (const title of wanted) {
      const role = roles.find((r) => r.role.toLowerCase() === title.toLowerCase());
      if (!role) continue;
      const gap = await getGapAnalysis(session.id, role.role);
      enriched.push({
        ...role,
        gapSummary: gap.roleFound ? gap.summary : null,
        topGaps: (gap.skills || []).filter((s) => s.gap > 0).slice(0, 5),
      });
    }
    return ok(enriched);
  } catch (e) {
    return prismaError(e);
  }
}
