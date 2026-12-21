import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { rateLimit } from "@/lib/rate-limit";
import { fail, ok, unauthorized } from "@/lib/api-response";

/**
 * GET /api/content/interview-session - default five-question interview session.
 *
 * Authenticated: admin-curated content with no public reader. Its only reader is
 * `contentService.getInterviewSession()`, which has no importer outside
 * `services/content.service.ts` - nothing renders it on a public page.
 */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  try {
    const questions = await prisma.interviewQuestion.findMany({
      where: { status: "active" },
      take: 5,
      orderBy: { createdAt: "desc" },
    });
    return ok({
      id: "session-default",
      role: "Software Engineer",
      type: "General Technical Interview",
      duration: 60,
      status: "ready",
      questions: questions.map((question) => ({
        id: question.id,
        question: question.question,
        category: question.category,
        difficulty: question.difficulty,
        kind: question.kind,
      })),
    });
  } catch {
    return ok({
      id: "session-default",
      role: "Software Engineer",
      type: "General Technical Interview",
      duration: 60,
      status: "ready",
      questions: [],
    });
  }
}
