/** Pure shared normalizers - safe for client bundles and pure tests. */

export function normKey(v: string): string {
  return v
    .toLowerCase()
    .replace(/[^a-z0-9+#. ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function strList(v: unknown): string[] {
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : [];
}
