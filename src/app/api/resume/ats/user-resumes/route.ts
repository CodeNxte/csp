import { getSessionUser } from "@/server/auth/auth";
import { ok, prismaError, unauthorized } from "@/lib/api-response";
import { getUserResumesForSelection } from "@/lib/ats-service";

/** GET /api/resume/ats/user-resumes - list authenticated user's resumes for ATS selection. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  try {
    const resumes = await getUserResumesForSelection(session.id);
    return ok(resumes);
  } catch (e) {
    return prismaError(e);
  }
}
