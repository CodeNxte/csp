import { getSessionUser } from "@/server/auth/auth";
import { notFound, ok, prismaError, toIntId, unauthorized } from "@/lib/api-response";
import { getAtsAnalysisById } from "@/lib/ats-service";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/resume/ats/history/:id - Retrieve single ATS analysis record by ID. */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const id = toIntId((await ctx.params).id);
  if (id === null) return notFound("Analysis not found");

  try {
    const record = await getAtsAnalysisById(session.id, id);
    if (!record) return notFound("Analysis record not found");
    return ok(record);
  } catch (e) {
    return prismaError(e);
  }
}
