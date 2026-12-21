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

/** GET/POST /api/resume/:id/snapshots - list or capture resume snapshots (owner-scoped). */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const resume = await ownedResume(session.id, (await ctx.params).id);
  if (!resume) return notFound("Resume not found");
  try {
    const snapshots = await prisma.resumeSnapshot.findMany({
      where: { resumeId: resume.id, resume: { userId: session.id } },
      orderBy: { created_at: "desc" },
      select: { id: true, label: true, created_at: true },
    });
    return ok({ snapshots });
  } catch (e) {
    return prismaError(e);
  }
}

export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const resume = await ownedResume(session.id, (await ctx.params).id);
  if (!resume) return notFound("Resume not found");
  const body = (await req.json().catch(() => ({}))) as { label?: unknown };
  const label = typeof body.label === "string" && body.label.trim() ? body.label.trim().slice(0, 120) : "Snapshot";
  try {
    const snapshot = await prisma.resumeSnapshot.create({
      data: { resumeId: resume.id, label, content: resume.content || {} },
    });
    const existing = await prisma.resumeSnapshot.findMany({
      where: { resumeId: resume.id, resume: { userId: session.id } },
      orderBy: { created_at: "desc" },
      select: { id: true },
    });
    const overflow = existing.slice(20);
    if (overflow.length) {
      await prisma.resumeSnapshot.deleteMany({
        where: { id: { in: overflow.map((row) => row.id) }, resume: { userId: session.id } },
      });
    }
    return ok({ snapshot: { id: snapshot.id, label: snapshot.label, created_at: snapshot.created_at } }, 201);
  } catch (e) {
    return prismaError(e);
  }
}
