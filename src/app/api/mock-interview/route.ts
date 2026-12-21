import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

/** GET /api/mock-interview - list past completed reports (port of routes.mock.js list). */

export function toMockReport(s: {
  id: number; interviewType: string; role: string; difficulty: string; tone: string;
  interviewLength: number; questions: unknown; answers: unknown;
  scores: unknown; strengths: unknown; improvements: unknown; recommendations: unknown;
  summary: string | null; status: string; durationSec: number; createdAt: Date; completedAt: Date | null;
}) {
  return {
    id: s.id, interviewType: s.interviewType, role: s.role,
    difficulty: s.difficulty, tone: s.tone, interviewLength: s.interviewLength,
    questions: s.questions, answers: s.answers,
    scores: s.scores, strengths: s.strengths, improvements: s.improvements,
    recommendations: s.recommendations, summary: s.summary, status: s.status,
    durationSec: s.durationSec, date: s.createdAt, completedAt: s.completedAt,
  };
}

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const sessions = await prisma.mockInterview.findMany({
      where: { userId: session.id, status: "completed" },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return ok({ reports: sessions.map(toMockReport) });
  } catch (e) {
    return prismaError(e);
  }
}
