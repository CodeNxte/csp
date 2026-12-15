"use client";

/**
 * Shared hardened clipboard helper.
 *
 * - Clipboard API first; transparently falls back to the legacy
 *   `document.execCommand("copy")` path on insecure contexts (http),
 *   permission denials, or unsupported browsers.
 * - Returns `false` instead of throwing so call sites can show a
 *   consistent polite error toast/value state.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
      throw new Error("Clipboard API unavailable");
    }
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}
