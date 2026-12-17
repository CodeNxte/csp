import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { extractRoleEvaluatedScope } from "@/lib/target-role-curriculum";

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.id },
      select: { target_role: true, userSkills: true },
    });
    const url = new URL(req.url);
    const targetRole = url.searchParams.get("role") || user?.target_role || "Full Stack Developer";
    const scope = await extractRoleEvaluatedScope(targetRole);

    const sessions = await prisma.skillTestSession.findMany({
      where: { userId: session.id },
      orderBy: { startedAt: "desc" },
      take: 60,
    });

    const userSkillNames = new Set(
      (user?.userSkills ?? []).map((s) => s.skillName.toLowerCase()),
    );

    const stages = [
      {
        id: 1,
        stage: 1,
        title: "Core Foundations",
        description: `Essential skills required for ${scope.roleTitle}`,
        skills: scope.mustHave.slice(0, 4),
        unlocked: true,
      },
      {
        id: 2,
        stage: 2,
        title: "Applied Stack & Tooling",
        description: "Recommended technologies and real-world workflows",
        skills: (scope.goodToHave.length ? scope.goodToHave : scope.coreTopics).slice(0, 4),
        unlocked: true,
      },
      {
        id: 3,
        stage: 3,
        title: "Architecture & Interview Mastery",
        description: "Deep dive topics and 50-Mark Final Readiness Exam",
        skills: scope.coreTopics.slice(0, 4),
        unlocked: true,
      },
    ].map((st) => {
      const skillStatus = st.skills.map((skillName) => {
        const passedSession = sessions.find(
          (s) => s.skill.toLowerCase() === skillName.toLowerCase() && s.status === "completed" && (s.score ?? 0) >= 60,
        );
        const latestSession = sessions.find(
          (s) => s.skill.toLowerCase() === skillName.toLowerCase() && s.status === "completed",
        );
        return {
          name: skillName,
          passed: Boolean(passedSession),
          bestScore: passedSession?.score ?? latestSession?.score ?? null,
          inProfile: userSkillNames.has(skillName.toLowerCase()),
        };
      });
      const completedCount = skillStatus.filter((s) => s.passed).length;
      return {
        ...st,
        skills: skillStatus,
        completedCount,
        totalSkills: skillStatus.length,
        progressPct: skillStatus.length ? Math.round((completedCount / skillStatus.length) * 100) : 0,
      };
    });

    return ok({
      targetRole: scope.roleTitle,
      stages,
      recentSessions: sessions.slice(0, 12).map((s) => ({
        id: s.id,
        skill: s.skill,
        difficulty: s.difficulty,
        score: s.score,
        status: s.status,
        totalQuestions: s.totalQuestions,
        submittedAt: s.submittedAt ? s.submittedAt.toISOString() : null,
      })),
    });
  } catch (e) {
    return prismaError(e);
  }
}
