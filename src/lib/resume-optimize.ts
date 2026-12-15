/**
 * Whole-document resume optimization - the pure plan layer.
 *
 * No Prisma, no network, no clock: the same content always produces the same
 * plan, so every suggestion can be reviewed before anything is written.
 * `POST /api/resume/:id/optimize` builds the plan and
 * `POST /api/resume/:id/optimize/apply` writes exactly the items the user
 * accepted. Nothing here ever invents content - a suggestion only rewrites
 * text that already exists in the resume.
 */
import {
  normalizeContent,
  type CustomSection,
  type ResumeContent,
} from "@/features/builds/ResumeBuilder/contentModel";

type AnyRec = Record<string, unknown>;

/** One suggested rewrite, addressed to an exact location in the content. */
export interface OptimizeItem {
  sectionKey: string;
  entryId?: string;
  bulletIndex?: number;
  label: string;
  original: string;
  suggested: string;
  rationale: string;
}

/** An addressable piece of resume text the optimizer is allowed to rewrite. */
export interface OptimizeTarget {
  sectionKey: string;
  entryId?: string;
  bulletIndex?: number;
  label: string;
  original: string;
}

/** Plan size cap - past ~20 suggestions the review UI stops being useful. */
const MAX_ITEMS = 20;

/** Sections whose entries own bullet lists. */
const BULLET_SECTIONS = ["experience", "projects"] as const;

const SECTION_LABELS: Record<string, string> = {
  summary: "Professional summary",
  experience: "Work experience",
  projects: "Projects",
};

function str(value: unknown): string {
  if (typeof value === "string") return value;
  return value === undefined || value === null ? "" : String(value);
}

function recordsOf(value: unknown): AnyRec[] {
  return Array.isArray(value)
    ? value.filter((e): e is AnyRec => !!e && typeof e === "object" && !Array.isArray(e))
    : [];
}

function stringsOf(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((s): s is string => typeof s === "string") : [];
}

/** Normalize defensively: a malformed stored row must never throw here. */
function safeNormalize(content: unknown): ResumeContent {
  try {
    return normalizeContent(content && typeof content === "object" ? (content as ResumeContent) : {});
  } catch {
    return { ...(content && typeof content === "object" ? (content as ResumeContent) : {}) };
  }
}

function describeEntry(sectionKey: string, entry: AnyRec, index: number): string {
  const title = str(entry.title ?? entry.name ?? entry.role).trim();
  const org = str(entry.company ?? entry.org ?? entry.school).trim();
  const head = [title, org].filter(Boolean).join(", ");
  return head || `${sectionKey === "projects" ? "Project" : "Entry"} ${index + 1}`;
}

/**
 * Every addressable target: the summary plus each non-empty experience/project
 * bullet. Ids come from `normalizeContent`, so a target resolved here matches
 * the content the apply route reads back from the database.
 */
export function collectOptimizeTargets(content: ResumeContent): OptimizeTarget[] {
  const c = safeNormalize(content);
  const targets: OptimizeTarget[] = [];
  const summary = str(c.summary);
  if (summary.trim()) {
    targets.push({ sectionKey: "summary", label: SECTION_LABELS.summary, original: summary });
  }
  for (const sectionKey of BULLET_SECTIONS) {
    recordsOf(c[sectionKey]).forEach((entry, index) => {
      stringsOf(entry.bullets).forEach((bullet, bulletIndex) => {
        if (!bullet.trim()) return;
        targets.push({
          sectionKey,
          entryId: str(entry.id) || undefined,
          bulletIndex,
          label: `${SECTION_LABELS[sectionKey]} - ${describeEntry(sectionKey, entry, index)}, bullet ${bulletIndex + 1}`,
          original: bullet,
        });
      });
    });
  }
  return targets;
}

// -- Deterministic rewrite rules: no facts, no invented metrics --

