import "server-only";

import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { profileIncompleteResponse } from "@/lib/profile-gate";
import { extractRoleEvaluatedScope } from "@/lib/target-role-curriculum";
import { nextStageCode, syncStageFlags } from "@/lib/skill-roadmap";
import { SKILL_TEST_QUESTION_COUNT } from "@/lib/testConfig";
import { normKey } from "@/lib/normalization";
import type { RoleSkillSchema } from "@/lib/skill-engine/crossRoleMatcher";
import type { Prisma } from "@prisma/client";

export const runtime = "nodejs";

export interface IndividualSkillTestItem {
  id: string;
  skillName: string;
  category: "mustHave" | "goodToHave" | "coreTopics";
  completed: boolean;
  score?: number;
}

export interface UserRoadmapTrack {
  trackId: string;
  phaseNumber: number;
  targetRoleId: string;
  targetRoleName: string;
  individualTests: IndividualSkillTestItem[];
  final50MarkTestCompleted: boolean;
  final50MarkScore?: number;
  // Persisted stage-architecture fields (schema-backed, synced on read).
  stageCode?: string | null;
  stageType?: "BASELINE_PROFILE" | "CUSTOM_AI_ORDERED";
  stageStatus?: "IN_PROGRESS" | "COMPLETED";
  isFinalExamUnlocked?: boolean;
  isFinalExamCompleted?: boolean;
}

type Scope = { mustHave: string[]; goodToHave: string[]; coreTopics: string[] };

const VALID_CATEGORIES: IndividualSkillTestItem["category"][] = ["mustHave", "goodToHave", "coreTopics"];

/**
 * Maps a single RoleCatalog row into a clean RoleSkillSchema.
 * Strictly uses only mustHave, goodToHave, and coreTopics.
 */
function toRoleSkillSchema(role: {
  id: number;
  title: string;
  skillRequirements?: unknown;
  essentialSkills?: unknown;
  recommendedSkills?: unknown;
  coreTopics?: unknown;
}): RoleSkillSchema {
  const scope = extractRoleEvaluatedScope(role);
  return {
    id: String(role.id),
    roleName: role.title,
    mustHave: scope.mustHave,
    goodToHave: scope.goodToHave,
    coreTopics: scope.coreTopics,
  };
}

/**
 * Determine category (mustHave, goodToHave, or coreTopics) for a skill given a role scope.
 */
function resolveCategory(
  skillName: string,
  scope: Scope
): "mustHave" | "goodToHave" | "coreTopics" {
  const key = normKey(skillName);
  if (scope.mustHave.some((s) => normKey(s) === key)) return "mustHave";
  if (scope.coreTopics.some((s) => normKey(s) === key)) return "coreTopics";
  if (scope.goodToHave.some((s) => normKey(s) === key)) return "goodToHave";
  return "coreTopics";
}

type StageRoadmapRow = Prisma.InitialSkillRoadmapGetPayload<{ include: { itemsList: true } }>;

/**
 * Highest stored roadmap version for a user (optionally scoped to one role).
 * The UNIQUE (user, target_role, version) constraint spans ALL roadmap sources,
 * so stage creation must share that version namespace, not just the stage rows.
 */
async function maxVersionFor(userId: number, targetRole?: string): Promise<number> {
  const agg = await prisma.initialSkillRoadmap.aggregate({
    where: targetRole ? { userId, targetRole } : { userId },
    _max: { version: true },
  });
  return agg._max.version ?? 0;
}

/**
 * Create a roadmap row without ever colliding on the UNIQUE
 * (user, target_role, version) constraint: on a P2002 rejection the version is
 * re-read from the DB (a row may have been created concurrently) and the
 * insert is retried once.
 */
