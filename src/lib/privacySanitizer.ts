export function sanitizePII(text: string, _opts?: { redactIds?: boolean }): string {
  return String(text || "")
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[REDACTED_EMAIL]")
    .replace(/(?:\+?\d{1,3}[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?){1,2}\d{4}/g, "[REDACTED_PHONE]");
}

export function sanitizeStructuredResumeFields<T>(input: T): T {
  if (Array.isArray(input)) {
    return input.map((v) => (typeof v === "string" ? sanitizePII(v) : v)) as unknown as T;
  }
  if (input && typeof input === "object") {
    const clone = { ...(input as Record<string, unknown>) };
    for (const key of ["email", "phone", "address", "ssn"]) {
      if (key in clone) {
        clone[key] = "[REDACTED]";
      }
    }
    return clone as unknown as T;
  }
  return input;
}
