import "server-only";

import { prisma } from "./db";
import { LEGACY30_TEMPLATES, getLegacy30Template, isLegacy30Template } from "@/features/builds/ResumeBuilder/templates/legacy30Config";
import { sanitizeTemplateDefinition, type TemplateDefinition } from "./template-definition";

// The definition clamp lives in the client-safe `template-definition` module so
// the admin designer can share it. Re-exported here so existing server-side
// callers (`api/admin/resume-templates/**`, `api/resume/**`) keep importing
// from `@/lib/resume-templates` unchanged.
export { sanitizeTemplateDefinition };
export type { TemplateDefinition };

/**
 * Template definition + versioning rules for the resume builder.
 *
 * A definition is the serialized `Legacy30Template` shape - pure data the
 * renderer consumes directly, which is why DB-authored and built-in designs
 * render through exactly one code path. This module owns:
 *   - sanitizing/validating definitions before they are stored
 *   - registering the built-in catalog into the admin registry (idempotent)
 *   - resolving which definition a resume renders (pinned version wins)
 *   - the pin/upgrade rules that keep published changes from mutating
 *     already-saved resumes
 */

/** The code-side definition for an id, or the documented fallback. */
export function builtinDefinition(templateId?: string | null): TemplateDefinition {
  return getLegacy30Template(templateId) as unknown as TemplateDefinition;
}

/**
 * Register the 30 built-in designs into the admin registry so they are
 * visible/editable there. Insert-missing only: admin edits and version
 * history on existing rows are never overwritten. Safe to call repeatedly.
 */
export async function ensureBuiltinTemplates(): Promise<void> {
  const existing = await prisma.resumeTemplateRegistry.findMany({ select: { templateId: true } });
  const present = new Set(existing.map((r) => r.templateId));
  const missing = LEGACY30_TEMPLATES.filter((t) => !present.has(t.id));
  if (!missing.length) return;
  await prisma.resumeTemplateRegistry.createMany({
    data: missing.map((t) => ({
      templateId: t.id,
      name: t.short,
      description: t.description,
      category: t.category,
      atsLevel: t.atsLevel,
      status: "active",
      source: "builtin",
      version: 1,
      definition: t as unknown as object,
    })),
  });
}

export interface ResolvedTemplate {
  templateId: string;
  definition: TemplateDefinition;
  version: number | null;
  /** Where the resolved definition came from. */
  source: "pinned" | "registry" | "builtin" | "fallback";
  /** Latest published version in the registry, when known. */
  latestVersion: number | null;
}

/**
 * Resolve the definition a resume must render.
 * Priority: pinned version row → registry definition → built-in code → fallback.
 * Failures degrade down the chain; resolution never throws.
 */
export async function resolveTemplate(templateId?: string | null, pinnedVersion?: number | null): Promise<ResolvedTemplate> {
  const id = templateId && templateId.trim() ? templateId.trim() : "s30-03";

  if (pinnedVersion) {
    const row = await prisma.resumeTemplateVersion.findUnique({
      where: { templateId_version: { templateId: id, version: pinnedVersion } },
    }).catch(() => null);
    if (row?.definition) {
      const latest = await latestVersion(id).catch(() => null);
      return { templateId: id, definition: row.definition as TemplateDefinition, version: row.version, source: "pinned", latestVersion: latest };
    }
  }

  const registry = await prisma.resumeTemplateRegistry.findUnique({ where: { templateId: id } }).catch(() => null);
  if (registry?.definition) {
    return { templateId: id, definition: registry.definition as TemplateDefinition, version: registry.version, source: "registry", latestVersion: registry.version };
  }

  if (isLegacy30Template(id) || !registry) {
    return { templateId: id, definition: builtinDefinition(id), version: null, source: "builtin", latestVersion: registry?.version ?? null };
  }

  return { templateId: id, definition: builtinDefinition("s30-03"), version: null, source: "fallback", latestVersion: registry.version };
}

/** Latest published version for a template id, or null. */
async function latestVersion(templateId: string): Promise<number | null> {
  const row = await prisma.resumeTemplateRegistry.findUnique({
    where: { templateId },
    select: { version: true, status: true },
  });
  if (!row || row.status !== "active") return null;
  return row.version;
}

/**
 * The version a resume should pin when `template` (re)selected:
 * the registry's current published version when the template is available,
 * otherwise null (resolves through built-ins).
 */
export async function versionToPin(templateId?: string | null): Promise<number | null> {
  const id = templateId?.trim();
  if (!id) return null;
  const row = await prisma.resumeTemplateRegistry.findUnique({
    where: { templateId: id },
    select: { version: true, status: true, definition: true },
  });
  if (!row || row.status !== "active" || !row.definition) return null;
  return row.version;
}
