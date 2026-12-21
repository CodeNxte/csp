import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { forbidden, notFound, ok, prismaError, unauthorized } from "@/lib/api-response";
import { isKey, listRows } from "@/lib/admin-content";

type Ctx = { params: Promise<{ key: string }> };

/** GET /api/admin/content/:key/export - every row as JSON (admin/content_admin). */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const key = (await ctx.params).key;
  if (!isKey(key)) return notFound("Unknown content collection");
  try {
    const result = await listRows(key, "", 0, 20000, new URLSearchParams());
    return ok(result.rows);
  } catch (e) {
    return prismaError(e);
  }
}
