export function evaluateAnswer(submittedText: string, expectedPattern: string): boolean {
  const cleaned = submittedText.trim().toLowerCase();
  if (!cleaned) return false;
  if (!expectedPattern || !expectedPattern.trim()) {
    return cleaned.length >= 2;
  }

  // Support pipe-separated alternatives or regex pattern inside /.../
  if (expectedPattern.startsWith("/") && expectedPattern.lastIndexOf("/") > 1) {
    const last = expectedPattern.lastIndexOf("/");
    const pattern = expectedPattern.slice(1, last);
    const flags = expectedPattern.slice(last + 1) || "i";
    try {
      return new RegExp(pattern, flags).test(cleaned);
    } catch {
      /* fallback below */
    }
  }

  const variants = expectedPattern
    .split("|")
    .map((v) => v.trim().toLowerCase())
    .filter(Boolean);

  return variants.some((v) => cleaned === v || cleaned.includes(v));
}
