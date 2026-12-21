import "server-only";

import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import {
  createInitialRoadmap,
  deriveItemStatuses,
  generateAdaptiveRoadmap,
  getActiveRoadmap,
  reconcileRoadmap,
  generateExpertLevelRecommendations,
  type ExpertLevelRecommendations,
} from "@/lib/skill-roadmap";
import { generateDeterministicStudyContent, type StudyContent } from "@/lib/roadmap-study";

import type { RoadmapItem } from "@prisma/client";

export const runtime = "nodejs";

export interface RoadmapItemView {
  id: number;
  itemOrder: number;
  skillName: string;
  tier: "Basic" | "Intermediate" | "Advanced";
  dbStatus: string;
  displayStatus: "completed" | "in_progress" | "available" | "locked";
  requiredLevel: number;
  currentScore: number;
  gap: number;
  priority: string;
  estimatedHours: number;
  assessmentSessionId: number | null;
  completedAt: string | null;
  studyInfo?: StudyContent;
}

export interface RoadmapView {
  roadmapId: number;
  title: string;
  targetRole: string;
  version: number;
  status: string;
  generationSource: string;
  generationStatus: string;
  evidenceHash: string | null;
  generatedAt: string;
  totalItems: number;
  completedItems: number;
  /** Overall skill-test score for the loop: the mean of every item's current
   *  score across the full custom roadmap. Reaches 100 exactly when every
   *  item hit the master score (the Final Test unlock condition). */
  overallScore: number;
  items: RoadmapItemView[];
  sequentialGating: {
    nextItemOrder: number | null;
    nextSkill: string | null;
    remaining: number;
    allCompleted: boolean;
  };
  expertRecommendations: ExpertLevelRecommendations | null;
}

function toView(items: RoadmapItem[], statuses: Map<number, "completed" | "in_progress" | "available" | "locked">, targetRole = "IT Specialist"): RoadmapItemView[] {
  const total = items.length;
  return items.map((item, index) => {
    const tier: "Basic" | "Intermediate" | "Advanced" =
      index < Math.ceil(total / 3)
        ? "Basic"
        : index < Math.ceil((total * 2) / 3)
          ? "Intermediate"
          : "Advanced";
    const studyInfo = generateDeterministicStudyContent(item.skillName, tier, targetRole);
    return {
      id: item.id,
      itemOrder: item.itemOrder,
      skillName: item.skillName,
      tier,
      dbStatus: item.status,
      displayStatus: statuses.get(item.id) ?? "locked",
      requiredLevel: item.requiredLevel,
      currentScore: item.currentScore,
      gap: item.gap,
      priority: item.priority,
      estimatedHours: item.estimatedHours,
      assessmentSessionId: item.assessmentSessionId,
      completedAt: item.completedAt ? item.completedAt.toISOString() : null,
      studyInfo,
    };
  });
}

async function loadView(userId: number, targetRole?: string | null): Promise<RoadmapView | null> {
  let effectiveRole: string | undefined = targetRole?.trim() || undefined;
  if (!effectiveRole) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { target_role: true, careerTarget: { select: { targetRole: true } } },
    });
    effectiveRole = user?.target_role?.trim() || user?.careerTarget?.targetRole?.trim() || undefined;
  }

  let active = await getActiveRoadmap(userId, effectiveRole);

  // If no roadmap exists yet in the database, automatically generate and persist it NOW!
  if (!active) {
    const roleTitle = effectiveRole || "Full Stack Developer";
    const role =
      (await prisma.roleCatalog.findFirst({
        where: { title: { equals: roleTitle, mode: "insensitive" }, status: "active" },
      })) ??
      (await prisma.roleCatalog.findFirst({ where: { status: "active" } }));

    if (role) {
      try {
        await createInitialRoadmap(userId, role, { generationSource: "profile" });
        active = await getActiveRoadmap(userId, role.title);
      } catch (err) {
        console.warn("[loadView] Auto-initialization error:", err);
      }
    }
  }
  if (!active) return null;

  // Repair status drift from persisted records before deriving display state.
  await reconcileRoadmap(active.roadmap.id, userId).catch(() => null);

  const [fresh, role] = await Promise.all([
    prisma.initialSkillRoadmap.findUnique({
      where: { id: active.roadmap.id },
      include: { itemsList: { orderBy: { itemOrder: "asc" } } },
    }),
    prisma.roleCatalog.findFirst({
      where: { title: { equals: active.roadmap.targetRole, mode: "insensitive" }, status: "active" },
    }),
  ]);
  if (!fresh) return null;

  let items = fresh.itemsList ?? [];
  // Guarantee that itemsList in the database is NEVER empty - populate from user skills
  if (items.length === 0) {
    const userSkills = await prisma.userSkill.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { skillName: true },
    });
    const candidateSkills = userSkills.map((s) => s.skillName.trim()).filter(Boolean);
    const skillsToSeed = candidateSkills;

    for (let i = 0; i < skillsToSeed.length; i++) {
      await prisma.roadmapItem.create({
        data: {
          initialRoadmapId: fresh.id,
          itemOrder: i,
          skillName: skillsToSeed[i],
          topicName: skillsToSeed[i],
          description: `Skill proficiency evaluation for ${skillsToSeed[i]}`,
          requiredLevel: 70,
          gap: 50,
          priority: "high",
          status: i === 0 ? "available" : "pending",
        },
      }).catch(() => null);
    }

    items = await prisma.roadmapItem.findMany({
      where: { initialRoadmapId: fresh.id },
      orderBy: { itemOrder: "asc" },
    });
  }

  const statuses = deriveItemStatuses(items);
  let viewItems = toView(items, statuses, fresh.targetRole);

  // Guarantee items: [] representing claimed profile skills if itemsList is empty
  if (viewItems.length === 0) {
    const userSkills = await prisma.userSkill.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { id: true, skillName: true, level: true },
    });
    if (userSkills.length > 0) {
      viewItems = userSkills.map((us, index) => {
        const tier: "Basic" | "Intermediate" | "Advanced" =
          index < Math.ceil(userSkills.length / 3)
            ? "Basic"
            : index < Math.ceil((userSkills.length * 2) / 3)
              ? "Intermediate"
              : "Advanced";
        const studyInfo = generateDeterministicStudyContent(us.skillName, tier, fresh.targetRole);
        return {
          id: us.id,
          itemOrder: index,
          skillName: us.skillName,
          tier,
          dbStatus: "pending",
          displayStatus: index === 0 ? "available" : "locked",
          requiredLevel: us.level === "advanced" ? 80 : us.level === "intermediate" ? 60 : 40,
          currentScore: 0,
          gap: 50,
          priority: "medium",
          estimatedHours: 5,
          assessmentSessionId: null,
          completedAt: null,
          studyInfo,
        };
      });
    }
  }

  const remaining = viewItems.filter((i) => i.dbStatus !== "completed" && i.dbStatus !== "skipped").length;
  const next = viewItems.find((i) => i.displayStatus === "available" || i.displayStatus === "in_progress");

  const expertRecommendations = role ? generateExpertLevelRecommendations(role) : null;

  return {
    roadmapId: fresh.id,
    title: fresh.title,
    targetRole: fresh.targetRole,
    version: fresh.version,
    status: fresh.status,
    generationSource: fresh.generationSource,
    generationStatus: fresh.generationStatus,
    evidenceHash: fresh.evidenceHash,
    generatedAt: fresh.generatedAt.toISOString(),
    totalItems: viewItems.length,
    completedItems: viewItems.filter((i) => i.dbStatus === "completed" || i.displayStatus === "completed").length,
    overallScore:
      viewItems.length > 0
        ? Math.round(viewItems.reduce((acc, i) => acc + Math.max(0, i.currentScore), 0) / viewItems.length)
        : 0,
    items: viewItems ?? [],
    sequentialGating: {
      nextItemOrder: next ? next.itemOrder : null,
      nextSkill: next ? next.skillName : null,
      remaining,
      allCompleted: remaining === 0 && viewItems.length > 0,
    },
    expertRecommendations,
  };
}

