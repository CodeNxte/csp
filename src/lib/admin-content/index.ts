/**
 * Admin-managed content collections - facade module.
 *
 * The concrete implementations live in the sibling domain modules:
 *   shared.ts     - row shape, coercion helpers, collection registry
 *   sanitize.ts   - allow-list field copying and normalization rules
 *   list-rows.ts  - per-collection listing (GET)
 *   create-row.ts - single-row create (POST)
 *   builders.ts   - pure row payloads shared by create and import
 *   delegates.ts  - per-collection Prisma delegate resolution
 *   sync.ts       - cross-table derivations triggered by writes
 *   import-rows.ts- bulk import, validation and dedupe pipeline
 * This barrel re-exports every previously-public name so existing
 * `import … from "@/lib/admin-content"` call sites keep working unchanged.
 */

export { isKey, KNOWN, optStrDefault, type AnyRec } from "./shared";
export { contentRowDelegate } from "./delegates";
export type { ContentRowDelegate } from "./delegates";
export { listRows } from "./list-rows";
export { createRow } from "./create-row";
export { ensureAptitudeHierarchy, syncRoleSkills } from "./sync";
export { importRows } from "./import-rows";
export { validateRows } from "./dedupe";
