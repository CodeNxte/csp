import crypto from "crypto";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { env } from "@/lib/env";

/** POST /api/resume/:id/share - generate a shareable link (atomic owner-scoped). */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound();
  try {
    const shareToken = crypto.randomBytes(24).toString("hex");
    const updateRes = await prisma.resume.updateMany({
      where: { id, userId: session.id },
      data: { shareToken, published: true },
    });
    if (updateRes.count === 0) return notFound("Resume not found");
    const shareUrl = `${env.clientUrl}/resume/shared/${shareToken}`;
    return ok({ shareUrl, shareToken, message: "Shareable link generated" });
  } catch (e) {
    return prismaError(e);
  }
}
