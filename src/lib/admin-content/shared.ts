/**
 * Shared primitives for the admin content collections: the dynamic row shape,
 * coercion helpers and the known-collection registry.
 *
 * The collection feature (list, create, import, export) lives in a lib - not
 * the route files - so every endpoint reuses one implementation.
 */

/** Dynamic-row shape for admin ingestion - intentionally open: rows arrive
 * from CSV/JSON feeds whose per-field types are only known after validation. */
export type AnyRec = Record<string, unknown>;

/** Coerce an optional admin field to a string, or null when absent/empty. */
export function optStr(v: unknown): string | null {
  return v ? String(v) : null;
}

/** Coerce an optional admin field to a string with a fallback default. */
export function optStrDefault(v: unknown, fallback: string): string {
  return v ? String(v) : fallback;
}

/** Every admin-managed content collection (must stay in sync with the routes). */
export const KNOWN = [
  "vocabulary",
  "aptitude",
  "skillQuestions",
  "topics",
  "roles",
  "challenges",
  "interviewBank",
  "interviewSession",
  "achievements",
  "speedDrills",
  "speakingScenarios",
  "aptitudeTopics",
  "emailTemplates",
] as const;

/** Discriminated union of the known collection keys. */
export type Key = (typeof KNOWN)[number];

/**
 * Collections whose rows span multiple related tables (a parent is created or
 * reused, then one child row). These cannot use the flat `createMany` bulk
 * path - each row must go through `createRow` so the parent/child chain is
 * built correctly. Import routes these through a per-row insert loop.
 */
export const RELATIONAL_KEYS = new Set<Key>(["topics", "aptitudeTopics"]);

export function isKey(k: string): k is Key {
  return (KNOWN as readonly string[]).includes(k);
}

/** Coerce any option payload (array or map) to its string values. */
export function optionsToArray(options: unknown): string[] {
  if (Array.isArray(options)) return options.map(String);
  if (options && typeof options === "object") return Object.values(options as AnyRec).map(String);
  return [];
}

/** JSON-safe option map ({ A: "…", B: "…" }) for Prisma Json columns. */
export function optionsToObject(options: unknown): Record<string, string> {
  const arr = optionsToArray(options);
  const keys = ["A", "B", "C", "D", "E", "F"];
  const out: Record<string, string> = {};
  arr.forEach((v, i) => {
    out[keys[i] || String(i)] = v;
  });
  return out;
}

/** Coerce a string/array payload to a clean, non-empty string array. */
export function asStringArray(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String).filter((s) => s.trim() !== "");
  if (typeof v === "string" && v.trim()) return [v];
  return [];
}