/** Weak/passive openers rewritten as a strong action verb. */
const WEAK_OPENERS: Array<{ pattern: RegExp; verb: string; gerund?: boolean }> = [
  { pattern: /^(?:was|were)\s+responsible\s+for\s+/i, verb: "Owned " },
  { pattern: /^responsible\s+for\s+/i, verb: "Owned " },
  { pattern: /^in\s+charge\s+of\s+/i, verb: "Led " },
  { pattern: /^tasked\s+with\s+/i, verb: "Owned " },
  { pattern: /^worked\s+closely\s+with\s+/i, verb: "Collaborated with " },
  { pattern: /^worked\s+on\s+/i, verb: "Built " },
  { pattern: /^worked\s+with\s+/i, verb: "Partnered with " },
  // "Helped to <verb>" needs the following verb in gerund form to stay readable.
  { pattern: /^helped\s+to\s+/i, verb: "Supported ", gerund: true },
  { pattern: /^assisted\s+(?:with|in)\s+/i, verb: "Supported " },
  { pattern: /^participated\s+in\s+/i, verb: "Contributed to " },
  { pattern: /^involved\s+in\s+/i, verb: "Contributed to " },
  { pattern: /^handled\s+/i, verb: "Managed " },
  { pattern: /^utilized\s+/i, verb: "Leveraged " },
  { pattern: /^used\s+(?!to\b)/i, verb: "Leveraged " },
  { pattern: /^made\s+/i, verb: "Created " },
  { pattern: /^did\s+/i, verb: "Delivered " },
  { pattern: /^fixed\s+/i, verb: "Resolved " },
  { pattern: /^wrote\s+/i, verb: "Authored " },
];

/** Filler tightened in place; every replacement keeps the original meaning. */
const FILLERS: Array<{ pattern: RegExp; replacement: string; note: string }> = [
  { pattern: /\bin order to\b/gi, replacement: "to", note: '"in order to" is now "to"' },
  { pattern: /\bdue to the fact that\b/gi, replacement: "because", note: '"due to the fact that" is now "because"' },
  { pattern: /\b(?:was|were) able to\b/gi, replacement: "", note: 'removed the hedge "(was|were) able to"' },
  { pattern: /\bduties included\b/gi, replacement: "", note: 'removed the filler "duties included"' },
  { pattern: /\bplayed a (?:key|vital|critical|major) role in\b/gi, replacement: "drove", note: '"played a ... role in" is now "drove"' },
  { pattern: /\butilized\b/gi, replacement: "used", note: '"utilized" is now "used"' },
  { pattern: /\s&\s/g, replacement: " and ", note: 'spelled out "&" so keyword parsers read the whole word' },
];

/** Clichés that carry no information and are safe to delete outright. */
const CLICHES = [
  "results-driven", "result driven", "detail-oriented", "detail oriented", "hard-working", "hard working",
  "self-starter", "self starter", "team player", "go-getter", "go getter", "dynamic professional",
  "proven track record", "think outside the box", "outside the box", "highly motivated", "goal-oriented",
  "goal oriented", "excellent communication skills", "best of breed", "value add", "wear many hats",
  "references available upon request", "jack of all trades",
];

/** Weak-summary markers: reported to the user, never rewritten into a claim. */
const WEAK_MARKERS = [
  "motivated", "passionate", "seeking", "looking for", "aspiring", "various", "responsible for",
  "synergy", "guru", "ninja", "hard worker", "fast learner",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Collapse duplicate whitespace and fix punctuation spacing. */
function tidy(text: string): string {
  return text
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/([.,;:!?])([A-Za-z])/g, "$1 $2")
    .trim();
}

function capitalize(text: string): string {
  return text ? text[0].toUpperCase() + text.slice(1) : text;
}

function lowerFirst(text: string): string {
  return text ? text[0].toLowerCase() + text.slice(1) : text;
}

interface Rewrite {
  text: string;
  notes: string[];
}

/** Verbs whose gerund is not formed by a rule. */
const IRREGULAR_GERUNDS: Record<string, string> = {
  be: "being", do: "doing", go: "going", have: "having", lie: "lying", die: "dying", tie: "tying",
};

/** Verb -> gerund ("build" -> "building"); null when the word is not a plain verb. */
function gerund(verb: string): string | null {
  const word = verb.toLowerCase();
  if (!/^[a-z]+$/.test(word)) return null;
  if (IRREGULAR_GERUNDS[word]) return IRREGULAR_GERUNDS[word];
  if (/[^aeiou][aeiou][^aeiouwxy]$/.test(word)) return `${word}${word.slice(-1)}ing`; // run -> running
  if (/[^aeiou]e$/.test(word)) return `${word.slice(0, -1)}ing`; // create -> creating
  return `${word}ing`; // build -> building
}

