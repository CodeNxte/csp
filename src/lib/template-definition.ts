/**
 * Template definition clamp - client-safe owner of the definition rules.
 *
 * Extracted from `./resume-templates` (a `server-only` module that imports
 * Prisma) so the API routes and the admin Template Designer clamp with ONE
 * implementation instead of a server copy plus a near-identical client mirror.
 *
 * The rules are the server clamp's, with two guardrails merged in from the
 * deleted client mirror so the shared clamp is strictly the stronger of the
 * two everywhere (see `cssVars` and the `|| default` fields below):
 *   - a CSS var key must be longer than `--` (a bare `--` was never a token)
 *   - `name`/`category`/`atsLevel`/`color` never clamp down to an empty string
 *
 * Import rules: this module must stay free of `server-only` and any server or
 * database import, because `ResumeTemplateDesignerPanel` (a client component)
 * imports it. `SECTION_DEFS` / `LEGACY30_*` come from the builder's own
 * `"use client"` modules, so the allow-lists stay single-sourced.
 */

import { SECTION_DEFS } from "@/features/builds/ResumeBuilder/contentModel";
import {
  getLegacy30Template,
  isLegacy30Template,
} from "@/features/builds/ResumeBuilder/templates/legacy30Config";

/**
 * A serialized `Legacy30Template` - the shape the renderer consumes directly,
 * which is why DB-authored and built-in designs render through one code path.
 * Values are `unknown` because this is validated, untrusted JSON coming from
 * the registry payload.
 */
export type TemplateDefinition = Record<string, unknown>;

const LAYOUTS = new Set(["single", "two", "sideL", "sideR"]);
const KNOWN_SECTIONS = new Set([
  ...SECTION_DEFS.map((d) => d.key),
  // template-only rail sections that SECTION_DEFS does not declare
  "strengths", "awards", "interests",
]);
const MAX_NAME = 200;
const MAX_COLOR = 32;
const MAX_VARS = 40;
const MIN_TOKEN_KEY = 2;
const MAX_TOKEN_KEY = 48;
const MAX_TOKEN_VALUE = 120;

/** Boolean feature flags, in registry order. */
const FLAG_KEYS = ["ctr", "cols3", "sep", "photo", "band", "topbar", "hbox", "swap", "light"] as const;

/** Enum-valued style fields: key -> allowed values ("" is never stored). */
const ENUM_VALUES: Record<string, readonly string[]> = {
  entry: ["m-right", "tl"],
  skills: ["sk-inline", "sk-chips"],
  mk: ["mk-dot", "mk-bar"],
  hs: ["hs-fill", "hs-left", "hs-short", "hs-dbl", "hs-dot"],
};

function str(value: unknown, max: number, fallback = ""): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, max);
}

function sectionKeys(value: unknown, fallback: string[]): string[] {
  if (!Array.isArray(value)) return fallback;
  const out = value.filter((k): k is string => typeof k === "string" && KNOWN_SECTIONS.has(k));
  return out.length ? [...new Set(out)] : fallback;
}

function cssVars(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object") return {};
  const out: Record<string, string> = {};
  let n = 0;
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (n >= MAX_VARS) break;
    if (!k.startsWith("--") || k.length <= MIN_TOKEN_KEY || k.length > MAX_TOKEN_KEY) continue;
    if (typeof v === "string" || typeof v === "number") {
      out[k] = String(v).slice(0, MAX_TOKEN_VALUE);
      n++;
    }
  }
  return out;
}

/**
 * Validate + clamp a definition. Unknown/unsafe values are dropped rather
 * than rejected wholesale so admins never see "invalid" for a partial edit;
 * the renderer still receives only known values. `fallbackForId` supplies
 * defaults when a required field is missing (keeps built-in defaults).
 *
 * Shared by the API routes (write guard) and the admin designer (preview
 * guard), so a definition the preview renders is a definition the server
 * accepts.
 */
export function sanitizeTemplateDefinition(raw: unknown, fallbackForId?: string): TemplateDefinition {
  const base = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const builtinId = isLegacy30Template(str(base.id, 60, fallbackForId)) ? str(base.id, 60, fallbackForId) : null;
  const builtin = builtinId ? getLegacy30Template(builtinId) : null;
  const templateId = (builtinId ?? str(base.id, 60)) || `custom_${Math.random().toString(36).slice(2, 10)}`;

  /** Built-in defaults for a field, when the id resolved to a built-in design. */
  const builtinRec = builtin ? (builtin as unknown as Record<string, unknown>) : null;
  const builtinField = (key: string): unknown => builtinRec?.[key];

  const layout = LAYOUTS.has(String(base.layout)) ? String(base.layout) : (builtin?.layout ?? "single");
  const defaultA = builtin?.a ?? ["summary", "experience", "education", "skills"];
  const a = sectionKeys(base.a, defaultA);
  const b = base.b === undefined ? builtin?.b : sectionKeys(base.b, []);
  const out: TemplateDefinition = {
    id: templateId,
    // The trailing || default guards keep these fields non-empty when a designer
    // override stores an empty string; the renderer must never see a blank name.
    name: str(base.name, MAX_NAME, builtin?.name ?? templateId) || templateId,
    short: str(base.short, 120, builtin?.short ?? str(base.name, 120)),
    layout,
    a,
    category: str(base.category, 60, builtin?.category ?? "Professional") || "Professional",
    atsLevel: str(base.atsLevel, 30, builtin?.atsLevel ?? "Medium") || "Medium",
    color: str(base.color, MAX_COLOR, builtin?.color ?? "#333333") || "#333333",
    description: str(base.description, 500, builtin?.description ?? ""),
  };
  for (const key of FLAG_KEYS) {
    if (typeof base[key] === "boolean") out[key] = base[key];
    else if (builtinRec && typeof builtinRec[key] === "boolean") out[key] = builtinRec[key];
  }
  for (const [key, allowed] of Object.entries(ENUM_VALUES)) {
    if (allowed.includes(String(base[key]))) out[key] = String(base[key]);
    else {
      const inherited = builtinField(key);
      if (typeof inherited === "string" && inherited) out[key] = inherited;
    }
  }
  if (Array.isArray(b) && b.length) out.b = b;
  else if (b === undefined && builtin?.b) out.b = builtin.b;
  const vars = cssVars(base.v);
  out.v = builtin ? { ...builtin.v, ...vars } : vars;
  return out;
}

/** The code-side definition for an id, or the documented fallback. */
export function builtinDefinition(templateId?: string | null): TemplateDefinition {
  return getLegacy30Template(templateId) as unknown as TemplateDefinition;
}
