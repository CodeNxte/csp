import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { levelFor } from "@/lib/game";

type RecentActivity = {
  type: string;
  detail?: string | null;
  module?: string | null;
  score?: number | null;
  createdAt: Date;
};

type UserSummary = {
  recentActivities: RecentActivity[];
  streak: number;
  xp: number;
  level: string;
  completedCount: number;
  voiceSessions: number;
  interviews: number;
};

async function gatherUserSummary(userId: number): Promise<UserSummary> {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setUTCHours(0, 0, 0, 0);
  startOfWeek.setUTCDate(startOfWeek.getUTCDate() - 6);

  const [activities, voiceSessionsCount, mockInterviewCount, resumeInterviewCount, user] = await Promise.all([
    prisma.userActivity.findMany({
      where: { userId, created_at: { gte: startOfWeek } },
      orderBy: { created_at: "desc" },
      take: 20,
      select: { type: true, detail: true, module: true, score: true, created_at: true, status: true },
    }),
    prisma.voiceSession.count({ where: { userId, status: "completed" } }),
    prisma.mockInterview.count({ where: { userId, status: "completed" } }),
    prisma.resumeInterview.count({ where: { userId, status: "completed" } }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { streak: true, xp: true },
    }),
  ]);

  const interviews = mockInterviewCount + resumeInterviewCount;
  const completedCount = activities.filter((a) => a.status === "success" || a.status === "completed").length;

  const level = user ? String(levelFor(Number(user.xp ?? 0)).level) : "Beginner";

  return {
    recentActivities: activities.map((a) => ({
      type: a.type,
      detail: a.detail ?? null,
      module: a.module ?? null,
      score: a.score ?? null,
      createdAt: a.created_at,
    })),
    streak: user?.streak ?? 0,
    xp: user ? Number(user.xp) : 0,
    level,
    completedCount,
    voiceSessions: voiceSessionsCount,
    interviews,
  };
}

function buildGreeting(summary: UserSummary): string {
  const { streak, level, completedCount, voiceSessions, interviews, recentActivities } = summary;

  const recent = recentActivities.slice(0, 3);
  const recentDescriptions = recent
    .map((a) => {
      const label = a.detail
        ? `${a.module ? a.module + " - " : ""}${a.detail}`
        : a.type;
      return label;
    })
    .filter(Boolean);

  const parts: string[] = [];

  // Opening based on streak
  if (streak > 0) {
    parts.push(
      `You've maintained a ${streak}-day learning streak - great consistency.`,
    );
  } else if (completedCount > 0) {
    parts.push("You've been active on your career journey recently.");
  } else {
    parts.push("Welcome back to your career companion.");
  }

  // Mention recent activity
  if (recentDescriptions.length > 0) {
    const latest = recentDescriptions[0];
    parts.push(`Most recently, you worked on ${latest}.`);
  }

  // Progress context
  if (completedCount > 0) {
    parts.push(
      `You've completed ${completedCount} activity${completedCount === 1 ? "" : "s"} this week.`,
    );
  }

  if (voiceSessions > 0) {
    parts.push(`You've recorded ${voiceSessions} voice practice session${voiceSessions === 1 ? "" : "s"}.`);
  }
  if (interviews > 0) {
    parts.push(`You've completed ${interviews} interview session${interviews === 1 ? "" : "s"}.`);
  }

  // Level context
  if (level !== "Beginner") {
    parts.push(`You're currently at the ${level} level.`);
  }

  // Next step suggestion
  const nextSteps = [
    "Try a voice practice session to build speaking confidence.",
    "Take a skill assessment to measure your progress.",
    "Start a mock interview to prepare for your next opportunity.",
    "Review your resume with AI feedback to strengthen your applications.",
  ];
  const nextStep = nextSteps[Math.floor(Math.random() * nextSteps.length)];
  parts.push(`Next step: ${nextStep}`);

  // Invitation
  parts.push("Ask me anything about your career, or request human support if you need it.");

  return parts.join(" ");
}

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const summary = await gatherUserSummary(session.id);
    const greeting = buildGreeting(summary);
    return ok({ greeting, summary: { streak: summary.streak, level: summary.level, completedCount: summary.completedCount } });
  } catch (e) {
    return prismaError(e);
  }
}