function applyOpeners(text: string, notes: string[]): string {
  for (const rule of WEAK_OPENERS) {
    const matched = text.match(rule.pattern);
    if (!matched) continue;
    const rest = text.slice(matched[0].length);
    if (rule.gerund) {
      // "Helped to build X" -> "Supported building X": the infinitive has to
      // become a gerund or the sentence stops reading as English. If the next
      // word is not a plain verb, leave the bullet alone instead.
      const words = rest.match(/^([A-Za-z]+)(.*)$/);
      const form = words ? gerund(words[1]) : null;
      if (!words || !form) continue;
      const gerundForm = /^[A-Z]/.test(words[1]) ? capitalize(form) : form;
      notes.push(`Replaced the weak opener "${matched[0].trim()}" with the action verb "${rule.verb.trim()}${gerundForm}".`);
      return rule.verb + gerundForm + words[2];
    }
    // Keep acronyms ("APIs") and proper nouns capitalised; ordinary words drop
    // to lower case so "Built the billing system" reads as one sentence.
    const tail = /^[A-Z][a-z]/.test(rest) ? lowerFirst(rest) : rest;
    notes.push(`Replaced the weak opener "${matched[0].trim()}" with the action verb "${rule.verb.trim()}".`);
    return rule.verb + tail;
  }
  return text;
}

function applyFillers(text: string, notes: string[]): string {
  let out = text;
  for (const { pattern, replacement, note } of FILLERS) {
    const next = out.replace(pattern, replacement);
    if (next !== out) {
      out = next;
      notes.push(`Tightened wording: ${note}.`);
    }
  }
  return out;
}

function stripCliches(text: string, notes: string[]): string {
  let out = text;
  for (const cliche of CLICHES) {
    const next = out.replace(new RegExp(`\\b${escapeRegExp(cliche)}\\b,?\\s*`, "gi"), "");
    if (next !== out) {
      out = next;
      notes.push(`Removed the cliche "${cliche}".`);
    }
  }
  return out
    .replace(/,\s*,/g, ",")
    .replace(/\s{2,}/g, " ")
    .replace(/\s*\b(?:a|an|the)\s+([.,;:])/gi, "$1")
    .replace(/\s*\b(?:with|of|for|and|in|to|at|by|from)\s+([.,;:])/gi, "$1")
    .trim();
}

/** Summary: clichés and grammar only - never a metric the user did not write. */
function rewriteSummary(text: string): Rewrite {
  const notes: string[] = [];
  const tidied = tidy(text);
  if (tidied !== text) notes.push("Fixed spacing and punctuation.");
  const out = stripCliches(tidied, notes);
  if (out !== tidied) {
    const lower = out.toLowerCase();
    if (WEAK_MARKERS.some((marker) => lower.includes(marker))) {
      notes.push("Flagged weak phrasing - anchor the summary with your real years of experience and one outcome you can back up; no number was invented for you.");
    } else if (out.trim().length < 160) {
      notes.push("Summary is short - state your title, years of experience, core skills, and one quantified result that is actually true.");
    }
  }
  return { text: capitalize(out), notes };
}

/** Bullet: action verbs, filler, and readability only. */
function rewriteBullet(text: string): Rewrite {
  const notes: string[] = [];
  const tidied = tidy(text);
  if (tidied !== text) notes.push("Fixed spacing and punctuation.");
  const out = capitalize(tidy(applyFillers(applyOpeners(tidied, notes), notes)));
  return { text: out, notes };
}

/**
 * Deterministic improvement plan for the whole document. Bullets with no rule
 * match are left out entirely, so every item is an actual change.
 */
export function heuristicOptimizePlan(content: ResumeContent): OptimizeItem[] {
  const items: OptimizeItem[] = [];
  for (const target of collectOptimizeTargets(content)) {
    if (items.length >= MAX_ITEMS) break;
    const rewrite = target.sectionKey === "summary" ? rewriteSummary(target.original) : rewriteBullet(target.original);
    if (!rewrite.text || rewrite.text === target.original) continue;
    items.push({
      sectionKey: target.sectionKey,
      entryId: target.entryId,
      bulletIndex: target.bulletIndex,
      label: target.label,
      original: target.original,
      suggested: rewrite.text,
      rationale: rewrite.notes.join(" ") || "Tightened wording for clarity and ATS readability.",
    });
  }
  return items;
}

// -- Applying a chosen plan (the only writer in this module) --

