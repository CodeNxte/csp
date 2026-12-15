/**
 * Built-in skill prerequisite graph and the shared prerequisite-ordered list
 * helper. Pure leaf module: importable by both server evaluation engines and
 * the client curriculum planner (and by unit tests) without touching Prisma.
 */

/** Normalised skill keys. */
export const BUILTIN_PREREQS: Record<string, string[]> = {
  html: [],
  css: ["html"],
  javascript: ["css"],
  typescript: ["javascript"],
  react: ["javascript"],
  "next.js": ["react"],
  "node.js": ["javascript"],
  prisma: ["typescript"],
  "tailwind css": ["css"],
  "app router": ["next.js"],
  ssr: ["next.js"],
  isr: ["next.js"],
  "api routes": ["next.js"],
  graphql: ["javascript"],
  authentication: ["javascript"],
  "performance optimization": ["react"],
};

/** External consumers normalise with the shared normKey helper. */
import { normKey } from "./normalization";

export function prereqsFor(skill: string): string[] {
  return BUILTIN_PREREQS[normKey(skill)] ?? [];
}

/**
 * Stable topological repositioning: a skill whose prerequisite exists later in
 * the list has that prerequisite moved to sit immediately before it. This can
 * only shift core-language skills (html/css/js), which is exactly what
 * prerequisites mean. Passes are bounded; the list length is a safe bound.
 * Mutates and returns the same array.
 */
export function applyPrereqOrdering<T extends { skillName: string }>(skills: T[]): T[] {
  for (let pass = 0; pass < Math.min(skills.length, 4); pass += 1) {
    let changed = false;
    for (let i = 0; i < skills.length; i += 1) {
      const item = skills[i];
      for (const dep of prereqsFor(item.skillName)) {
        const j = skills.findIndex((s, idx) => idx > i && normKey(s.skillName) === dep);
        if (j === -1) continue;
        // Move the prerequisite to directly before its dependant.
        const [prereq] = skills.splice(j, 1);
        skills.splice(j > i ? i : i - 1, 0, prereq);
        changed = true;
        break; // one move per inspection keeps the indices sane
      }
    }
    if (!changed) return skills;
  }
  return skills;
}
