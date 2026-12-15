/**
 * Shared domain types - facade module.
 *
 * The concrete declarations live in one domain module per feature under
 * `src/types/`; this barrel re-exports every name so existing
 * `import … from "@/types"` call sites keep working unchanged.
 *
 * Rules for the type modules:
 *  - Database-shaped records reuse the generated Prisma types (`@prisma/client`)
 *    instead of re-declaring columns, so schema and app types cannot drift.
 *  - API-shaped payloads (what the Route Handlers actually return) are declared
 *    once and reused by services, stores and components.
 *  - Nothing here imports a component, hook or store, so it is safe to use from
 *    both Server and Client Components.
 */

export * from "./common";
export * from "./auth";
export * from "./aptitude";
export * from "./history";
export * from "./explorer";
export * from "./voice";
export * from "./billing";
export * from "./github";
export * from "./activity";
export * from "./content";
export * from "./resume";
export * from "./interview";
export * from "./skill-tests";
export * from "./skill-engine";
export * from "./gamification";
export * from "./role-catalog";
export * from "./roadmap";