/** Write one bullet. Returns false for an unknown section, id or index. */
function applyBulletWrite(
  content: ResumeContent,
  sectionKey: string,
  entryId: string,
  bulletIndex: number,
  text: string,
): boolean {
  if (sectionKey !== "experience" && sectionKey !== "projects") return false;
  let applied = false;
  const entries = recordsOf((content as AnyRec)[sectionKey]);
  (content as AnyRec)[sectionKey] = entries.map((entry) => {
    if (applied || str(entry.id) !== entryId) return entry;
    const bullets = stringsOf(entry.bullets);
    if (bulletIndex < 0 || bulletIndex >= bullets.length) return entry;
    if (bullets[bulletIndex] === text) return entry;
    bullets[bulletIndex] = text;
    applied = true;
    return { ...entry, bullets };
  });
  return applied;
}

/** Write the summary or a custom section's content. Unknown keys are skipped. */
function applyTextWrite(content: ResumeContent, sectionKey: string, text: string): boolean {
  if (sectionKey === "summary") {
    if (str(content.summary) === text) return false;
    content.summary = text;
    return true;
  }
  const sections: unknown[] = Array.isArray(content.customSections) ? content.customSections : [];
  let applied = false;
  const next = sections.map((section) => {
    if (applied || !section || typeof section !== "object") return section;
    const record = section as AnyRec;
    const id = str(record.id);
    const title = str(record.title);
    if (sectionKey !== id && (!title || sectionKey.toLowerCase() !== title.toLowerCase())) return section;
    if (str(record.content) === text) return section;
    applied = true;
    return { ...record, content: text };
  });
  content.customSections = next as CustomSection[];
  return applied;
}

/**
 * Apply the chosen items to a copy of the content and return a normalized new
 * object. Unknown section keys, missing entry ids and out-of-range bullet
 * indexes are skipped silently, never thrown, and a write that would not
 * change the text is rejected.
 */
export function applyOptimizeItems(
  content: ResumeContent,
  items: Array<{ sectionKey: string; entryId?: string; bulletIndex?: number; text: string }>,
): ResumeContent {
  const next: ResumeContent = content && typeof content === "object" ? { ...content } : {};
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || typeof item !== "object") continue;
    const sectionKey = str(item.sectionKey).trim();
    const text = str(item.text);
    if (!sectionKey || !text.trim()) continue;
    const entryId = str(item.entryId).trim();
    const bulletIndex = typeof item.bulletIndex === "number" ? item.bulletIndex : undefined;
    if (entryId) {
      if (bulletIndex === undefined || !Number.isInteger(bulletIndex)) continue;
      applyBulletWrite(next, sectionKey, entryId, bulletIndex, text);
    } else if (bulletIndex !== undefined) {
      continue; // a bullet index without an entry id cannot be addressed
    } else {
      applyTextWrite(next, sectionKey, text);
    }
  }
  return safeNormalize(next);
}

// -- Job description gap comparison --

const STOPWORDS = new Set(
  `
  a about above across after again against all almost along already also although always am among an and another any
  anybody anyone anything are around as at back be became because become becomes been before being below best better
  between both but by came can cannot come could day days did do does doing done down during each either else end
  enough ensure etc even ever every everyone everything excellent experience experienced for from further get given
  goes going got had has have having he her here hers herself him himself his how however i if in instead into is it
  its itself job jobs just keep kept kind know like made make many may me might mine more most much must my myself
  near need needs never new next no nor not now of off often on once one only onto opportunity or organization other
  others otherwise our ours ourselves out over own part per perhaps please position preferred put qualification
  qualifications really required requirement requirements responsibility responsibilities right role roles said same see
  seem seen several shall she should since so some someone something sometimes soon still strong such support than
  that the their theirs them themselves then there these they thing things this those through thus to together too
  toward under until up upon us use used using very via want was way we well went were what when where whether
  which while who whom whose why will with within without work working works would yet year years you your yours
  yourself ability able apply applying candidate candidates company companies description duties duty email equivalent
  key knowledge looking skill skills team teams time title
  `
    .trim()
    .split(/\s+/),
);

