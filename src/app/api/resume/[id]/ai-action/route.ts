import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { AI_ACTIONS, flattenContent, runAiAction } from "@/lib/ats";

/** POST /api/resume/:id/ai-action - one of 8 field-level AI actions (never auto-applies). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  const body = (await req.json().catch(() => null)) as {
    action?: unknown;
    fieldPath?: unknown;
    currentText?: unknown;
    jobDescription?: unknown;
  } | null;
  const action = typeof body?.action === "string" ? body.action : "";
  if (!action || !AI_ACTIONS[action]) {
    return fail(`Unknown AI action. Available: ${Object.keys(AI_ACTIONS).join(", ")}`, 400);
  }
  try {
    const resume = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    if (!resume) return notFound("Resume not found");
    const content = resume.content && typeof resume.content === "object" ? resume.content : {};
    try {
      const result = await runAiAction({
        action,
        fieldPath: String(body?.fieldPath || "field").slice(0, 200),
        currentText: String(body?.currentText || ""),
        context: flattenContent(content),
        jobDescription: body?.jobDescription !== undefined ? String(body.jobDescription) : resume.jobDescription || "",
      });
      return ok({ action, ...result });
    } catch (err) {
      const e = err as Error & { statusCode?: number };
      return fail(e.message || "AI action failed", e.statusCode || 500);
    }
  } catch (e) {
    return prismaError(e);
  }
}
