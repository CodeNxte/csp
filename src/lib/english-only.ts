export function sanitizeEnglishText(input: string): string {
  return String(input || "")
    .replace(/[^\x20-\x7E\n\r\t]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
