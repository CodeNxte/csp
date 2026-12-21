import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";

type Ctx = { params: Promise<{ id: string }> };

async function ownedResume(userId: number, rawId: string) {
  const id = toIntId(rawId);
  if (id === null) return null;
  return prisma.resume.findFirst({ where: { id, userId } });
}

/** POST /api/resume/:id/ats/jd - persist a JD and return JD-aware ATS analysis (owner-scoped). */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Resume not found");
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const body = (await req.json().catch(() => ({}))) as { jobDescription?: unknown };
  const jobDescription = typeof body.jobDescription === "string" ? body.jobDescription.trim() : "";
  if (!jobDescription) return fail("jobDescription is required", 400);
  try {
    const resume = await ownedResume(session.id, String(id));
    if (!resume) return notFound("Resume not found");
    const { analyzeResumeContent } = await import("@/lib/ats");
    const analysis = await analyzeResumeContent(resume.content || {}, jobDescription);
    await prisma.resume.updateMany({
      where: { id: resume.id, userId: session.id },
      data: { jobDescription, atsScore: analysis.score },
    });
    return ok({ ...analysis, resumeId: resume.id, resumeTitle: resume.title });
  } catch (e) {
    return prismaError(e);
  }
}
