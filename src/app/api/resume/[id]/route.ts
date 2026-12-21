import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { versionToPin } from "@/lib/resume-templates";

/** GET/PUT/DELETE /api/resume/:id - atomic owner-scoped (atsScore excluded from PUT like Express). */
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const row = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    if (!row) return notFound();
    return ok(row);
  } catch (e) {
    return prismaError(e);
  }
}

/**
 * Editable fields, kept identical to the legacy route's allow-list.
 * `atsScore` is deliberately excluded - it is written only by the server-side
 * ATS endpoints, and anything else the client sends (userId, id, xp, ...) must
 * never reach Prisma, or a client could reassign a resume's owner.
 */
const EDITABLE_FIELDS = ["title", "template", "content", "jobDescription", "published", "parentId", "versionLabel", "templateVersion"] as const;

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const data: Record<string, unknown> = {};
  for (const field of EDITABLE_FIELDS) if (body[field] !== undefined) data[field] = body[field];
  try {
    if (data.parentId !== undefined && data.parentId !== null) {
      const pid = toIntId(String(data.parentId));
      if (pid === null) return fail("Invalid parentId format", 400);
      data.parentId = pid;
    }
    const existing = await prisma.resume.findFirst({ where: { id, userId: session.id }, select: { id: true } });
    if (!existing) return notFound();
    if (data.templateVersion !== undefined) {
      const v = Number(data.templateVersion);
      // Explicit pins come from the client opt-in templateVersion update.
      if (!Number.isInteger(v) || v < 1 || v > 100000) return fail("Invalid templateVersion", 400);
      data.templateVersion = v;
    }
    if (data.template !== undefined && body.templateVersion === undefined) {
      // Changing the template re-pins to that template's published version, so a
      // resume always renders the design the user picked (never a mixed state).
      let pinned: number | null = null;
      try {
        pinned = await versionToPin(String(data.template));
      } catch { /* registry unavailable - resolves through built-ins */ }
      data.templateVersion = pinned;
    }
    const updateResult = await prisma.resume.updateMany({
      where: { id, userId: session.id },
      data,
    });
    if (updateResult.count === 0) return notFound();
    const updated = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    return ok(updated);
  } catch (e) {
    return prismaError(e);
  }
}

export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const deleted = await prisma.resume.deleteMany({
      where: { id, userId: session.id },
    });
    if (deleted.count === 0) return notFound();
    return ok({ message: "Resume deleted" });
  } catch {
    return fail("Delete failed", 400);
  }
}
