import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { fail, notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { applyOptimizeItems } from "@/lib/resume-optimize";
import type { ResumeContent } from "@/features/builds/ResumeBuilder/contentModel";

type Ctx = { params: Promise<{ id: string }> };

const MAX_ITEMS = 50;
const MAX_TEXT = 4000;

/**
 * POST /api/resume/:id/optimize/apply - write the items the user chose (owner-scoped).
 *
 * Applies exactly what was sent (accepted as shown, or after their own edit).
 * Locations that do not exist in the stored content are skipped, so the
 * server can never add content the user did not choose.
 */
export async function POST(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Resume not found");
  const body = (await req.json().catch(() => null)) as { items?: unknown } | null;
  const rawItems = body?.items;
  if (!Array.isArray(rawItems) || rawItems.length === 0) return fail("items must be a non-empty array", 400);
  if (rawItems.length > MAX_ITEMS) return fail(`A maximum of ${MAX_ITEMS} items can be applied at once`, 400);

  const items: Array<{ sectionKey: string; entryId?: string; bulletIndex?: number; text: string }> = [];
  for (const raw of rawItems) {
    if (!raw || typeof raw !== "object") return fail("Each item must be an object", 400);
    const item = raw as Record<string, unknown>;
    const sectionKey = typeof item.sectionKey === "string" ? item.sectionKey.trim() : "";
    if (!sectionKey) return fail("Each item needs a non-empty sectionKey", 400);
    const text = typeof item.text === "string" ? item.text : "";
    if (!text.trim()) return fail("Each item needs non-empty text", 400);
    if (text.length > MAX_TEXT) return fail(`Item text is too long (max ${MAX_TEXT} characters)`, 400);
    let entryId: string | undefined;
    if (item.entryId !== undefined && item.entryId !== null) {
      if (typeof item.entryId !== "string" || !item.entryId.trim()) return fail("entryId must be a non-empty string", 400);
      entryId = item.entryId.trim();
    }
    let bulletIndex: number | undefined;
    if (item.bulletIndex !== undefined && item.bulletIndex !== null) {
      if (typeof item.bulletIndex !== "number" || !Number.isInteger(item.bulletIndex) || item.bulletIndex < 0) {
        return fail("bulletIndex must be a non-negative integer", 400);
      }
      bulletIndex = item.bulletIndex;
    }
    items.push(entryId === undefined && bulletIndex === undefined
      ? { sectionKey, text }
      : { sectionKey, entryId, bulletIndex, text });
  }

  try {
    const resume = await prisma.resume.findFirst({ where: { id, userId: session.id } });
    if (!resume) return notFound("Resume not found");
    const current = (resume.content && typeof resume.content === "object" ? resume.content : {}) as ResumeContent;
    const updated = applyOptimizeItems(current, items);
    const updateRes = await prisma.resume.updateMany({
      where: { id: resume.id, userId: session.id },
      data: { content: updated as unknown as Prisma.InputJsonValue },
    });
    if (updateRes.count === 0) return notFound("Resume not found");
    const row = await prisma.resume.findFirst({ where: { id: resume.id, userId: session.id } });
    return ok(row);
  } catch (e) {
    return prismaError(e);
  }
}
