import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { improveSection } from "@/lib/ats";

/** POST /api/resume/:id/improve - AI-improve one resume section (owner, AI Engine with fallback). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  const body = (await req.json().catch(() => null)) as { section?: unknown; currentContent?: unknown } | null;
  const section = typeof body?.section === "string" && body.section ? body.section.slice(0, 80) : "summary";
  try {
    const resume = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    if (!resume) return notFound("Resume not found");
    const content = (resume.content && typeof resume.content === "object" ? resume.content : {}) as Record<string, unknown>;
    const currentContent =
      typeof body?.currentContent === "string"
        ? body.currentContent
        : typeof content[section] === "string"
          ? String(content[section])
          : JSON.stringify(content[section] ?? "");
    return ok(await improveSection(section, currentContent));
  } catch (e) {
    return prismaError(e);
  }
}
