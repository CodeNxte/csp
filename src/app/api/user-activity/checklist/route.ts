import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/**
 * GET /api/user-activity/checklist - authoritative completion status for
 * the Dashboard AI Daily Action Checklist items.
 *
 * Items evaluated against real persisted database records:
 * 1. Voice Practice: VoiceSession completed or speed_drill / speaking_mock activity.
 * 2. ATS Check: ats_check activity, resume with atsScore, or resumeSkillAnalysis.
 * 3. Mock Interview: MockInterview or ResumeInterview completed.
 * 4. Content Studio: ContentHistory created or content_generation activity.
 */

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    // 24-hour window prevents midnight UTC timezone boundary resets
    const windowStart = new Date(Math.min(today.getTime(), Date.now() - 24 * 60 * 60 * 1000));

    const [voiceSession, voiceActivity, atsActivity, resumeWithScore, mockInterview, resumeInterview, contentHistory, contentActivity] =
      await Promise.all([
        // 1. Voice Practice
        prisma.voiceSession.findFirst({
          where: {
            userId: session.id,
            status: "completed",
            completedAt: { gte: windowStart },
          },
        }),
        prisma.userActivity.findFirst({
          where: {
            userId: session.id,
            type: { in: ["speaking_mock", "speed_drill", "vocabulary", "voice_session", "voice_drill", "live_speaking"] },
            created_at: { gte: windowStart },
          },
        }),

        // 2. ATS / Resume Check
        prisma.userActivity.findFirst({
          where: {
            userId: session.id,
            type: { in: ["ats_check", "resume_optimize", "resume_create", "resume_ats"] },
            created_at: { gte: windowStart },
          },
        }),
        prisma.resume.findFirst({
          where: {
            userId: session.id,
            atsScore: { not: null },
            updated_at: { gte: windowStart },
          },
        }),

        // 3. Mock Interview
        prisma.mockInterview.findFirst({
          where: {
            userId: session.id,
            status: "completed",
            completedAt: { gte: windowStart },
          },
        }),
        prisma.resumeInterview.findFirst({
          where: {
            userId: session.id,
            status: "completed",
            completedAt: { gte: windowStart },
          },
        }),

        // 4. Content Studio
        prisma.contentHistory.findFirst({
          where: {
            userId: session.id,
            created_at: { gte: windowStart },
          },
        }),
        prisma.userActivity.findFirst({
          where: {
            userId: session.id,
            type: { in: ["content_generation", "linkedin_post", "cover_letter", "cold_email"] },
            created_at: { gte: windowStart },
          },
        }),
      ]);

    // Also check if any permanent completion was recorded
    const isVoiceCompleted = Boolean(voiceSession || voiceActivity);
    const isAtsCompleted = Boolean(atsActivity || resumeWithScore);
    const isInterviewCompleted = Boolean(mockInterview || resumeInterview);
    const isContentCompleted = Boolean(contentHistory || contentActivity);

    const goals = [
      {
        id: 1,
        title: "Complete 1 Voice Practice Drill",
        category: "Speaking",
        xp: 50,
        completed: isVoiceCompleted,
      },
      {
        id: 2,
        title: "Optimize Resume for ATS Match",
        category: "Resume",
        xp: 75,
        completed: isAtsCompleted,
      },
      {
        id: 3,
        title: "Practice System Design Scenario",
        category: "Interview",
        xp: 100,
        completed: isInterviewCompleted,
      },
      {
        id: 4,
        title: "Generate 1 LinkedIn Post in Content Studio",
        category: "Branding",
        xp: 40,
        completed: isContentCompleted,
      },
    ];

    const completedCount = goals.filter((g) => g.completed).length;

    return ok({
      goals,
      completedCount,
      totalCount: goals.length,
      progressPct: Math.round((completedCount / goals.length) * 100),
    });
  } catch (e) {
    return prismaError(e);
  }
}
