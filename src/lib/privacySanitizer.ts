/**
 * privacySanitizer — strict PII redaction for anything that leaves the app
 * toward an AI model or an AI-bound store.
 *
 * Policy (CareerSphereAI Privacy-First contract):
 *   NEVER send or store-in-prompt: phone numbers, email addresses, or
 *   government/door identifiers — even if the user's resume contains them or
 *   the user speaks them aloud.
 *
 *   KEEP untouched: candidate name, job titles, skills, companies, education,
 *   project descriptions, certifications, achievements and quantified claims.
 */

/** Email addresses — removed completely. */
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

/**
 * Phone numbers — Indian & international formats (10-digit mobiles, +91,
 * landline groupings with spaces/dashes/parentheses). Removed completely.
 * Minimum ~7 contiguous digits so short figures (years, scores, "3 years")
 * are never damaged; explicit "+<country code>" prefixes are always treated
 * as phone context regardless of length.
 */
const PHONE_RE =
  /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/g;

/** Anything after a "+" country code with 6+ digits is phone context. */
const INTL_PHONE_RE = /\+\d{1,3}[\s-]?\d{6,14}/g;

/**
 * Optional sensitive identifiers (Indian context). Enabled with
 * `{ redactIds: true }` for pipelines that never legitimately need them.
 */
const PAN_RE = /\b[A-Z]{5}\d{4}[A-Z]\b/g;
const AADHAAR_RE = /\b\d{4}\s?\d{4}\s?\d{4}\b/g;
/** Door / street numbers prefixed by address cues (Door No, Flat No, #, House No). */
const DOOR_RE =
  /\b(?:door|flat|house|plot|room|suite|apt|apartment)\s*(?:no\.?|number|#)?\s*[:\-]?\s*[\w/-]{1,10}\b/gi;

/** Labels whose values are contact details even when free-form. */
const CONTACT_LABEL_RE =
  /^((?:email|e-mail|mail|phone|mobile|contact|tel|telephone|whatsapp|linkedin-url)\s*(?:no\.?|number|id|address)?\s*[:\-]\s*).*$/gim;

function stripContactLabelledLines(text: string): string {
  // Contact-labelled lines carry nothing but PII; drop the whole line.
  return text.replace(/^.*\b(email|e-mail|phone|mobile|contact no|contact number|tel(?:ephone)?)\s*[:\-−–]\s*[^\n]*$/gim, "");
}

/**
 * Redact PII from free text while preserving professional content.
 *
 * @param inputText  raw resume text / transcript / prompt payload
 * @param opts.redactIds  also strip PAN / Aadhaar / door numbers (default false)
 */
export function sanitizePII(
  inputText: string,
  opts: { redactIds?: boolean } = {},
): string {
  if (!inputText) return "";
  let text = String(inputText);

  // 1. Drop lines that are purely contact-label + value ("Email: x@y.com").
  text = stripContactLabelledLines(text);
  text = text.replace(CONTACT_LABEL_RE, "");

  // 2. Emails first (before the broad phone regex can mangle them).
  text = text.replace(EMAIL_RE, "");

  // 3. International numbers with explicit country codes.
  text = text.replace(INTL_PHONE_RE, "");

  // 4. Broad domestic / international phone shapes.
  text = text.replace(PHONE_RE, "");

  // 5. Optional sensitive IDs.
  if (opts.redactIds) {
    text = text.replace(PAN_RE, "");
    text = text.replace(AADHAAR_RE, "");
    text = text.replace(DOOR_RE, "");
  }

  // 6. Collapse whitespace left behind by removals (no double spaces / orphans).
  text = text
    .split("\n")
    .map((line) => line.replace(/[ \t]{2,}/g, " ").trim())
    .filter((line, idx, arr) => line.length > 0 || (idx > 0 && arr[idx - 1].length > 0))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return text;
}

/** True when the text still contains an email or a phone-shaped number. */
export function containsPII(inputText: string): boolean {
  if (!inputText) return false;
  // Fresh regexes: the module-level ones are global (sticky lastIndex breaks
  // repeated .test() calls).
  return (
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/.test(inputText) ||
    /\+\d{1,3}[\s-]?\d{6,14}/.test(inputText) ||
    /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{3,5}\)?[\s-]?)?\d{3,5}[\s-]?\d{4,5}/.test(inputText)
  );
}

/**
 * Sanitize every string field of a structured resume payload (skills,
 * projects, experience arrays) — used before persisting or prompting.
 */
export function sanitizeStructuredResumeFields<T>(fields: T): T {
  if (Array.isArray(fields)) {
    return fields
      .map((f) => (typeof f === "string" ? sanitizePII(f) : sanitizeStructuredResumeFields(f)))
      .filter((f) => (typeof f === "string" ? f.trim().length > 0 : true)) as unknown as T;
  }
  if (fields && typeof fields === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(fields as Record<string, unknown>)) {
      out[k] = typeof v === "string" ? sanitizePII(v) : sanitizeStructuredResumeFields(v);
    }
    return out as T;
  }
  return fields;
}
