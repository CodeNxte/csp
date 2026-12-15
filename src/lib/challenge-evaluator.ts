/**
 * Case-insensitive, whitespace-trimmed, and format-resilient string evaluation
 * for Open-Search IQ Puzzles and Technical Riddles.
 */
export function evaluateAnswer(submitted: string, expectedPattern: string): boolean {
  if (!submitted || !expectedPattern) return false;

  const s = submitted.trim().toLowerCase();
  const e = expectedPattern.trim().toLowerCase();

  // 1. Direct exact or lower-case match
  if (s === e) return true;

  // 2. Compact match (stripping all internal whitespace)
  // Handles cases like "O(n log^2 n)" vs "O(n log^2n)" or "defect, defect" vs "defect,defect"
  const sCompact = s.replace(/\s+/g, "");
  const eCompact = e.replace(/\s+/g, "");
  if (sCompact === eCompact) return true;

  // 3. Single-space normalized match
  const sNorm = s.replace(/\s+/g, " ");
  const eNorm = e.replace(/\s+/g, " ");
  if (sNorm === eNorm) return true;

  // 4. Quotation mark stripping (e.g. '"CareerSphere"' or "'kubernetes'")
  const stripWrappingQuotes = (str: string) => str.replace(/^["'`]|["'`]$/g, "").trim();
  if (stripWrappingQuotes(sCompact) === stripWrappingQuotes(eCompact)) return true;

  // 5. Pipe/or-separated alternate answers (e.g. "O(N) | O(n)")
  if (e.includes("|")) {
    const parts = e.split("|").map((p) => p.trim());
    for (const part of parts) {
      if (s === part || sCompact === part.replace(/\s+/g, "")) return true;
    }
  }

  // 6. Regular expression evaluation if expectedPattern contains regex meta-characters
  try {
    const rx = new RegExp(`^${expectedPattern.trim()}$`, "i");
    if (rx.test(submitted.trim())) return true;
  } catch {
    // pattern was not a valid RegExp syntax, ignore
  }

  return false;
}
