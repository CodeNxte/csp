import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { optimizeResumeDocument } from "@/lib/ats";
import {
  hasOptimizableContent,
  heuristicOptimizePlan,
  jdGapComparison,
} from "@/lib/resume-optimize";
import type { ResumeContent } from "@/features/builds/ResumeBuilder/contentModel";

type Ctx = { params: Promise<{ id: string }> };

const EMPTY_CONTENT_MESSAGE = "Add some content first \u2014 optimization refines what you have, it never invents it.";

/**
 * POST /api/resume/:id/optimize - build a whole-document optimization plan (owner-scoped).
 *
 * Persists nothing about the resume content: the only write is the job
 * description the user explicitly attached to this resume. Any AI failure
 * (no key, timeout, quota, malformed output) degrades to the deterministic
 * heuristic plan and is reported in `degraded`; the raw error never leaves
 * the server.
 */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Resume not found");
  const body = (await req.json().catch(() => null)) as { jobDescription?: unknown } | null;
  const requestedJd = typeof body?.jobDescription === "string" ? body.jobDescription.trim().slice(0, 20000) : "";
  try {
    const resume = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    if (!resume) return notFound("Resume not found");
    const content = (resume.content && typeof resume.content === "object" ? resume.content : {}) as ResumeContent;

    // The user is explicitly attaching a JD to this resume, so persist it scoped to session.id.
    let jobDescription = resume.jobDescription || "";
    if (requestedJd && requestedJd !== jobDescription) {
      await prisma.resume.updateMany({
        where: { id: resume.id, userId: session.id },
        data: { jobDescription: requestedJd },
      });
      jobDescription = requestedJd;
    }

    const jdComparison = jobDescription ? jdGapComparison(content, jobDescription) : null;

    if (!hasOptimizableContent(content)) {
      return ok({ engine: "heuristic", items: [], degraded: null, jdComparison, message: EMPTY_CONTENT_MESSAGE });
    }

    const plan = await optimizeResumeDocument(content, jobDescription);
    if (plan.items.length) {
      return ok({ engine: "puter", items: plan.items, degraded: null, jdComparison });
    }
    return ok({
      engine: "heuristic",
      items: heuristicOptimizePlan(content),
      degraded: plan.degraded ?? "AI optimizer unavailable - using the built-in optimizer.",
      jdComparison,
    });
  } catch (e) {
    return prismaError(e);
  }
}
