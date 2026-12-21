import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { env } from "@/lib/env";
import { generateJson } from "@/lib/ai";
import { sanitizePII } from "@/lib/privacySanitizer";

/**
 * POST /api/interview/:id/answer - record answer + dynamic AI follow-up (owner-scoped).
 * Port of routes.ai.js answer + services/interview.service.js generateFollowUp.
 * AI outage never fails the request: heuristic follow-up fills the gap.
 */

interface FollowUp {
  question: string;
  type: string;
  difficulty: string;
  hint: string;
  source: string;
}


async function generateFollowUp(
  question: string,
  answer: string,
  resume: unknown,
  targetRole: string | null,
): Promise<FollowUp | null> {
  const skills = ((resume as { skills?: unknown } | null)?.skills as unknown[]) || [];
  if (env.ai.puterAuthToken) {
    const prompt =
      `You are a warm, perceptive hiring manager conducting a live conversational interview for the role "${targetRole || "General"}".\n` +
      `The candidate's resume highlights: ${JSON.stringify(skills.slice(0, 8))}.\n\n` +
      `The interviewer asked: "${question}"\n` +
      `The candidate answered: "${(answer || "").substring(0, 1500)}"\n\n` +
      `Decide whether a probing follow-up is warranted (weak, vague, or interesting answer). If yes, write ONE short, natural, conversational follow-up question as a human interviewer would say it out loud (e.g. conversational transitions like "Got it, that makes sense. Let's talk about...", "Interesting approach-how did you handle..."). Use zero markdown formatting (*, #, backticks, bullet points). If the answer is already thorough and strong, return shouldFollowUp=false.\n\n` +
      `Return ONLY JSON: { "shouldFollowUp": true, "followUp": "..." }`;
    try {
      const parsed = await generateJson<{ shouldFollowUp?: boolean; followUp?: string }>([{ text: prompt }]);
      if (parsed?.shouldFollowUp && typeof parsed.followUp === "string" && parsed.followUp.trim().length > 10) {
        return {
          question: parsed.followUp.trim(),
          type: "Follow-up",
          difficulty: "Hard",
          hint: "Answer specifically - the interviewer is probing your previous response.",
          source: "dynamic",
        };
      }
    } catch {
      /* fall through to heuristics */
    }
  }
  const wordCount = (answer || "").trim().split(/\s+/).filter(Boolean).length;
  if (wordCount < 25) {
    const q = (question || "").toLowerCase();
    let followUp = "Can you elaborate with a concrete example and a measurable result?";
    if (q.includes("project")) followUp = "What was the hardest technical decision in that project, and how did you decide?";
    else if (q.includes("experience") || q.includes("role")) followUp = "Can you quantify the impact you had in that role with numbers?";
    else if (q.includes("challenge") || q.includes("difficult")) followUp = "Looking back, what would you do differently?";
    return {
      question: followUp,
      type: "Follow-up",
      difficulty: "Hard",
      hint: "Answer specifically - the interviewer is probing your previous response.",
      source: "dynamic",
    };
  }
  return null;
}

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  const body = (await req.json().catch(() => null)) as { index?: unknown; answer?: unknown } | null;
  try {
    const row = await prisma.resumeInterview.findFirst({ where: { id, userId: session.id } });
    if (!row) return notFound("Interview session not found");
    if (row.status !== "in_progress") return fail("This interview is already completed", 400);

    const index = Number(body?.index);
    // Spoken PII is stripped before the answer is stored or fed to the AI.
    const answer = typeof body?.answer === "string" ? sanitizePII(body.answer, { redactIds: true }) : "";
    const questions = Array.isArray(row.questions) ? [...(row.questions as unknown[])] as Record<string, unknown>[] : [];
    const q = questions[index] as { question?: string } | undefined;
    if (!Number.isInteger(index) || !q) return fail("Invalid question index", 400);

    const answers = (Array.isArray(row.answers) ? [...(row.answers as unknown[])] : []) as Record<string, unknown>[];
    const evaluation = body && typeof body === "object" && "evaluation" in body && body.evaluation ? body.evaluation : null;
    const record = {
      index,
      question: typeof q.question === "string" ? q.question : "",
      answer: answer.trim(),
      evaluation,
      askedAt: new Date().toISOString(),
    };
    const existingIdx = answers.findIndex((a) => Number((a as { index?: unknown }).index) === index);
    if (existingIdx >= 0) answers[existingIdx] = { ...answers[existingIdx], ...record, evaluation: evaluation || (answers[existingIdx] as { evaluation?: unknown }).evaluation };
    else answers.push(record);

    const followUp = await generateFollowUp(record.question, answer, row.resumeData, row.targetRole);
    if (followUp) {
      (answers[answers.length - 1] as Record<string, unknown>).followUp = followUp.question;
      questions.push({ ...followUp, followUpOf: index });
    }

    await prisma.resumeInterview.updateMany({
      where: { id, userId: session.id },
      data: { answers: answers as unknown as object, questions: questions as unknown as object },
    });
    return ok({ followUp, totalQuestions: questions.length });
  } catch (e) {
    return prismaError(e);
  }
}
