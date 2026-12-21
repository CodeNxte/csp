import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { getSkillsExplorerData } from "@/modules/explorers/data";

export const runtime = "nodejs";

/** GET /api/explorers/skills?category=&search= - role-catalog skill data for the Skills explorer. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);
  const q = new URL(req.url).searchParams;
  try {
    const data = await getSkillsExplorerData(q.get("category") || undefined, q.get("search") || undefined);
    return ok(data);
  } catch (e) {
    return prismaError(e);
  }
}
