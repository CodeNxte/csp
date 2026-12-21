import { prisma } from "@/server/db";
import { getSessionUser, isAdminRole } from "@/server/auth/auth";
import { fail, forbidden, notFound, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { writeAdminAudit } from "@/lib/admin-audit";
import {
  PROMPT_GRP,
  PROMPT_REGISTRY,
  validatePromptVariables,
} from "@/lib/ai-prompts";

const MAX_PROMPT_LEN = 20000;

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/admin/prompts/:id - inspect one real AI prompt. */
export async function GET(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const id = decodeURIComponent((await ctx.params).id);
  const def = PROMPT_REGISTRY[id];
  if (!def) return notFound(`Prompt "${id}" not found`);

  try {
    const custom = await prisma.appConfig.findFirst({
      where: { key: id, grp: PROMPT_GRP },
    });
    const hasCustom = Boolean(custom && custom.value.trim().length > 0);

    return ok({
      id: def.id,
      name: custom?.label ?? def.name,
      feature: def.feature,
      category: def.category,
      description: def.description,
      caller: def.caller,
      status: def.status,
      model: def.model,
      prompt: hasCustom ? custom!.value : def.defaultPrompt,
      defaultPrompt: def.defaultPrompt,
      requiredVariables: def.requiredVariables,
      isEditable: def.isEditable,
      isCustomized: hasCustom,
      updatedAt: custom?.updatedAt,
      notes: def.notes,
    });
  } catch (e) {
    return prismaError(e);
  }
}

/** PATCH /api/admin/prompts/:id - update an editable AI prompt with variable validation. */
export async function PATCH(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const id = decodeURIComponent((await ctx.params).id);
  const def = PROMPT_REGISTRY[id];
  if (!def) return notFound(`Prompt "${id}" not found`);

  if (!def.isEditable) {
    return fail(`Prompt "${id}" is source-controlled/deterministic and cannot be modified via Admin.`, 400);
  }

  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    prompt?: string;
    status?: string;
  };

  const data: { label?: string; value?: string } = {};

  if (body.name !== undefined) {
    if (!body.name.trim()) return fail("Prompt name cannot be empty", 400);
    data.label = body.name.trim().slice(0, 200);
  }

  if (body.prompt !== undefined) {
    if (!body.prompt.trim()) return fail("Prompt text cannot be empty", 400);
    if (body.prompt.length > MAX_PROMPT_LEN) return fail("Prompt text is too long", 400);

    const { valid, missing } = validatePromptVariables(id, body.prompt);
    if (!valid) {
      return fail(
        `Prompt is missing required placeholder variable(s): ${missing.join(", ")}. These are required by caller ${def.caller}.`,
        400,
      );
    }
    data.value = body.prompt;
  }

  if (!Object.keys(data).length) return fail("No editable fields provided", 400);

  try {
    const prompt = await prisma.appConfig.upsert({
      where: { key: id },
      create: {
        key: id,
        label: data.label ?? def.name,
        value: data.value ?? def.defaultPrompt,
        grp: PROMPT_GRP,
      },
      update: data,
    });

    await writeAdminAudit({
      actor: session,
      action: "Updated AI prompt",
      target: "prompts",
      entity: "AppConfig",
      entityId: id,
      after: { name: prompt.label },
      req,
    });

    return ok({
      id: def.id,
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

/** DELETE /api/admin/prompts/:id - reset prompt to default. */
export async function DELETE(req: Request, ctx: Ctx) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  if (!isAdminRole(session.role)) return forbidden("Admin access required");
  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const id = decodeURIComponent((await ctx.params).id);
  const def = PROMPT_REGISTRY[id];
  if (!def) return notFound(`Prompt "${id}" not found`);

  try {
    const before = await prisma.appConfig.findFirst({ where: { key: id, grp: PROMPT_GRP } });
    if (before) {
      await prisma.appConfig.delete({ where: { key: id } });
      await writeAdminAudit({
        actor: session,
        action: "Reset AI prompt to default",
        target: "prompts",
        entity: "AppConfig",
        entityId: id,
        before: { name: before.label },
        req,
        severity: "warning",
      });
    }

    return ok({
      message: `Prompt "${id}" reset to default configuration.`,
      id: def.id,
      prompt: def.defaultPrompt,
      isCustomized: false,
    });
  } catch (e) {
    return prismaError(e);
  }
}
