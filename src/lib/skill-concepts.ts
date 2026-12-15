/**
 * Concept taxonomy and deterministic question→concept classification.
 *
 * The Skill Engine evaluates every submitted answer against the concept the
 * question actually tests, then aggregates concept-level performance. The
 * classification is a pure function of the persisted question record, so the
 * same question always maps to the same concept:
 *
 *   1. `topic` differs from the skill name      → the persisted subtopic IS the
 *      concept ("topic" mapping - the bank's own canonical mapping wins).
 *   2. `topic` equals the skill name (no
 *      concept granularity was generated)       → keyword match against this
 *      module's curated per-skill syllabus ("taxonomy" mapping - the repair
 *      step).
 *   3. No pattern matches but the row has a
 *      topic                                     → the question stays in its
 *      canonical skill-level bucket ("skill" mapping; clearly flagged in the
 *      UI because concept-level conclusions are limited there).
 *   4. No topic at all and no pattern match      → "unmapped" - surfaced for
 *      review, never reassigned to an arbitrary topic.
 *
 * The syllabus is application skill data (same spirit as BUILTIN_PREREQS in
 * skill-roadmap.ts). Concept lists exist only where they are curated; skills
 * outside the taxonomy never get invented concepts. AI never assigns concepts.
 */

import { normKey } from "./normalization";

export { normKey };

export interface SkillConceptDef {
  concept: string;
  patterns: RegExp[];
}

export type ConceptMapping = "topic" | "taxonomy" | "skill" | "unmapped";

/** Curated concepts. Patterns deliberately use word boundaries to avoid cross-
 *  bucket drift; a question belongs to the FIRST matching concept. */
