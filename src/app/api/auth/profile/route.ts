import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { formatZodError, schemas } from "@/lib/validation";
import { rateLimit } from "@/lib/rate-limit";
import { stripPassword } from "@/server/auth/session";
import { awardKeyedXpInTx } from "@/lib/awards";
import { computeProfileCompletionServer, isProfileFullyComplete } from "@/lib/profile-completion";
import { normKey } from "@/lib/normalization";
import type { Prisma } from "@prisma/client";

/** The user payload `/api/auth/profile` reads (fields + relations). */
type ProfileUserRow = Prisma.UserGetPayload<{
  include: { userSkills: { include: { skill: true } }; careerTarget: true };
}>;
function normalizeName(v: string): string {
  return v.toLowerCase().trim().replace(/[^a-z0-9+#. ]/g, "").replace(/\s+/g, " ").trim();
}

/** GET /api/auth/profile - full profile; PATCH /api/auth/profile - validated update. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      include: {
        userSkills: { include: { skill: true } },
        careerTarget: true,
      },
    });
    if (!user) return unauthorized();

    const u: ProfileUserRow = user;
    const stripped = stripPassword(u);
    const finalSkills = (u.userSkills || []).map((us) => ({
      name: us.skill.name,
      level: us.level,
    }));
    const skillNames = finalSkills.map((s) => s.name);
    const targetRole = u.target_role || u.careerTarget?.targetRole || null;
    const completion = computeProfileCompletionServer({
      ...stripped,
      target_role: targetRole,
      targetRole: targetRole,
      current_skills: finalSkills,
      existingSkills: skillNames,
      skills: finalSkills,
    });
    return ok({
      ...stripped,
      target_role: targetRole,
      targetRole: targetRole,
      current_skills: finalSkills,
      existingSkills: skillNames,
      skills: finalSkills,
      profileCompletion: completion.pct,
      is_profile_complete: completion.isComplete,
      isProfileComplete: completion.isComplete,
      onboarded: completion.isComplete,
    });
  } catch (e) {
    return prismaError(e);
  }
}

export async function PATCH(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = await req.json().catch(() => null);
  const parsed = schemas.profileUpdate.safeParse(body);
  if (!parsed.success) return fail("Validation failed", 400, formatZodError(parsed.error));

  try {
    if (parsed.data.username) {
      const clash = await prisma.user.findFirst({
        where: { username: parsed.data.username, id: { not: session.id } },
        select: { id: true },
      });
      if (clash) return fail("Username is already taken.", 409);
    }

    const rawSkillsInput =
      parsed.data.current_skills ??
      parsed.data.existingSkills ??
      parsed.data.skills ??
      (body as Record<string, unknown> | null)?.current_skills ??
      (body as Record<string, unknown> | null)?.existingSkills ??
      (body as Record<string, unknown> | null)?.skills;

    let normalizedSkills: { name: string; level: string | null }[] | undefined = undefined;
    if (rawSkillsInput !== undefined && Array.isArray(rawSkillsInput)) {
      normalizedSkills = rawSkillsInput
        .map((s) => {
          if (typeof s === "string") return { name: s.trim(), level: "Beginner" };
          if (s && typeof s === "object" && "name" in s && typeof s.name === "string") {
            return { name: s.name.trim(), level: (s.level as string | null) ?? "Beginner" };
          }
          return null;
        })
        .filter((s): s is { name: string; level: string } => Boolean(s && s.name.length > 0));
    }

    const targetRoleRaw =
      parsed.data.targetRole ??
      parsed.data.target_role ??
      (body as Record<string, unknown> | null)?.targetRole ??
      (body as Record<string, unknown> | null)?.target_role;
    const targetRoleInput: string | undefined =
      typeof targetRoleRaw === "string" ? targetRoleRaw.trim() : undefined;

    // Build user update object strictly with known User table columns
    const userUpdateData: Prisma.UserUpdateInput = {};
    if (targetRoleInput !== undefined) userUpdateData.target_role = targetRoleInput;
    if (parsed.data.name !== undefined) userUpdateData.name = parsed.data.name;
    if (parsed.data.username !== undefined) userUpdateData.username = parsed.data.username;
    if (parsed.data.phone !== undefined) userUpdateData.phone = parsed.data.phone;
    if (parsed.data.location !== undefined) userUpdateData.location = parsed.data.location;
    if (parsed.data.bio !== undefined) userUpdateData.bio = parsed.data.bio;
    if (parsed.data.linkedin_url !== undefined) userUpdateData.linkedin_url = parsed.data.linkedin_url;
    if (parsed.data.github_url !== undefined) userUpdateData.github_url = parsed.data.github_url;
    if (parsed.data.education_status !== undefined) userUpdateData.education_status = parsed.data.education_status;
    if (parsed.data.degree !== undefined) userUpdateData.degree = parsed.data.degree;
    if (parsed.data.college !== undefined) userUpdateData.college = parsed.data.college;
    if (parsed.data.graduation_year !== undefined) userUpdateData.graduation_year = parsed.data.graduation_year;
    if (parsed.data.profile_image !== undefined) userUpdateData.profile_image = parsed.data.profile_image;

    const updated = await prisma.$transaction(async (tx) => {
      // 1. Update CareerTarget (targetRole and skills)
      if (targetRoleInput !== undefined || normalizedSkills !== undefined) {
        const existingCareer = await tx.careerTarget.findUnique({ where: { userId: session.id } });
        const finalRole: string | null = targetRoleInput !== undefined ? targetRoleInput : (existingCareer?.targetRole ?? null);
        const skillNames = normalizedSkills !== undefined ? normalizedSkills.map((s) => s.name) : (existingCareer?.skills ?? []);

        if (existingCareer) {
          await tx.careerTarget.update({
            where: { userId: session.id },
            data: {
              targetRole: finalRole,
              ...(normalizedSkills !== undefined ? { skills: skillNames } : {}),
            },
          });
        } else {
          await tx.careerTarget.create({
            data: {
              userId: session.id,
              targetRole: finalRole,
              skills: skillNames,
            },
          });
        }
      }

      // 2. Update current_skills via UserSkill -> Skill catalog
      if (normalizedSkills !== undefined) {
        const incoming = new Map(
          normalizedSkills.map((s) => [normalizeName(s.name), { name: s.name, level: s.level ?? null }])
        );

        // Find or create skills in the catalog
        const skillRecords: { skillId: number; name: string; level: string | null }[] = [];
        for (const [normKey, skill] of incoming) {
          let skillRow = await tx.skill.findUnique({
            where: { normalizedName: normKey },
            select: { id: true, name: true },
          });

          if (!skillRow) {
            skillRow = await tx.skill.create({
              data: { name: skill.name, normalizedName: normKey },
              select: { id: true, name: true },
            });
          }

          // Auto-sync into SkillCatalog (source: user_profile)
          await tx.skillCatalog.upsert({
            where: { name: skill.name },
            create: {
              name: skill.name,
              category: "user_profile",
              status: "active",
            },
            update: {},
          }).catch(() => null);

          skillRecords.push({
            skillId: skillRow.id,
            name: skillRow.name,
            level: skill.level,
          });
        }

        // Delete all existing user_skills for this user
        await tx.userSkill.deleteMany({ where: { userId: session.id } });

        // Create new associations
        if (skillRecords.length > 0) {
          await tx.userSkill.createMany({
            data: skillRecords.map((s) => ({
              userId: session.id,
              skillId: s.skillId,
              skillName: s.name,
              level: s.level,
              source: "manual",
            })),
          });

          // Award skills update XP (25) - one-time per user
          await awardKeyedXpInTx(tx, {
            userId: session.id,
            type: "skills_update",
            amount: 25,
            idempotencyKey: `skills_update:${session.id}`,
          });

          // Synchronize Track 1 with user profile skills immediately
          const track1 = await tx.initialSkillRoadmap.findFirst({
            where: { userId: session.id, version: 1 },
            include: { itemsList: true },
          });
          if (track1) {
            const skillNames = skillRecords.map((s) => s.name);
            await tx.initialSkillRoadmap.update({
              where: { id: track1.id },
              data: {
                items: skillNames,
                totalItems: skillNames.length,
              },
            });

            const newSkillKeys = new Set(skillNames.map((s) => normKey(s)));
            const obsoleteItems = track1.itemsList.filter(
              (it) => !newSkillKeys.has(normKey(it.skillName)) && it.currentScore < 50
            );
            if (obsoleteItems.length > 0) {
              await tx.roadmapItem.deleteMany({
                where: { id: { in: obsoleteItems.map((it) => it.id) } },
              });
            }

            const existingKeys = new Set(track1.itemsList.map((it) => normKey(it.skillName)));
            const missingSkills = skillNames.filter((s) => !existingKeys.has(normKey(s)));
            const currentItemCount = await tx.roadmapItem.count({ where: { initialRoadmapId: track1.id } });

            for (let i = 0; i < missingSkills.length; i++) {
              await tx.roadmapItem.create({
                data: {
                  initialRoadmapId: track1.id,
                  itemOrder: currentItemCount + i,
                  skillName: missingSkills[i],
                  topicName: missingSkills[i],
                  description: "mustHave",
                  requiredLevel: 70,
                  gap: 50,
                  priority: "high",
                  status: "pending",
                },
              }).catch(() => null);
            }
          }
        }
      }

      // 3. Apply user profile fields to User table
      if (Object.keys(userUpdateData).length > 0) {
        await tx.user.update({ where: { id: session.id }, data: userUpdateData });
      }

      // 4. Award profile completion XP (50 XP) if core profile is fully complete
      const updatedUser = await tx.user.findUnique({
        where: { id: session.id },
        select: {
          name: true, email: true, phone: true, location: true, education_status: true,
          degree: true, college: true, graduation_year: true, target_role: true,
          careerTarget: { select: { targetRole: true, skills: true } },
          userSkills: { select: { id: true, skillName: true } },
        },
      });

      const isProfileComplete = isProfileFullyComplete(updatedUser || {});

      if (isProfileComplete) {
        await awardKeyedXpInTx(tx, {
          userId: session.id,
          type: "profile_complete",
          amount: 50,
          idempotencyKey: `profile_complete:${session.id}`,
        });
      }

      // 5. Return fresh updated user with skills and careerTarget directly from tx
      return tx.user.findUnique({
        where: { id: session.id },
        include: {
          userSkills: { include: { skill: true } },
          careerTarget: true,
        },
      });
    });

    if (!updated) return unauthorized();

    // Achievements: evaluate once the commit lands
    try {
      const { checkAndUnlockAchievements } = await import("@/lib/achievements");
      await checkAndUnlockAchievements(session.id);
    } catch { /* best-effort */ }

    const u: ProfileUserRow = updated;
    const stripped = stripPassword(u);
    const finalSkills = (u.userSkills || []).map((us) => ({
      name: us.skill.name,
      level: us.level,
    }));
    const skillNames = finalSkills.map((s) => s.name);
    const targetRole = u.target_role || u.careerTarget?.targetRole || null;
    const completion = computeProfileCompletionServer({
      ...stripped,
      target_role: targetRole,
      targetRole: targetRole,
      current_skills: finalSkills,
      existingSkills: skillNames,
      skills: finalSkills,
    });
    return ok({
      ...stripped,
      target_role: targetRole,
      targetRole: targetRole,
      current_skills: finalSkills,
      existingSkills: skillNames,
      skills: finalSkills,
      profileCompletion: completion.pct,
      is_profile_complete: completion.isComplete,
      isProfileComplete: completion.isComplete,
      onboarded: completion.isComplete,
    });
  } catch (e) {
    return prismaError(e);
  }
}