async function createRoadmapSafely(
  pickVersion: () => Promise<number>,
  build: (version: number) => Prisma.InitialSkillRoadmapUncheckedCreateInput
): Promise<Prisma.InitialSkillRoadmapGetPayload<Record<string, never>>> {
  const attempt = async () =>
    prisma.initialSkillRoadmap.create({
      data: { ...build(await pickVersion()) },
    });
  try {
    return await attempt();
  } catch (e) {
    if (!(typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002")) throw e;
    return await attempt();
  }
}

/**
 * Only genuine STAGE roadmaps surface in the Skill Test Roadmap:
 *  - "profile"     -> Stage 1 (auto-generated from the profile skills)
 *  - "custom-track"-> Stage 2+ (created by the inline Stage Builder)
 *  - "role-change"/"manual" -> baseline restatements (still stage-like)
 * Internal artifacts ("mastery" adaptive focus roadmaps, "target-role"
 * phase-2 curriculum roadmaps) are NOT stages and must never render as one.
 */
const NON_STAGE_SOURCES = ["mastery", "target-role"] as const;

async function fetchStageRoadmaps(userId: number): Promise<StageRoadmapRow[]> {
  return prisma.initialSkillRoadmap.findMany({
    where: { userId, generationSource: { notIn: [...NON_STAGE_SOURCES] } },
    orderBy: [{ version: "asc" }, { id: "asc" }],
    include: {
      itemsList: {
        orderBy: { itemOrder: "asc" },
      },
    },
  });
}

/**
 * STAGE 1 ROADMAP creation (unique stage ID).
 * The first time the user enters the Skill Test area, one Stage 1 roadmap is
 * generated with an individual test node for EVERY SINGLE existing skill
 * recorded in the user's profile (never sliced). Stage 1 is also kept
 * synchronized whenever the profile skill list changes.
 */
async function ensureStageRoadmaps(
  userId: number,
  userProfileSkills: string[],
  targetScope: Scope,
  userDefaultRoleName: string
): Promise<StageRoadmapRow[]> {
  const existingRoadmaps = await fetchStageRoadmaps(userId);

  if (existingRoadmaps.length === 0) {
    const skillsToUse =
      userProfileSkills.length > 0 ? userProfileSkills : [...targetScope.mustHave, ...targetScope.coreTopics];

    const stageCode = await nextStageCode(userId);
    const newRoadmap = await createRoadmapSafely(
      // The version namespace is shared with internal ("mastery"/"target-role")
      // roadmap rows: never reuse a version already taken for this user+role.
      () => maxVersionFor(userId, userDefaultRoleName).then((max) => max + 1),
      (version) => ({
        userId,
        version,
        targetRole: userDefaultRoleName,
        title: `Stage 1 Roadmap - ${userDefaultRoleName}`,
        generationSource: "profile",
        status: "active",
        items: skillsToUse,
        totalItems: skillsToUse.length,
        completedItems: 0,
        // Stage architecture: Stage 1 = profile-based baseline holding ALL
        // profile skills under its own unique Stage ID.
        stageCode,
        stageNumber: 1,
        stageType: "BASELINE_PROFILE",
        selectedSkills: skillsToUse,
        stageStatus: "IN_PROGRESS",
      })
    );

    for (let i = 0; i < skillsToUse.length; i++) {
      const sName = skillsToUse[i];
      const cat = resolveCategory(sName, targetScope);
      await prisma.roadmapItem.create({
        data: {
          initialRoadmapId: newRoadmap.id,
          itemOrder: i,
          skillName: sName,
          topicName: sName,
          description: cat,
          category: cat,
          totalMarks: SKILL_TEST_QUESTION_COUNT,
          requiredLevel: 70,
          gap: 50,
          priority: "high",
          status: "pending",
        },
      }).catch(() => null);
    }

    return fetchStageRoadmaps(userId);
  }

  // Synchronize Stage 1 with userProfileSkills if the profile changed.
  const track1 = existingRoadmaps[0];
  if (track1 && userProfileSkills.length > 0) {
    const existingItemNames = new Set(track1.itemsList.map((it) => normKey(it.skillName)));
    const profileSkillKeys = new Set(userProfileSkills.map(normKey));

    const missingFromTrack1 = userProfileSkills.filter((s) => !existingItemNames.has(normKey(s)));
    const obsoleteInTrack1 = track1.itemsList.filter(
      (it) => !profileSkillKeys.has(normKey(it.skillName)) && it.currentScore < 50
    );

    if (missingFromTrack1.length > 0 || obsoleteInTrack1.length > 0) {
      // Delete obsolete non-assessed items
      if (obsoleteInTrack1.length > 0) {
        await prisma.roadmapItem.deleteMany({
          where: { id: { in: obsoleteInTrack1.map((it) => it.id) } },
        }).catch(() => null);
      }

      // Add newly added profile skills
      const currentCount = await prisma.roadmapItem.count({
        where: { initialRoadmapId: track1.id },
      });

      for (let i = 0; i < missingFromTrack1.length; i++) {
        const sName = missingFromTrack1[i];
        const cat = resolveCategory(sName, targetScope);
        await prisma.roadmapItem.create({
          data: {
            initialRoadmapId: track1.id,
            itemOrder: currentCount + i,
            skillName: sName,
            topicName: sName,
            description: cat,
            category: cat,
            totalMarks: SKILL_TEST_QUESTION_COUNT,
            requiredLevel: 70,
            gap: 50,
            priority: "high",
            status: "pending",
          },
        }).catch(() => null);
      }

      // Update Stage 1 items array and total count
      const updatedItems = await prisma.roadmapItem.findMany({
        where: { initialRoadmapId: track1.id },
        orderBy: { itemOrder: "asc" },
      });

      await prisma.initialSkillRoadmap.update({
        where: { id: track1.id },
        data: {
          items: updatedItems.map((it) => it.skillName),
          totalItems: updatedItems.length,
          // Keep the stage's selectedSkills in lockstep with its item list.
          selectedSkills: updatedItems.map((it) => it.skillName),
        },
      }).catch(() => null);

      return fetchStageRoadmaps(userId);
    }
  }

  return existingRoadmaps;
}

interface FinalSessionRow {
  id: number;
  role: string | null;
  score: number | null;
  answers: Prisma.JsonValue | null;
}

/**
 * Locate the submitted Finalized 50-Mark Exam for ONE stage.
 * Exams created by POST /api/skill-tests/final-assessment always carry
 * `answers.roadmapId`, so the exam is matched to its own unique stage ID
 * first. The role-name fallback only applies to legacy sessions when the
 * exam carries no stage reference and that role maps to exactly one stage.
 */
function findFinalForTrack(
  track: { id: number; targetRole: string },
  finalSessions: FinalSessionRow[],
  roleIsUnique: boolean
): FinalSessionRow | undefined {
  for (const fs of finalSessions) {
    const ans = fs.answers as Record<string, unknown> | null;
    if (ans && ans.roadmapId != null && Number(ans.roadmapId) === track.id) return fs;
  }
  if (!roleIsUnique) return undefined;
  for (const fs of finalSessions) {
    if (normKey(fs.role || "") === normKey(track.targetRole)) return fs;
  }
  return undefined;
}

/** Load every submitted Finalized 50-Mark Exam session for the user. */
async function fetchFinalSessions(userId: number): Promise<FinalSessionRow[]> {
  return prisma.skillTestSession.findMany({
    where: { userId, skill: "final-assessment", status: "submitted" },
    select: { id: true, role: true, score: true, answers: true, submittedAt: true },
    orderBy: { submittedAt: "desc" },
  });
}

type ProfileContext = {
  userDefaultRoleId: string;
  userDefaultRoleName: string;
  targetScope: Scope;
  stageRoadmaps: StageRoadmapRow[];
  userProfileSkills: string[];
  allRoles: RoleSkillSchema[];
};

/**
 * Shared per-user profile + stage context: profile skills, default role and
 * the ensured stage roadmaps used by both GET and POST.
 */
async function loadProfileContext(
  userId: number
): Promise<ProfileContext> {
  const [user, userSkills, allRoleRows] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        target_role: true,
        careerTarget: { select: { targetRole: true } },
      },
    }),
    prisma.userSkill.findMany({
      where: { userId },
      orderBy: { createdAt: "asc" },
      select: { id: true, skillName: true },
    }),
    prisma.roleCatalog.findMany({
      where: { status: "active" },
      orderBy: { title: "asc" },
      select: {
        id: true,
        title: true,
        skillRequirements: true,
        essentialSkills: true,
        recommendedSkills: true,
        coreTopics: true,
      },
    }),
  ]);

  const allRoles: RoleSkillSchema[] = allRoleRows.map(toRoleSkillSchema);
  const targetRoleName =
    user?.target_role?.trim() ||
    user?.careerTarget?.targetRole?.trim() ||
    "Full Stack Developer";

  const targetRoleObj =
    allRoles.find(
      (r) => r.roleName.toLowerCase() === targetRoleName.toLowerCase()
    ) || allRoles[0];

  const userDefaultRoleId = targetRoleObj?.id || (allRoles[0] ? allRoles[0].id : "1");
  const userDefaultRoleName = targetRoleObj?.roleName || targetRoleName;
  const userProfileSkills = userSkills.map((s) => s.skillName.trim()).filter(Boolean);

  const targetScope: Scope = targetRoleObj
    ? {
        mustHave: targetRoleObj.mustHave,
        goodToHave: targetRoleObj.goodToHave,
        coreTopics: targetRoleObj.coreTopics,
      }
    : { mustHave: [], goodToHave: [], coreTopics: [] };

  const stageRoadmaps = await ensureStageRoadmaps(
    userId,
    userProfileSkills,
    targetScope,
    userDefaultRoleName
  );

  return {
    userDefaultRoleId,
    userDefaultRoleName,
    targetScope,
    stageRoadmaps,
    userProfileSkills,
    allRoles,
  };
}

