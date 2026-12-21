import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizePII } from "@/lib/privacySanitizer";

/** POST /api/mock-interview/:id/answer - save one answer (owner-scoped). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  const body = (await req.json().catch(() => null)) as { index?: unknown; answer?: unknown } | null;
  try {
    const row = await prisma.mockInterview.findFirst({ where: { id, userId: session.id } });
    if (!row) return notFound("Mock interview not found");
    if (row.status !== "in_progress") return fail("Already completed", 400);

    const index = Number(body?.index);
    // Spoken PII is stripped before the answer is stored.
    const answer = typeof body?.answer === "string" ? sanitizePII(body.answer, { redactIds: true }) : "";
    const questions = (Array.isArray(row.questions) ? row.questions : []) as unknown as { question?: string }[];
    if (!Number.isInteger(index) || !questions[index]) return fail("Invalid question index", 400);
    if (!answer || answer.trim().length < 2) return fail("Answer is required", 400);

    const answers = (Array.isArray(row.answers) ? [...(row.answers as unknown[])] : []) as Record<string, unknown>[];
    const evaluation = body && typeof body === "object" && "evaluation" in body && body.evaluation ? body.evaluation : null;
    const record = {
      index,
      question: String(questions[index].question || ""),
      answer: answer.trim(),
      evaluation,
      answeredAt: new Date().toISOString(),
    };
    const ex = answers.findIndex((a) => Number((a as { index?: unknown }).index) === index);
    if (ex >= 0) answers[ex] = { ...answers[ex], ...record, evaluation: evaluation || (answers[ex] as { evaluation?: unknown }).evaluation };
    else answers.push(record);

    await prisma.mockInterview.updateMany({
      where: { id, userId: session.id },
      data: { answers: answers as unknown as object },
    });
    return ok({ saved: true, answered: answers.length, total: questions.length });
  } catch (e) {
    return prismaError(e);
  }
}
