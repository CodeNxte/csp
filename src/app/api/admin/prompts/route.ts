import { prisma } from "@/server/db";
import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { fail, forbidden, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import {
  listAllPrompts,
  PROMPT_GRP,
  PROMPT_REGISTRY,
  validatePromptVariables,
} from "@/lib/ai-prompts";

const MAX_PROMPT_LEN = 20000;

/** GET /api/admin/prompts - list all 10 real backend AI prompts with active customizations. */
export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const prompts = await listAllPrompts();
    return ok(
      prompts.map((p) => ({
        id: p.id,
        name: p.name,
        feature: p.feature,
        category: p.category,
        description: p.description,
        caller: p.caller,
        status: p.status,
        model: p.model,
        calls: 0,
        prompt: p.prompt,
        defaultPrompt: p.defaultPrompt,
        requiredVariables: p.requiredVariables,
        isEditable: p.isEditable,
        isCustomized: p.isCustomized,
        updatedAt: p.updatedAt,
        notes: p.notes,
      })),
    );
  } catch (e) {
    return prismaError(e);
  }
}

/** POST /api/admin/prompts - customize or register an AI prompt. */
export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    name?: string;
    prompt?: string;
    status?: string;
  };

  const key = typeof body.id === "string" && body.id.trim() ? body.id.trim().slice(0, 120) : "";
  if (!key || !/^[\w\-.]+$/.test(key)) return fail("Valid prompt identifier is required", 400);

  const def = PROMPT_REGISTRY[key];
  if (!def) {
    return fail(`Unknown prompt ID "${key}". Only registered backend prompts may be configured.`, 400);
  }
  if (!def.isEditable) {
    return fail(`Prompt "${key}" is source-controlled or deterministic and cannot be edited.`, 400);
  }

  if (!body.prompt?.trim()) return fail("Prompt text is required", 400);
  if (body.prompt.length > MAX_PROMPT_LEN) return fail("Prompt text is too long", 400);

  const { valid, missing } = validatePromptVariables(key, body.prompt);
  if (!valid) {
    return fail(
      `Prompt is missing required placeholder variable(s): ${missing.join(", ")}. These are required by backend caller ${def.caller}.`,
      400,
    );
  }

  try {
    const prompt = await prisma.appConfig.upsert({
      where: { key },
      create: {
        key,
        label: (body.name?.trim() || def.name).slice(0, 200),
        value: body.prompt,
        grp: PROMPT_GRP,
      },
      update: {
        label: (body.name?.trim() || def.name).slice(0, 200),
        value: body.prompt,
      },
    });

    await writeAdminAudit({
      actor: session,
      action: "Configured AI prompt",
      target: "prompts",
      entity: "AppConfig",
      entityId: key,
      after: { name: prompt.label },
      req,
    });

    return ok({
      id: key,
      name: prompt.label ?? def.name,
      feature: def.feature,
      category: def.category,
      description: def.description,
      caller: def.caller,
      status: def.status,
      model: def.model,
      prompt: prompt.value,
      defaultPrompt: def.defaultPrompt,
      requiredVariables: def.requiredVariables,
      isEditable: def.isEditable,
      isCustomized: true,
      updatedAt: prompt.updatedAt,
    });
  } catch (e) {
    return prismaError(e);
  }
}
