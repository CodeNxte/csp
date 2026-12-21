import { prisma } from "@/server/db";
import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { sanitizeRow } from "@/app/api/interview-questions/route";

/** PATCH /api/interview-questions/:id - update one question (admin only). */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();

  const patch = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  try {
    const current = await prisma.interviewQuestion.findUnique({ where: { id } });
    if (!current) return notFound("Question not found");
    let merged: ReturnType<typeof sanitizeRow>;
    try {
      merged = sanitizeRow({
        question: patch.question ?? current.question,
        role: patch.role ?? current.role,
        skill: patch.skill ?? current.skill,
        category: patch.category ?? current.category,
        difficulty: patch.difficulty ?? current.difficulty,
        kind: patch.kind ?? current.kind,
        tips: patch.tips ?? current.tips,
        sampleAnswer: patch.sampleAnswer ?? current.sampleAnswer,
        status: patch.status ?? current.status,
      });
    } catch (e) {
      return fail(e instanceof Error ? e.message : "Invalid question", 400);
    }
    if (merged.questionNorm !== current.questionNorm) {
      const clash = await prisma.interviewQuestion.findUnique({ where: { questionNorm: merged.questionNorm } });
      if (clash) return fail("Duplicate question already exists in the bank", 400);
    }
    const item = await prisma.interviewQuestion.update({ where: { id }, data: merged });
    return ok({ item });
  } catch (e) {
    return prismaError(e);
  }
}

/** DELETE /api/interview-questions/:id - delete one question (admin only). */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    await prisma.interviewQuestion.delete({ where: { id } });
    return ok({ message: "Question deleted" });
  } catch {
    return notFound("Question not found");
  }
}
