import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { created, fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { PLANS, type PlanId } from "@/lib/game";
import { rateLimit } from "@/lib/rate-limit";
import { awardKeyedXp } from "@/lib/awards";
import { versionToPin } from "@/lib/resume-templates";

/** GET /api/resume (own list) · POST /api/resume (plan-gated create). */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  try {
    const rows = await prisma.resume.findMany({
      where: { userId: session.id },
      orderBy: { updated_at: "desc" },
    });
    return ok({ resumes: rows });
  } catch (e) {
    return prismaError(e);
  }
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = await req.json().catch(() => null);
  const title = typeof body?.title === "string" && body.title.length > 0 ? body.title.slice(0, 200) : "Untitled Resume";
  const template = typeof body?.template === "string" ? body.template.slice(0, 50) : "modern";

  try {
    const user = await prisma.user.findUnique({ where: { id: session.id }, select: { planId: true } });
    const limit = (PLANS[(user?.planId ?? "free") as PlanId] ?? PLANS.free).limits.resumes;
    if (limit !== -1) {
      const count = await prisma.resume.count({ where: { userId: session.id } });
      if (count >= limit) return fail(`Your plan allows ${limit} resumes. Upgrade to create more.`, 403);
    }

    // Pin the published template version this resume was created against, so a
    // later admin edit cannot silently change how this resume renders.
    // Registry failures must never fail resume creation, so the pin falls back to null.
    let pinned: number | null = null;
    try {
      pinned = await versionToPin(template);
    } catch { /* registry unavailable - resolves through built-ins */ }

    const row = await prisma.$transaction(async (tx) => {
      // Create the resume
      const resume = await tx.resume.create({
        data: {
          userId: session.id,
          title,
          template,
          content: body?.content ?? {},
          ...(pinned === null ? {} : { templateVersion: pinned }),
        },
      });

      // Track resume build activity (inside the transaction so it cannot be
      // orphaned from the resume row it describes).
      try {
        await tx.userActivity.create({
          data: {
            userId: session.id,
            type: "resume_build",
            detail: `Created resume: ${title}`,
            module: "Resume Builder",
            status: "success",
          },
        });
      } catch { /* activity feed is best-effort */ }

      return resume;
    });

    // Resume-build XP (100, first resume only - established business rule).
    //
    // Awarded outside the transaction: an XP failure must never roll back a
    // resume the user just created. The `resume_build:<id>` key is what makes it
    // exactly-once, enforced by the unique index - the old unkeyed
    // `findFirst` guard was racy, so two concurrent first-resumes both awarded.
    try {
      await awardKeyedXp({
        userId: session.id,
        type: "resume_build",
        amount: 100,
        idempotencyKey: `resume_build:${session.id}`,
      });
    } catch { /* XP is best-effort; the resume already exists */ }

    return created({ resume: row });
  } catch (e) {
    return prismaError(e);
  }
}
