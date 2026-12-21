import { getSessionUser, isFullAdmin } from "@/server/auth/auth";
import { forbidden, notFound, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { adminDelegate, adminModelAllowed, adminSanitize } from "@/lib/admin-db";

type Ctx = { params: Promise<{ table: string }> };

type Field = { name: string; type: string; isList: boolean; isRequired: boolean; isId: boolean };

/** GET /api/admin/db/:table/schema - scalar fields inferred from a live row. */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isFullAdmin(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return forbidden("Too many requests. Try again later.");
  const table = (await ctx.params).table;
  if (!adminModelAllowed(table)) return notFound(`Unknown table: ${table}`);
  const delegate = adminDelegate(table);
  if (!delegate?.findFirst) return notFound(`Unknown table: ${table}`);
  try {
    const sample = await delegate.findFirst({});
    if (!sample) return ok({ table, fields: [] as Field[] });
    const fields: Field[] = Object.entries(sample).map(([name, value]) => {
      const isList = Array.isArray(value);
      let type = "String";
      if (isList) type = "StringList";
      else if (typeof value === "number") type = Number.isInteger(value) ? "Int" : "Float";
      else if (typeof value === "boolean") type = "Boolean";
      else if (value instanceof Date) type = "DateTime";
      else if (value && typeof value === "object") type = "Json";
      return { name, type, isList, isRequired: value !== null, isId: name === "id" };
    });
    return ok({ table, fields, sample: adminSanitize(table, sample) });
  } catch (e) {
    return prismaError(e);
  }
}