/**
 * GET /api/skill-roadmap/tracks
 * Strictly per-user data isolation. Returns the sequential Stage-Based Skill
 * Test Roadmap for the authenticated user - automatically generating Stage 1
 * (ALL profile skills) on first entry, and keeping Stage 1 synchronized.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  try {
    const userId = session.id;

    const [context, submittedSessions, finalSessions] = await Promise.all([
      loadProfileContext(userId),
      prisma.skillTestSession.findMany({
        where: {
          userId,
          status: "submitted",
        },
        select: {
          id: true,
          skill: true,
          role: true,
          score: true,
          submittedAt: true,
          // Stage linkage for the per-stage best-score isolation map below.
          roadmapId: true,
        },
        orderBy: { submittedAt: "desc" },
      }),
      fetchFinalSessions(userId),
    ]);

    const { stageRoadmaps, userDefaultRoleId, userDefaultRoleName, userProfileSkills } = context;

    // Lazy self-heal: persist the derived stage flags (final-exam unlock /
    // completion / stage status) so the schema-backed fields stay truthful
    // even for rows created before these columns existed.
    await syncStageFlags(userId).catch(() => null);

    // Fast lookup for best score per skill PER STAGE (roadmapId + skillName)
    // This ensures stage isolation - completing React in Stage 1 doesn't mark it complete in Stage 2
    const bestScoreByStageSkill = new Map<string, number>();
    for (const sess of submittedSessions) {
      if (sess.skill && sess.score !== null && sess.roadmapId !== null) {
        const k = `${normKey(String(sess.roadmapId))}:${normKey(sess.skill)}`;
        const cur = bestScoreByStageSkill.get(k) ?? -1;
        if (sess.score > cur) bestScoreByStageSkill.set(k, sess.score);
      }
    }

    // How many stages share a role - governs legacy role-name fallback only.
    const roleCount = new Map<string, number>();
    for (const track of stageRoadmaps) {
      const key = normKey(track.targetRole);
      roleCount.set(key, (roleCount.get(key) ?? 0) + 1);
    }

    // Build UserRoadmapTrack[] (one entry per unique Stage ID). The displayed
    // stage number is the 1-based ordinal across the stage-ordered list - the
    // stored `version` may carry gaps left by internal (non-stage) rows.
    const tracks: UserRoadmapTrack[] = stageRoadmaps.map((track, stageIndex) => {
      const roleIsUnique = (roleCount.get(normKey(track.targetRole)) ?? 0) === 1;
      const matchingFinal = findFinalForTrack(
        { id: Number(track.id), targetRole: track.targetRole },
        finalSessions,
        roleIsUnique
      );

      // Categories resolve against the stage's OWN target role scope first.
      const trackRoleObj = context.allRoles.find(
        (r) => r.roleName.toLowerCase() === track.targetRole.toLowerCase()
      );
      const trackScope: Scope = trackRoleObj
        ? {
            mustHave: trackRoleObj.mustHave,
            goodToHave: trackRoleObj.goodToHave,
            coreTopics: trackRoleObj.coreTopics,
          }
        : context.targetScope;

      const individualTests: IndividualSkillTestItem[] = track.itemsList.map((item) => {
        const itemKey = normKey(item.skillName);
        const stageSkillKey = `${normKey(String(track.id))}:${itemKey}`;
        const hasScore = bestScoreByStageSkill.get(stageSkillKey);
        const isCompleted =
          item.status === "completed" ||
          item.assessed ||
          item.currentScore > 0 ||
          hasScore !== undefined ||
          item.assessmentSessionId !== null;

        const finalScore = Math.max(item.currentScore || 0, hasScore ?? 0);

        let cat: "mustHave" | "goodToHave" | "coreTopics" = "coreTopics";
        if (
          item.category === "mustHave" ||
          item.category === "goodToHave" ||
          item.category === "coreTopics"
        ) {
          // Schema-backed strict category (preferred source).
          cat = item.category;
        } else if (
          item.description === "mustHave" ||
          item.description === "goodToHave" ||
          item.description === "coreTopics"
        ) {
          // Legacy rows stored the category in `description`.
          cat = item.description;
        } else {
          cat = resolveCategory(item.skillName, trackScope);
        }

        return {
          id: String(item.id),
          skillName: item.skillName,
          category: cat,
          completed: isCompleted,
          score: isCompleted ? finalScore : undefined,
        };
      });

      const final50Completed = Boolean(matchingFinal);
      const final50Score = matchingFinal
        ? Math.round(((matchingFinal.score ?? 0) / 100) * 50)
        : undefined;

      return {
        trackId: String(track.id),
        phaseNumber: stageIndex + 1,
        targetRoleId: String(track.targetRoleId || track.id),
        targetRoleName: track.targetRole,
        individualTests,
        final50MarkTestCompleted: final50Completed,
        final50MarkScore: final50Score,
        // Persisted stage-architecture fields (synced above).
        stageCode: track.stageCode,
        stageType: track.stageType as UserRoadmapTrack["stageType"],
        stageStatus: track.stageStatus as UserRoadmapTrack["stageStatus"],
        isFinalExamUnlocked: track.isFinalExamUnlocked,
        isFinalExamCompleted: track.isFinalExamCompleted,
      };
    });

    return ok({
      tracks,
      userDefaultRoleId,
      userDefaultRoleName,
      userProfileSkills,
      allRoles: context.allRoles,
    });
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * POST /api/skill-roadmap/tracks
 * Inline Stage Builder action: creates the NEXT Stage (2, 3, ...) with a new
 * unique Stage ID for the authenticated user. AI ordering happens upstream
 * (prioritizeSkillsForRoadmap) - the client posts the AI-ordered skills.
 * Server-side progression gate: the previous stage's Finalized 50-Mark Exam
 * must be completed before a new stage may be created.
 */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const gate = await profileIncompleteResponse(req, session);
  if (gate) return gate;

  const body = (await req.json().catch(() => null)) as {
    targetRoleId?: string;
    targetRoleName?: string;
    orderedSkills?: Array<{
      skillName: string;
      category: "mustHave" | "goodToHave" | "coreTopics";
    }>;
  } | null;

  const orderedSkills = (body?.orderedSkills ?? [])
    .filter(
      (s): s is { skillName: string; category: IndividualSkillTestItem["category"] } =>
        Boolean(s) &&
        typeof s.skillName === "string" &&
        s.skillName.trim().length > 0 &&
        VALID_CATEGORIES.includes(s.category)
    )
    .map((s) => ({ skillName: s.skillName.trim(), category: s.category }));

  if (
    !body?.targetRoleName ||
    orderedSkills.length === 0
  ) {
    return fail("Invalid roadmap track creation payload.", 400);
  }

  try {
    const userId = session.id;

    const context = await loadProfileContext(userId);
    const existingRoadmaps = context.stageRoadmaps;

    // ── Stage progression gate ───────────────────────────────────────
    // A new Stage may only be created when the current (latest) stage has
    // completed its Finalized 50-Mark Exam. Stage 1 is auto-generated above
    // when missing, so a stage always exists to gate on.
    const latestTrack = existingRoadmaps[existingRoadmaps.length - 1];
    const finalSessions = await fetchFinalSessions(userId);
    const latestFinalDone = latestTrack
      ? Boolean(
          findFinalForTrack(
            { id: Number(latestTrack.id), targetRole: latestTrack.targetRole },
            finalSessions,
            false
          )
        )
      : false;

    if (!latestFinalDone) {
      return fail(
        "Complete the current stage's Finalized 50-Mark Exam before creating the next stage roadmap.",
        409,
        { stageProgressionLocked: true }
      );
    }

    // Stored version must (a) sort after every existing stage row so the new
    // stage renders last, and (b) skip any version already taken by internal
    // ("mastery"/"target-role") roadmap rows, which share the same UNIQUE
    // (user, target_role, version) namespace.
    const displayStageNumber = existingRoadmaps.length + 1;
    const targetRoleName = body.targetRoleName.trim();

    const stageCode = await nextStageCode(userId);
    const createdTrack = await createRoadmapSafely(
      async () =>
        Math.max(
          latestTrack?.version ?? 0,
          await maxVersionFor(userId),
          await maxVersionFor(userId, targetRoleName)
        ) + 1,
      (version) => ({
        userId,
        version,
        targetRole: targetRoleName,
        title: `Stage ${displayStageNumber} Roadmap - ${targetRoleName}`,
        generationSource: "custom-track",
        status: "active",
        items: orderedSkills.map((s) => s.skillName),
        totalItems: orderedSkills.length,
        completedItems: 0,
        // Stage architecture: Stage 2+ = user-customized, AI-ordered stage
        // holding exactly the skills the user searched/selected.
        stageCode,
        stageNumber: displayStageNumber,
        stageType: "CUSTOM_AI_ORDERED",
        selectedSkills: orderedSkills.map((s) => s.skillName),
        stageStatus: "IN_PROGRESS",
      })
    );

    for (let i = 0; i < orderedSkills.length; i++) {
      const item = orderedSkills[i];
      await prisma.roadmapItem.create({
        data: {
          initialRoadmapId: createdTrack.id,
          itemOrder: i,
          skillName: item.skillName,
          topicName: item.skillName,
          description: item.category,
          category: item.category,
          totalMarks: SKILL_TEST_QUESTION_COUNT,
          requiredLevel: 70,
          gap: 50,
          priority: "high",
          status: "pending",
        },
      });
    }

    const items = await prisma.roadmapItem.findMany({
      where: { initialRoadmapId: createdTrack.id },
      orderBy: { itemOrder: "asc" },
    });

    const track: UserRoadmapTrack = {
      trackId: String(createdTrack.id),
      phaseNumber: displayStageNumber,
      targetRoleId: body.targetRoleId || String(createdTrack.id),
      targetRoleName: createdTrack.targetRole,
      individualTests: items.map((it) => ({
        id: String(it.id),
        skillName: it.skillName,
        category: (it.category as "mustHave" | "goodToHave" | "coreTopics") || "coreTopics",
        completed: false,
        score: undefined,
      })),
      final50MarkTestCompleted: false,
      // Persisted stage-architecture fields for the newly created stage.
      stageCode: createdTrack.stageCode,
      stageType: createdTrack.stageType as UserRoadmapTrack["stageType"],
      stageStatus: createdTrack.stageStatus as UserRoadmapTrack["stageStatus"],
      isFinalExamUnlocked: createdTrack.isFinalExamUnlocked,
      isFinalExamCompleted: createdTrack.isFinalExamCompleted,
    };

    return ok({ track });
  } catch (e) {
    return prismaError(e);
  }
}
