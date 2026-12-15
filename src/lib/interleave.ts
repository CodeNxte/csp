/**
 * Difficulty interleaving for test delivery.
 *
 * Test selection guarantees per-tier counts (e.g. 10 Easy + 10 Medium + 10
 * Hard); this helper merges the tier groups so consecutive questions alternate
 * difficulty instead of presenting grouped blocks. Within a tier the persisted
 * selection order is preserved - only the *arrangement* across tiers changes,
 * never the question content.
 */
export function interleaveByTier<T>(groups: T[][]): T[] {
  let max = 0;
  for (const g of groups) if (g.length > max) max = g.length;
  const out: T[] = [];
  for (let i = 0; i < max; i += 1) {
    for (const g of groups) {
      if (i < g.length) out.push(g[i]);
    }
  }
  return out;
}