const JAVASCRIPT: SkillConceptDef[] = [
  {
    concept: "Promises, async/await and the event loop",
    patterns: [
      /\bpromise/i, /\basync\b/i, /\bawait\b/i, /event loop/i, /\bthen\b.*\bcatch\b/i,
      /microtask/i, /\bfetch\b/i, /\.then\(/i, /resolve|reject/i, /unhandled\s+rejection/i,
    ],
  },
  {
    concept: "Functions, closures and callbacks",
    patterns: [
      /closure/i, /callback/i, /lexical environment/i, /IIFE/i, /arrow function/i,
      /\breturn\b.*\bfunction\b/i, /higher[- ]order/i, /recursion/i, /currying/i,
    ],
  },
  {
    concept: "Arrays, objects and their methods",
    patterns: [
      /\barray\b/i, /\bobject\b/i, /\.map\(/i, /\.filter\(/i, /\.reduce\(/i,
      /\bspread\b/i, /\bdestructur/i, /\.slice\(/i, /\.splice\(/i, /\bpush\b|\bshift\b/i,
      /JSON\.(parse|stringify)/i, /\bkey\b.*\bvalue\b/i,
    ],
  },
  {
    concept: "Data types, coercion and equality",
    patterns: [
      /\btypeof\b/i, /\bcoercion\b/i, /===|==/i, /\bNaN\b/i, /\bundefined\b|\bnull\b/i,
      /truthy|falsy/i, /\btype convert/i, /\bNumber\(/i, /\bString\(/i, /\bboolean\b/i,
    ],
  },
  {
    concept: "Scope, hoisting and variables",
    patterns: [
      /\bscope\b/i, /\bhoist/i, /\blet\b|\bvar\b/, /temporal dead zone|\bTDZ\b/i, /\bglobal\b/i,
    ],
  },
  {
    concept: "Prototypes, classes and OOP concepts",
    patterns: [
      /prototype/i, /\bclass\b/i, /\bthis\b/i, /\bnew\b.*\bconstructor/i, / instanceof /i,
      /inheritance/i, /\bextends\b/i, /\bsuper\b/i, /\bgetter\b|\bsetter\b/i,
    ],
  },
  {
    concept: "DOM manipulation and events",
    patterns: [
      /\bDOM\b/i, /querySelector/i, /getElementById/i, /addEventListener/i,
      /event listener/i, /\bclick\b|\binput\b.*event/i, /event delegation/i, /\bcreateElement\b/i,
    ],
  },
  {
    concept: "Modules and the toolchain",
    patterns: [
      /\bimport\b|\bexport\b/i, /\bmodule\b/i, /ESM|CommonJS/i, /\bbundler\b/i, /\bwebpack\b/i,
    ],
  },
];

const TYPESCRIPT: SkillConceptDef[] = [
  {
    concept: "Types, interfaces and type annotations",
    patterns: [/interface/i, /\btype\s+\w+\s*=/i, /annotation/i, /\bunknown\b|\bany\b/i, /type assertion|\bas\s+\w+ generates/i, /\brequired\b.*\boptional\b/i, /\?/],
  },
  {
    concept: "Generics and utility types",
    patterns: [/generic/i, /<T\b|\b<T>/i, /\bPartial<|\bPick<|\bRecord</i, /\bkeyof\b|keyof/i, /utility type/i],
  },
  {
    concept: "Enums, literals and narrowing",
    patterns: [/\benum\b/i, /\bliteral\b/i, /narrow/i, /discriminated union/i, /\bunion\b|\bintersection\b/i, /\bnever\b/i],
  },
  {
    concept: "Compilation and configuration",
    patterns: [/tsconfig/i, /compile/i, /strict mode/i, /\bdeclaration file|\bd\.ts\b/i, /transpil/i],
  },
];

const SQL: SkillConceptDef[] = [
  {
    concept: "Queries, joins and subqueries",
    patterns: [/\bjoin\b/i, /\bleft\b.*\bright\b/i, /inner join|outer join/i, /\bsubquery\b|\bcross join\b/i, /self join/i, /\bunion\b/i],
  },
  {
    concept: "Aggregations and grouping",
    patterns: [/GROUP BY/i, /\bCOUNT\(|\bSUM\(|\bAVG\(|\bMIN\(|\bMAX\(/i, /HAVING/i, /aggregate/i],
  },
  {
    concept: "DDL and schema design",
    patterns: [/CREATE TABLE|ALTER TABLE|DROP TABLE|TRUNCATE/i, /\bprimary key\b/i, /\bforeign key\b/i, /\bconstraint\b/i, /normali[sz]/i, /\bERD\b|entity relationship/i],
  },
  {
    concept: "Transactions and concurrency",
    patterns: [/transaction/i, /\bcommit\b|\brollback\b/i, /\block\b/i, /\bdeadlock\b/i, /isolation level/i, /ACID/i],
  },
  {
    concept: "Indexes and performance",
    patterns: [/index/i, /EXPLAIN/i, /query plan/i, /full table scan/i, /\bmaterialized view\b/i],
  },
  {
    concept: "Views, procedures and administration",
    patterns: [/\bview\b/i, /stored procedure|\btrigger\b/i, /\bGRANT\b|\bprivilege\b/i, /\bbackup\b|\brestore\b/i],
  },
];

const REST_APIS: SkillConceptDef[] = [
  {
    concept: "HTTP methods and status codes",
    patterns: [/\bGET\b|\bPOST\b|\bPUT\b|\bPATCH\b|\bDELETE\b/i, /status code/i, /\b404\b|\b500\b|\b401\b|\b403\b|\b201\b/i, /idempoten/i],
  },
  {
    concept: "Requests, headers and payload design",
    patterns: [/header/i, /\bbody\b.*request|request.*\bbody\b/i, /payload/i, /content[- ]type/i, /query param/i, /path param/i],
  },
  {
    concept: "Design principles and versioning",
    patterns: [/REST|RESTful/i, /resource/i, /endpoint/i, /version/i, /pagination/i, /HATEOAS/i, /contract/i],
  },
  {
    concept: "Security and authentication",
    patterns: [/\bJWT\b|token/i, /OAuth|auth/i, /CORS/i, /rate limit/i, /HTTPS|\bTLS\b|\bSSL\b/i, /\bAPI key\b/i],
  },
  {
    concept: "Caching and documentation",
    patterns: [/cache/i, /ETag/i, /OpenAPI|swagger/i, /\bproxy\b/i, /load balanc/i],
  },
];

const GIT: SkillConceptDef[] = [
  {
    concept: "Commits, history and inspection",
    patterns: [/commit/i, /\blog\b/i, /\bdiff\b/i, /\blimb\b|bisect/i, /\bHEAD\b/i, /\bSHA\b|\bhash\b/i, /amend/i],
  },
  {
    concept: "Branching and merging",
    patterns: [/branch/i, /\bmerge\b/i, /fast[- ]forward/i, /\bfork\b/i, /pull request/i, /merge conflict/i],
  },
  {
    concept: "Remote workflows and collaboration",
    patterns: [/remote/i, /\bclone\b/i, /\bfetch\b/i, /\bpush\b/i, /\bpull\b/i, /upstream/i, /origin/i],
  },
  {
    concept: "Rewriting, restoring and safety nets",
    patterns: [/rebase/i, /\brevert\b/i, /\breset\b/i, /\bstash\b/i, /\bcherry[- ]pick\b/i, /\btag\b/i, /reflog/i, /\.gitignore\b/i],
  },
];

const HTML: SkillConceptDef[] = [
  {
    concept: "Semantic structure and document anatomy",
    patterns: [/semantic/i, /<section|<article|<header|<footer|<nav/i, /doctype/i, /<meta/i, /<head>|<body>/i],
  },
  {
    concept: "Forms and user input",
    patterns: [/<form|<input|<label|<select|<textarea/i, /validation|pattern attribute/i, /autocomplete/i],
  },
  {
    concept: "Accessibility (a11y)",
    patterns: [/accessibility|a11y/i, /aria[- ]/i, /alt attribute|\balt=/i, /screen reader/i, /tabindex/i],
  },
  {
    concept: "Media, tables and embedding",
    patterns: [/table|<tr|<td/i, /<video|<audio|<img/i, /iframe/i, /responsive image|srcset/i],
  },
];

const CSS: SkillConceptDef[] = [
  {
    concept: "Selectors, specificity and the cascade",
    patterns: [/selector/i, /specificity/i, /\bcascade\b/i, /inherit/i, /pseudo[- ]class|:hover|::before/i],
  },
  {
    concept: "Layout: flexbox, grid and positioning",
    patterns: [/flex/i, /\bgrid\b/i, /position/i, /z[- ]index/i, /display\s*[:=]/i, /float/i, /margin|padding/i],
  },
  {
    concept: "Box model and units",
    patterns: [/box model/i, /border[- ]box/i, /rem|em|% unit|viewport|vh|vw/i, /overflow/i],
  },
  {
    concept: "Responsive design and media queries",
    patterns: [/media query/i, /responsive/i, /breakpoint/i, /mobile[- ]first/i, /@supports/i],
  },
  {
    concept: "Visual effects and motion",
    patterns: [/animation/i, /transition/i, /transform/i, /keyframe/i, /shadow/i, /gradient/i],
  },
];

const REACT: SkillConceptDef[] = [
  {
    concept: "Components, props and JSX",
    patterns: [/component/i, /\bprop/i, /JSX/i, /element/i, /children/i, /\brender\b/i, /functional component/i],
  },
  {
    concept: "State management and hooks",
    patterns: [/useState|useReducer|useContext/i, /state/i, /hook/i, /lift.*state/i, /immutable.*state|controlled component/i],
  },
  {
    concept: "Effects, lifecycle and side effects",
    patterns: [/useEffect/i, /lifecycle/i, /side[- ]effect/i, /cleanup function/i, /dependency array/i, /unmount/i],
  },
  {
    concept: "Data flow, routing and apps architecture",
    patterns: [/router|route/i, /fetch.*data|data fetch/i, /caching|react query/i, /context/i, /portal/i, /code[- ]split/i],
  },
  {
    concept: "Performance and rendering behaviour",
    patterns: [/useMemo|useCallback/i, /memo/i, /re[- ]render|rerender/i, /virtual.*DOM/i, /key.*list|list.*key/i, /lazy/i, /profiler/i],
  },
];

const NODE_JS: SkillConceptDef[] = [
  {
    concept: "Modules and the ecosystem",
    patterns: [/require\(|import/i, /npm\b|package\.json|node_modules/i, /(CJS|CommonJS)/i, /ESM/i],
  },
  {
    concept: "Asynchronous runtime and event model",
    patterns: [/event loop/i, /\bnon[- ]blocking\b/i, /callback|promise|async/i, /\bstream\b/i, /\bbuffer\b/i, /libuv/i],
  },
  {
    concept: "Servers, middleware and routing",
    patterns: [/express/i, /middleware/i, /route|endpoint/i, /\bserver\b/i, /\bport\b/i],
  },
  {
    concept: "File system, process and environment",
    patterns: [/\bfs\b|readFile|writeFile/i, /\bpath\b|__dirname/i, /process\.env|process\.\w+/i, /OS module/i, /cluster|worker/i],
  },
];

export const SKILL_CONCEPT_SYLLABUS: Record<string, SkillConceptDef[]> = {
  javascript: JAVASCRIPT,
  typescript: TYPESCRIPT,
  sql: SQL,
  "rest apis": REST_APIS,
  git: GIT,
  html: HTML,
  css: CSS,
  react: REACT,
  "node.js": NODE_JS,
};

/** Curated syllabus for a normalized skill key, or null when none exists. */
export function syllabusFor(namedSkill: string): SkillConceptDef[] | null {
  const key = normKey(String(namedSkill || ""));
  if (!key) return null;
  const list = SKILL_CONCEPT_SYLLABUS[key];
  return Array.isArray(list) ? list : null;
}

/** Canonical concept labels of a skill's curated syllabus. */
export function syllabusConceptNamesFor(namedSkill: string): string[] | null {
  const list = syllabusFor(namedSkill);
  return list ? list.map((c) => c.concept) : null;
}

/** The classifier's contract: one canonical concept + how it was mapped. */
export interface ConceptClassification {
  concept: string;
  mapping: ConceptMapping;
}

const UNMAPPED_CONCEPT = "unmapped";

/**
 * Deterministically classify one question into its concept.
 *
 * `topic` is the persisted `skill_questions.topic` (may be null). Text search
 * runs over the question stem and every option, because questions often name
 * their concept only inside an option or a code snippet.
 */
export function classifyConcept(
  skillName: string,
  topic: string | null | undefined,
  questionText: string,
  optionTexts: string[] = [],
): ConceptClassification {
  const skill = String(skillName || "").trim();
  const skillKey = normKey(skill);
  const haystack = [String(questionText || ""), ...optionTexts.map(String)].join(" ");

  const topicValue = typeof topic === "string" ? topic.trim() : "";
  const topicKey = topicValue ? normKey(topicValue) : "";

  // 1. A persisted subtopic that is genuinely narrower than the skill.
  if (topicKey && topicKey !== skillKey) {
    return { concept: topicValue, mapping: "topic" };
  }

  // 2. Repair via the curated syllabus.
  const syllabus = syllabusFor(skill);
  if (syllabus) {
    for (const def of syllabus) {
      if (def.patterns.some((p) => p.test(haystack))) {
        return { concept: def.concept, mapping: "taxonomy" };
      }
    }
  }

  // 3. Canonical skill-level bucket - the row's own topic, never arbitrary.
  if (topicValue || skill) {
    return { concept: topicValue || skill, mapping: "skill" };
  }

  // 4. No mapping at all → flagged for review, never reassigned.
  return { concept: UNMAPPED_CONCEPT, mapping: "unmapped" };
}

export const UNMAPPED_CONCEPT_LABEL = UNMAPPED_CONCEPT;
