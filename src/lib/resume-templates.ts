import { prisma } from "@/server/db";

export interface TemplateDefinition {
  accentColor: string;
  fontFamily: string;
  layout: "single-column" | "two-column" | "executive";
  showHeaderDivider: boolean;
}

export interface ResolvedTemplate {
  templateId: string;
  definition: TemplateDefinition;
  version: number;
  latestVersion: number;
  source: "pin" | "registry" | "builtin";
}

const BUILTINS: Record<string, TemplateDefinition> = {
  classic: { accentColor: "#111B55", fontFamily: "Playpen Sans", layout: "single-column", showHeaderDivider: true },
  modern: { accentColor: "#3185F6", fontFamily: "Playpen Sans", layout: "single-column", showHeaderDivider: true },
  executive: { accentColor: "#7138E8", fontFamily: "Playpen Sans", layout: "executive", showHeaderDivider: true },
  minimal: { accentColor: "#111B55", fontFamily: "Playpen Sans", layout: "single-column", showHeaderDivider: false },
};

export function builtinDefinition(templateId = "modern"): TemplateDefinition {
  return BUILTINS[templateId] ?? BUILTINS.modern;
}

export function sanitizeTemplateDefinition(raw: unknown, _templateId?: string): TemplateDefinition {
  const base = builtinDefinition(_templateId || "modern");
  if (!raw || typeof raw !== "object") return base;
  const obj = raw as Record<string, unknown>;
  return {
    accentColor: typeof obj.accentColor === "string" && /^#[0-9a-f]{3,8}$/i.test(obj.accentColor) ? obj.accentColor : base.accentColor,
    fontFamily: typeof obj.fontFamily === "string" ? obj.fontFamily.slice(0, 60) : base.fontFamily,
    layout: obj.layout === "two-column" || obj.layout === "executive" ? obj.layout : "single-column",
    showHeaderDivider: typeof obj.showHeaderDivider === "boolean" ? obj.showHeaderDivider : true,
  };
}

export async function versionToPin(versionOrTemplateId: number | string | null | undefined): Promise<number | null> {
  if (typeof versionOrTemplateId === "number") {
    return versionOrTemplateId > 0 ? versionOrTemplateId : null;
  }
  if (typeof versionOrTemplateId === "string" && versionOrTemplateId.trim()) {
    const reg = await prisma.resumeTemplateRegistry
      .findUnique({ where: { templateId: versionOrTemplateId.trim() } })
      .catch(() => null);
    return reg && reg.version > 0 ? reg.version : null;
  }
  return null;
}

export async function ensureBuiltinTemplates() {
  for (const [idx, id] of Object.keys(BUILTINS).entries()) {
    await prisma.resumeTemplateRegistry
      .upsert({
        where: { templateId: id },
        create: {
          templateId: id,
          name: id.charAt(0).toUpperCase() + id.slice(1),
          category: "Professional",
          atsLevel: "High",
          status: "active",
          sortOrder: idx,
          definition: BUILTINS[id] as unknown as object,
          version: 1,
          source: "builtin",
        },
        update: {},
      })
      .catch(() => null);
  }
}

export async function resolveTemplate(templateId = "modern", pinnedVersion?: number | null): Promise<ResolvedTemplate> {
  const id = templateId || "modern";
  if (pinnedVersion && pinnedVersion > 0) {
    const ver = await prisma.resumeTemplateVersion
      .findUnique({ where: { templateId_version: { templateId: id, version: pinnedVersion } } })
      .catch(() => null);
    if (ver) {
      const reg = await prisma.resumeTemplateRegistry.findUnique({ where: { templateId: id } }).catch(() => null);
      return {
        templateId: id,
        definition: sanitizeTemplateDefinition(ver.definition),
        version: ver.version,
        latestVersion: reg?.version ?? ver.version,
        source: "pin",
      };
    }
  }

  const reg = await prisma.resumeTemplateRegistry.findUnique({ where: { templateId: id } }).catch(() => null);
  if (reg) {
    return {
      templateId: id,
      definition: sanitizeTemplateDefinition(reg.definition),
      version: reg.version,
      latestVersion: reg.version,
      source: "registry",
    };
  }

  return {
    templateId: id,
    definition: builtinDefinition(id),
    version: 1,
    latestVersion: 1,
    source: "builtin",
  };
}
