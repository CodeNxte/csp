import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { created, fail, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { resolveSkillAliases } from "@/lib/question-bank";

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as {
    skill?: string;
    role?: string;
    difficulty?: string;
    isFinalExam?: boolean;
    count?: number;
  };

  const skill = String(body.skill || (body.isFinalExam ? "Final Role Assessment" : "JavaScript")).trim();
  const difficulty = String(body.difficulty || "Medium");
  const targetCount = body.isFinalExam ? 20 : Math.min(30, Math.max(5, Number(body.count) || 10));

  try {
    const aliases = resolveSkillAliases(skill).map((a) => a.toLowerCase());
    const allQuestions = await prisma.skillQuestion.findMany({
      where: { status: "active" },
      take: 200,
    });

    let matched = body.isFinalExam
      ? allQuestions
      : allQuestions.filter((q) => aliases.includes(q.skillName.toLowerCase()));

    if (matched.length < 5) {
      matched = allQuestions.length > 0 ? allQuestions : [];
    }

    const picked = matched.slice(0, targetCount);
    const questions =
      picked.length > 0
        ? picked.map((q) => ({
            id: q.id,
            question: q.question,
            options: Array.isArray(q.options) ? q.options : [],
            correctAnswer: q.correctAnswer,
            explanation: q.explanation ?? "",
            topic: q.topic ?? skill,
            difficulty: q.difficulty,
          }))
        : Array.from({ length: Math.min(5, targetCount) }, (_, idx) => ({
            id: 9000 + idx,
            question: `In ${skill}, which engineering practice improves reliability and maintainability (Q${idx + 1})?`,
            options: [
              "Modular functions with strict typing and unit tests",
              "Mutating shared global variables across components",
              "Ignoring validation on user-supplied inputs",
              "Hardcoding secrets inside client components",
            ],
            correctAnswer: "Modular functions with strict typing and unit tests",
            explanation: "Strict typing, modularity, and automated tests reduce regressions.",
            topic: skill,
            difficulty,
          }));

    const existingCount = await prisma.skillTestSession.count({
      where: { userId: session.id, skill },
    });

    const testSession = await prisma.skillTestSession.create({
      data: {
        userId: session.id,
        skill,
        role: body.role || (typeof session.target_role === "string" && session.target_role ? session.target_role : "Full Stack Developer"),
        difficulty,
        questionIds: questions.map((q) => BigInt(q.id)),
        totalQuestions: questions.length,
        status: "in_progress",
        mode: body.isFinalExam ? "final_exam" : "official",
        attemptNo: existingCount + 1,
        testCode: `TST-${String(Date.now()).slice(-6)}`,
        reportData: { questions } as unknown as object,
      },
    });

    return created({
      sessionId: testSession.id,
      testCode: testSession.testCode,
      skill: testSession.skill,
      difficulty: testSession.difficulty,
      totalQuestions: questions.length,
      questions: questions.map((q) => ({
        id: q.id,
        question: q.question,
        options: q.options,
        topic: q.topic,
        difficulty: q.difficulty,
      })),
    });
  } catch (e) {
    return prismaError(e);
  }
}