/** Lowercase, stopword-filtered JD terms (length >= 3). */
function significantTerms(text: string): string[] {
  const tokens = String(text || "").toLowerCase().match(/[a-z0-9][a-z0-9+#./-]*/g) || [];
  const terms: string[] = [];
  for (const token of tokens) {
    const term = token.replace(/^[./-]+/, "").replace(/[./-]+$/, "");
    if (term.length < 3 || STOPWORDS.has(term) || terms.includes(term)) continue;
    terms.push(term);
  }
  return terms;
}

/** Plain text of the whole resume, used for keyword matching only. */
function resumeText(content: ResumeContent): string {
  const c = safeNormalize(content);
  const parts: string[] = [];
  const push = (value: unknown) => {
    const text = str(value).trim();
    if (text) parts.push(text);
  };
  push(c.summary);
  for (const group of recordsOf(c.skills)) push([group.group, stringsOf(group.items).join(", ")].join(" "));
  for (const sectionKey of BULLET_SECTIONS) {
    for (const entry of recordsOf(c[sectionKey])) {
      push([entry.title, entry.company, entry.name, entry.tech, stringsOf(entry.bullets).join(" ")].join(" "));
    }
  }
  const listKeys = ["education", "certifications", "achievements", "strengths", "languages", "awards", "publications", "volunteering"];
  for (const key of listKeys) {
    for (const entry of recordsOf(c[key])) push(Object.values(entry).join(" "));
  }
  for (const section of recordsOf(c.customSections)) push([section.title, section.content].join(" "));
  return parts.join("\n");
}

/**
 * Which significant JD terms the resume already covers. `missing` lists words
 * to consider - never a qualification, and nothing is added anywhere.
 */
export function jdGapComparison(content: ResumeContent, jobDescription: string): { matched: string[]; missing: string[] } {
  const lower = resumeText(content).toLowerCase();
  const matched: string[] = [];
  const missing: string[] = [];
  for (const term of significantTerms(jobDescription)) {
    if (lower.includes(term)) matched.push(term);
    else missing.push(term);
  }
  return { matched: matched.slice(0, 40), missing: missing.slice(0, 40) };
}

/** True when at least one summary or bullet exists for the optimizer to refine. */
export function hasOptimizableContent(content: ResumeContent): boolean {
  const c = safeNormalize(content);
  if (str(c.summary).trim()) return true;
  return BULLET_SECTIONS.some((sectionKey) =>
    recordsOf(c[sectionKey]).some((entry) => stringsOf(entry.bullets).some((bullet) => bullet.trim())),
  );
}

function targetKey(sectionKey: string, entryId?: string, bulletIndex?: number): string {
  return `${sectionKey}|${entryId ?? ""}|${bulletIndex ?? ""}`;
}

/**
 * Validate a model response into the same OptimizeItem shape the heuristic
 * engine produces. Targets that do not exist in the content, no-op rewrites and
 * oversized text are dropped rather than trusted.
 */
export function buildOptimizeItemsFromAi(rawModelItems: unknown, content: ResumeContent): OptimizeItem[] {
  const targets = new Map(
    collectOptimizeTargets(content).map((target) => [targetKey(target.sectionKey, target.entryId, target.bulletIndex), target]),
  );
  const items: OptimizeItem[] = [];
  const seen = new Set<string>();
  if (!Array.isArray(rawModelItems)) return items;
  for (const raw of rawModelItems) {
    if (items.length >= MAX_ITEMS) break;
    const record = (raw && typeof raw === "object" ? raw : {}) as AnyRec;
    const sectionKey = str(record.sectionKey).trim();
    const suggested = str(record.suggested).trim();
    if (!sectionKey || !suggested) continue;
    const entryId = str(record.entryId).trim() || undefined;
    const bulletIndex =
      typeof record.bulletIndex === "number" && Number.isInteger(record.bulletIndex) && record.bulletIndex >= 0
        ? record.bulletIndex
        : undefined;
    const key = targetKey(sectionKey, entryId, bulletIndex);
    const target = targets.get(key);
    // Unknown target, a repeat of one already suggested, or a no-op rewrite.
    if (!target || seen.has(key) || target.original.trim() === suggested) continue;
    seen.add(key);
    items.push({
      sectionKey: target.sectionKey,
      entryId: target.entryId,
      bulletIndex: target.bulletIndex,
      label: str(record.label).trim().slice(0, 200) || target.label,
      original: target.original,
      suggested: suggested.slice(0, 2000),
      rationale: (str(record.rationale).trim() || "Improved clarity and impact without adding facts.").slice(0, 2000),
    });
  }
  return items;
}