/** GET /api/skill-roadmap - read the active roadmap; nothing is generated. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  const url = new URL(req.url);
  const roleParam = (url.searchParams.get("targetRole") || "").trim().slice(0, 120) || undefined;

  try {
    const view = await loadView(session.id, roleParam);
    if (!view) return ok({ roadmap: null, needsGeneration: true });
    return ok({ roadmap: view, needsGeneration: false });
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * POST /api/skill-roadmap
 *   body: { targetRole?: string, adaptive?: boolean }
 *   - adaptive: regenerate the roadmap from persisted evidence (idempotent,
 *     evidence-hash based; never creates duplicate versions).
 *   - otherwise: create the initial roadmap (all items pending) when none is
 *     active; an existing active roadmap is returned untouched.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  const body = (await req.json().catch(() => null)) as { targetRole?: unknown; role?: unknown; adaptive?: unknown } | null;
  const roleParam =
    typeof body?.targetRole === "string"
      ? body.targetRole.trim().slice(0, 120)
      : typeof body?.role === "string"
        ? body.role.trim().slice(0, 120)
        : undefined;
  const adaptive = body?.adaptive === true;

  try {
    if (adaptive) {
      const outcome = await generateAdaptiveRoadmap(session.id, { trigger: "manual" });
      if (!outcome.roadmapId) {
        return fail(
          outcome.skippedReason === "no-target-role"
            ? "Select a target role first."
            : outcome.skippedReason === "no-user-skills"
              ? "Add at least one skill to your profile first - the roadmap assesses your recorded skills."
              : outcome.skippedReason === "role-not-found"
                ? "Role not found in the catalog."
                : `Roadmap not regenerated (${outcome.skippedReason}).`,
          400,
        );
      }
      const view = await loadView(session.id);
      return ok({ roadmap: view, adaptive: { created: outcome.created, skippedReason: outcome.skippedReason, version: outcome.version } });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { target_role: true, careerTarget: { select: { targetRole: true } } },
    });
    const targetRole = roleParam || user?.target_role || user?.careerTarget?.targetRole || "Full Stack Developer";
    if (!targetRole) return fail("Select a target role first. Go to your profile settings to set one.", 400);

    const [existingView, role] = await Promise.all([
      loadView(session.id, targetRole),
      prisma.roleCatalog.findFirst({
        where: { title: { equals: targetRole, mode: "insensitive" }, status: "active" },
      }),
    ]);
    if (existingView) return ok({ roadmap: existingView, created: false });
    const effectiveRole = role ?? (await prisma.roleCatalog.findFirst({ where: { status: "active" } }));
    if (!effectiveRole) return fail("No catalog roles found.", 404);

    await createInitialRoadmap(session.id, effectiveRole, { generationSource: "profile" });

    const view = await loadView(session.id, targetRole);
    return ok({ roadmap: view, created: true });
  } catch (e) {
    return prismaError(e);
  }
}
