// server/voice/grammar-engine.mjs
// Local, lightweight live-grammar engine. Pure deterministic JavaScript —
// no LLM, no network, runs in well under 1 ms for typical utterances.
//
// checkText(text, { provisional }) ->
//   { provisional, corrections: [{ start, end, original, replacement,
//                                  rule, explanation, confidence }] }
//
// Design constraints (per spec):
//   - only high-confidence mechanical rules; low confidence = no correction
//   - provisional (partial-transcript) mode only applies "stable" rules whose
//     match is not at the very end of the text (the word may still be growing)
//   - every correction carries a short, human-readable explanation

/**
 * @typedef {Object} Correction
 * @property {number} start        character offset in the input text
 * @property {number} end          end offset (exclusive)
 * @property {string} original
 * @property {string} replacement
 * @property {string} rule
 * @property {string} explanation
 * @property {number} confidence   0..1 (>= 0.6 required to be reported)
 */

const VOWEL_SOUNDS = /^[aeiou]/i;
const AN_EXCEPTIONS = /^(hour|honest|honor|hono[u]?rable|heir)$/i; // silent h
const A_EXCEPTIONS = /^(one|once|uni(?:on|form|verse|corn|cycle|code|fy)|universit(?:y|ies)|use(?:r|d|ful|less)?|euro(?:pean)?|usual)$/i;

const IRREGULAR_PAST = new Map([
  ["went", "go"], ["came", "come"], ["got", "get"], ["made", "make"], ["took", "take"],
  ["saw", "see"], ["said", "say"], ["knew", "know"], ["found", "find"], ["gave", "give"],
  ["told", "tell"], ["felt", "feel"], ["brought", "bring"], ["thought", "think"],
  ["began", "begin"], ["became", "become"], ["left", "leave"], ["met", "meet"],
  ["ran", "run"], ["spoke", "speak"], ["wrote", "write"], ["grew", "grow"], ["did", "do"],
  ["had", "have"], ["was", "is"], ["were", "are"], ["ate", "eat"], ["drank", "drink"],
  ["slept", "sleep"], ["read", "read"], ["heard", "hear"], ["kept", "keep"], ["sent", "send"],
  ["spent", "spend"], ["built", "build"], ["sold", "sell"], ["bought", "buy"],
  ["caught", "catch"], ["taught", "teach"], ["won", "win"], ["sat", "sit"], ["stood", "stand"],
  ["lost", "lose"], ["paid", "pay"], ["put", "put"], ["cut", "cut"], ["set", "set"],
]);

/** Present -> past forms for the tense-past-marker rule ("yesterday, I go..."). */
const PRESENT_TO_PAST = new Map([
  ["go", "went"], ["goes", "went"], ["come", "came"], ["comes", "came"],
  ["see", "saw"], ["sees", "saw"], ["work", "worked"], ["works", "worked"],
  ["talk", "talked"], ["talks", "talked"], ["finish", "finished"], ["finishes", "finished"],
  ["start", "started"], ["starts", "started"],
]);

/** Uncountable nouns that must not take a plural -s (common ESL mistakes). */
const UNCOUNTABLES = new Set([
  "informations", "advices", "furnitures", "equipments", "softwares", "hardwares",
  "knowledges", "researches", "feedbacks", "trainings", "homeworks", "luggages",
  "baggage", "musics", "progresses", "evidences", "feedback", "staffs",
]);

const FILLER_CORRECTIONS = [
  { re: /\b(goed|runned|eated|knowed|taked|maked|bringed|thinked|teached|buyed|catched|winned|builded|falled|feeled|finded|gived|heared|leaved|breaked|sended|spended|telled|speaked|wroted|tooked)\b/gi,
    rule: "irregular-past", confidence: 0.9, partialSafe: true,
    replaceFn: (m) => {
      const map = { goed: "went", runned: "ran", eated: "ate", knowed: "knew", taked: "took",
        maked: "made", bringed: "brought", thinked: "thought", teached: "taught", buyed: "bought",
        catched: "caught", winned: "won", builded: "built", falled: "fell", feeled: "felt",
        finded: "found", gived: "gave", heared: "heard", leaved: "left", breaked: "broke",
        sended: "sent", spended: "spent", telled: "told", speaked: "spoke", wroted: "wrote", tooked: "took" };
      return map[m[0].toLowerCase()] ?? m[0];
    },
    explain: "This verb has an irregular past form." },
  { re: /\bmore better\b/gi, replace: "better", rule: "double-comparative", confidence: 0.95,
    explain: 'Use "better" alone — "more" is not added to an -er comparative.' },
  { re: /\bmore worse\b/gi, replace: "worse", rule: "double-comparative", confidence: 0.95,
    explain: 'Use "worse" alone — "more" is not added to an -er comparative.' },
  { re: /\bmost best\b/gi, replace: "best", rule: "double-superlative", confidence: 0.95,
    explain: '"Best" is already the superlative of "good".' },
  { re: /\bvery unique\b/gi, replace: "unique", rule: "absolute-adjective", confidence: 0.8,
    explain: '"Unique" means one of a kind; it cannot be graded with "very".' },
  { re: /\bdidn'?t (never|nothing|nobody|no one|nowhere)\b/gi, rule: "double-negative", confidence: 0.9,
    replaceFn: (m, p1) => (p1.toLowerCase() === "never" ? "ever" : "anything"),
    explain: "Avoid double negatives: use the positive form after \"didn't\"." },
  { re: /\bdon'?t (never|nothing|nobody|no one|nowhere)\b/gi, rule: "double-negative", confidence: 0.9,
    replaceFn: (m, p1) => (p1.toLowerCase() === "never" ? "ever" : "anything"),
    explain: "Avoid double negatives: use the positive form after \"don't\"." },
];

const PREPOSITION_RULES = [
  { re: /\b(discussed?|discussing) about\b/gi, replaceFn: (m, v) => v.toLowerCase(), rule: "preposition-discuss", confidence: 0.9,
    explain: '"Discuss" does not take "about" — discuss the topic.' },
  { re: /\b(return|revert|reply) back\b/gi, replaceFn: (m, w) => w.toLowerCase(), rule: "preposition-back", confidence: 0.9,
    explain: '"Back" is redundant with return/revert/reply.' },
  { re: /\bmarried with\b/gi, replace: "married to", rule: "preposition-married", confidence: 0.85,
    explain: 'The idiom is "married to somebody".' },
  { re: /\bdepend of\b/gi, replace: "depend on", rule: "preposition-depend", confidence: 0.9,
    explain: '"Depend" takes "on".' },
  { re: /\bgood in (doing|speaking|writing|english|math|maths|programming|coding)\b/gi, replaceFn: (m) => m.replace(/\bgood in\b/i, "good at"), rule: "preposition-good-at", confidence: 0.8,
    explain: 'Skills use "good at".' },
  { re: /\b(at|in) (monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/gi,
    replaceFn: (m, p, day) => `on ${day.toLowerCase()}`, rule: "preposition-days", confidence: 0.9,
    explain: 'Days take "on" (on Monday).' },
  { re: /\bin (last|next) (year|month|week)\b/gi, replaceFn: (m, p, w) => `${p.toLowerCase()} ${w.toLowerCase()}`, rule: "preposition-time", confidence: 0.9,
    explain: 'Do not use "in" with last/next + time word.' },
  { re: /\benter (in|into) (to )?/gi, replace: "enter ", rule: "preposition-enter", confidence: 0.8,
    explain: '"Enter" takes no preposition.' },
  { re: /\bconsist (in|of about)\b/gi, replace: "consist of", rule: "preposition-consist", confidence: 0.85,
    explain: 'The idiom is "consist of".' },
  { re: /\banswer (for|to) (the|this|that) question\b/gi, replaceFn: (m) => m.replace(/\banswer (for|to)\b/i, "answer"), rule: "preposition-answer", confidence: 0.7,
    explain: '"Answer" takes a direct object.' },
  { re: /\bsince (two|three|four|five|six|ten|several|many|\d+) (years|months|weeks|days|hours)\b/gi, replaceFn: (m, q, unit) => `for ${q.toLowerCase()} ${unit.toLowerCase()}`, rule: "preposition-since-duration", confidence: 0.9,
    explain: 'Durations take "for"; "since" needs a specific point in time.' },
];

const PAST_MARKERS = /\b(yesterday|last (?:night|week|month|year|monday|tuesday|wednesday|thursday|friday|saturday|sunday)|ago|in \d{4}|when i was)\b/i;

function thirdPerson(verb) {
  if (/(s|sh|ch|x|z|o)$/.test(verb)) return verb + "es";
  if (/[^aeiou]y$/.test(verb)) return verb.slice(0, -1) + "ies";
  return verb + "s";
}

function baseForm(verb) {
  if (verb.endsWith("ies") && verb.length > 4) return verb.slice(0, -3) + "y";
  if (verb.endsWith("es") && /(s|sh|ch|x|z)es$/.test(verb)) return verb.slice(0, -2);
  if (verb.endsWith("es") && /oes$/.test(verb)) return verb.slice(0, -2);
  if (verb.endsWith("s") && !verb.endsWith("ss")) return verb.slice(0, -1);
  return verb;
}

function ingForm(verb) {
  if (verb.endsWith("e") && !/ee$/.test(verb) && !/ye$/.test(verb)) return verb.slice(0, -1) + "ing";
  return verb + "ing";
}

function isVowelSound(word) {
  const w = word.toLowerCase();
  if (AN_EXCEPTIONS.test(w)) return true;
  if (A_EXCEPTIONS.test(w)) return false;
  return VOWEL_SOUNDS.test(w);
}

/** Drop a correction whose match touches the trailing incomplete word. */
function touchesTrailingIncompleteWord(text, end, provisional) {
  if (!provisional) return false;
  const tail = text.slice(end);
  if (tail.trim().length === 0 && !/\s$/.test(text.slice(0, end))) return true; // match runs to end without trailing space
  return false;
}

function pushCorrection(list, text, match, value, rule, explanation, confidence, provisional, partialSafe) {
  if (confidence < 0.6) return;
  if (provisional && !partialSafe) return;
  const start = match.index;
  const end = start + match[0].length;
  const replacement = typeof value === "string" ? value : value(match);
  if (replacement.toLowerCase() === match[0].toLowerCase()) return;
  if (touchesTrailingIncompleteWord(text, end, provisional)) return;
  list.push({ start, end, original: match[0], replacement, rule, explanation, confidence });
}

/**
 * Analyze a transcript span.
 * @param {string} text
 * @param {{ provisional?: boolean }} [opts]
 * @returns {{ provisional: boolean, corrections: Correction[] }}
 */
export function checkText(text, { provisional = false } = {}) {
  const corrections = [];
  const source = String(text ?? "");
  if (source.trim().length < 2) return { provisional, corrections };

  // 1. repeated word: "the the", "I I" (word + same word)
  {
    const re = /\b([A-Za-z']+)(\s+)\1\b/gi;
    let m;
    while ((m = re.exec(source)) !== null) {
      pushCorrection(corrections, source, m, m[1], "repeated-word",
        `"${m[1]}" is repeated.`, 0.95, provisional, true);
    }
  }

  // 2. articles a/an
  {
    const re = /\b(a|an)\s+([a-zA-Z]+)/g;
    let m;
    while ((m = re.exec(source)) !== null) {
      const art = m[1].toLowerCase();
      const word = m[2];
      const wantAn = isVowelSound(word);
      if ((art === "a" && wantAn) || (art === "an" && !wantAn)) {
        pushCorrection(corrections, source, m, `${wantAn ? "an" : "a"} ${word}`, "article-a-an",
          `Use "${wantAn ? "an" : "a"}" before "${word}" (sound, not spelling).`, 0.9, provisional, true);
      }
    }
  }
  // 3. article before plural: "a cars"
  {
    const re = /\ba\s+(?:an\s+)?([a-z]+s)\b/gi;
    let m;
    while ((m = re.exec(source)) !== null) {
      if (UNCOUNTABLES.has(m[1].toLowerCase())) continue;
      // very conservative: only flag obvious plurals ending in -s after "a"
      if (/[^s]s$/i.test(m[1]) && !/(is|as|us|ss)$/.test(m[1].toLowerCase())) {
        pushCorrection(corrections, source, m, m[1], "article-plural",
          'Use "a" with a singular noun.', 0.7, provisional, true);
      }
    }
  }

  // 4. did + past form (tense)
  {
    const re = /\bdid(n'?t)?\s+([a-z]+)\b/gi;
    let m;
    while ((m = re.exec(source)) !== null) {
      if (IRREGULAR_PAST.has(m[2].toLowerCase()) || /[a-z]ed\b/i.test(m[2])) {
        const base = IRREGULAR_PAST.get(m[2].toLowerCase());
        const fixed = (m[1] ? `did${m[1]} ` : "did ") + (base ?? m[2].replace(/ed\b/i, ""));
        pushCorrection(corrections, source, m, fixed.trim(), "did-base-form",
          'After "did" use the base form of the verb.', 0.85, provisional, false);
      }
    }
  }

  // 5. was/were + base verb for common verbs (continuous)
  {
    const re = /\b(was|were)\s+(go|come|make|take|see|say|know|find|give|tell|feel|think|bring|begin|leave|meet|run|speak|write|grow|eat|sleep|hear|keep|send|spend|build|sell|buy|catch|teach|win|sit|stand|lose|pay|work|talk|look|play|study|learn|wait|watch|listen|start|help|ask|answer)\b/gi;
    let m;
    while ((m = re.exec(source)) !== null) {
      // skip when preceded by "to" ("was to go")
      const before = source.slice(Math.max(0, m.index - 3), m.index);
      if (/\bto\s+$/i.test(before)) continue;
      pushCorrection(corrections, source, m, `${m[1]} ${ingForm(m[2])}`, "was-continuous",
        'An action in progress in the past uses "was/were" + verb-ing.', 0.65, provisional, false);
    }
  }

  // 6. past-time marker + clearly present-tense verb (medium confidence)
  {
    const re = /([A-Za-z]+)\s+(went|came|got|made|took|saw|said|knew|found|gave|told|felt|brought|began|left|met|ran|spoke|wrote|grew|ate|drank|slept|heard|kept|sent|spent|built|sold|bought|caught|taught|won|sat|stood|lost|paid)\b/gi;
    let m;
    while ((m = re.exec(source)) !== null) {
      const after = source.slice(m.index + m[0].length, m.index + m[0].length + 40);
      if (PAST_MARKERS.test(after) || PAST_MARKERS.test(m[0])) {
        // sentence already past — fine; instead detect PRESENT verb + past marker
      }
    }
    const present = /\b(yesterday|last (?:week|month|year|night)|ago)\b[, ]+\s*(?:i|we|they|he|she)\s+(go|went|goes|come|comes|came|see|sees|saw|work|works|talk|talks|finish|finishes|start|starts)\b/gi;
    while ((m = present.exec(source)) !== null) {
      const v = String(m[2] ?? "").toLowerCase();
      if (!v) continue;
      const past = PRESENT_TO_PAST.get(v);
      if (!past) continue; // already past tense — nothing to fix
      pushCorrection(corrections, source, m, m[0].replace(new RegExp(`\\b${m[2]}\\b`, "i"), past), "tense-past-marker",
        `Use past tense with "${m[1]}".`, 0.7, provisional, false);
    }
  }

  // 7. subject-verb agreement rules
  {
    let m;
    const sva1 = /\b(they|we|these|those|both|you|people)\s+was\b/gi;
    while ((m = sva1.exec(source)) !== null) {
      pushCorrection(corrections, source, m, `${m[1]} were`, "subject-verb-was",
        'Plural subjects take "were".', 0.95, provisional, true);
    }
    const sva2 = /\bI\s+were\b/g;
    while ((m = sva2.exec(source)) !== null) {
      pushCorrection(corrections, source, m, "I was", "subject-verb-i-was",
        '"I" takes "was".', 0.8, provisional, true);
    }
    const sva3 = /\b(he|she|it|this|that|everyone|everybody|nobody|someone|somebody|anyone|anybody)\s+don'?t\b/gi;
    while ((m = sva3.exec(source)) !== null) {
      pushCorrection(corrections, source, m, `${m[1]} doesn't`, "subject-verb-doesnt",
        'Singular subjects take "doesn\'t".', 0.95, provisional, true);
    }
    const sva4 = /\b(they|we|these|those|both|you|people)\s+doesn'?t\b/gi;
    while ((m = sva4.exec(source)) !== null) {
      pushCorrection(corrections, source, m, `${m[1]} don't`, "subject-verb-dont",
        'Plural subjects take "don\'t".', 0.95, provisional, true);
    }
    const sva5 = /\bI\s+doesn'?t\b/g;
    while ((m = sva5.exec(source)) !== null) {
      pushCorrection(corrections, source, m, "I don't", "subject-verb-i-dont",
        '"I" takes "don\'t".', 0.95, provisional, true);
    }
    const sva6 = /\b(he|she|it|this|that)\s+(don't|go|come|make|take|see|say|know|find|give|tell|feel|think|bring|begin|leave|meet|run|speak|write|grow|eat|sleep|hear|keep|send|spend|build|sell|buy|catch|teach|win|sit|stand|lose|pay|work|talk|look|play|study|learn|wait|watch|listen|start|help|ask|answer|want|need|like|live|use|read|walk)\b/gi;
    while ((m = sva6.exec(source)) !== null) {
      const v = m[2].toLowerCase();
      const fixed = v === "don't" ? `${m[1]} doesn't` : `${m[1]} ${thirdPerson(v)}`;
      pushCorrection(corrections, source, m, fixed, "subject-verb-third-singular",
        "He/she/it takes the -s form of the verb in the present tense.", 0.9, provisional, true);
    }
    const sva7 = /\b(they|we|these|those|both)\s+(goes|comes|makes|takes|sees|says|knows|finds|gives|tells|feels|thinks|brings|begins|leaves|meets|runs|speaks|writes|grows|eats|sleeps|hears|keeps|sends|spends|builds|sells|buys|catches|teaches|wins|sits|stands|loses|pays|works|talks|looks|plays|studies|learns|waits|watches|listens|starts|helps|asks|answers|wants|needs|likes|lives|uses|reads|walks)\b/gi;
    while ((m = sva7.exec(source)) !== null) {
      pushCorrection(corrections, source, m, `${m[1]} ${baseForm(m[2].toLowerCase())}`, "subject-verb-plural-base",
        "Plural subjects take the base form of the verb.", 0.9, provisional, true);
    }
    const sva8 = /\b(he|she|it|this|that)\s+(is|are)\s+(a|an)\b/gi; // "he are a" style
    while ((m = sva8.exec(source)) !== null) {
      if (m[2].toLowerCase() === "are") {
        pushCorrection(corrections, source, m, `${m[1]} is ${m[3]}`, "subject-verb-be",
          'Singular subjects take "is".', 0.95, provisional, true);
      }
    }
    const sva9 = /\b(they|we|these|those|both|you)\s+is\b/gi;
    while ((m = sva9.exec(source)) !== null) {
      pushCorrection(corrections, source, m, `${m[1]} are`, "subject-verb-be",
        'Plural subjects take "are".', 0.95, provisional, true);
    }
    const sva10 = /\bI\s+is\b/g;
    while ((m = sva10.exec(source)) !== null) {
      pushCorrection(corrections, source, m, "I am", "subject-verb-be",
        '"I" takes "am".', 0.95, provisional, true);
    }
    const sva11 = /\b(he|she|it|this|that)\s+are\b/gi;
    while ((m = sva11.exec(source)) !== null) {
      pushCorrection(corrections, source, m, `${m[1]} is`, "subject-verb-be",
        'Singular subjects take "is".', 0.95, provisional, true);
    }
    const sva12 = /\b(they|we|these|those)\s+am\b/gi;
    while ((m = sva12.exec(source)) !== null) {
      pushCorrection(corrections, source, m, `${m[1]} are`, "subject-verb-be",
        'Plural subjects take "are".', 0.95, provisional, true);
    }
  }

  // 8. uncountable nouns with plural -s
  {
    const re = new RegExp(`\\b(${[...UNCOUNTABLES].join("|")})\\b`, "gi");
    let m;
    while ((m = re.exec(source)) !== null) {
      const singular = m[1].toLowerCase().replace(/s$/, "");
      pushCorrection(corrections, source, m, singular, "uncountable-noun",
        `"${singular}" is uncountable — no plural -s.`, 0.85, provisional, true);
    }
  }

  // 9. filler/fixed idioms
  for (const rule of FILLER_CORRECTIONS) {
    const re = new RegExp(rule.re.source, "gi");
    let m;
    while ((m = re.exec(source)) !== null) {
      const value = rule.replaceFn ? rule.replaceFn(m, m[1]) : rule.replace;
      pushCorrection(corrections, source, m, value, rule.rule, rule.explain, rule.confidence, provisional, true);
    }
  }

  // 10. preposition idioms (final only — context-sensitive)
  if (!provisional) {
    for (const rule of PREPOSITION_RULES) {
      const re = new RegExp(rule.re.source, "gi");
      let m;
      while ((m = re.exec(source)) !== null) {
        const value = rule.replaceFn ? rule.replaceFn(...m) : rule.replace;
        pushCorrection(corrections, source, m, value, rule.rule, rule.explain, rule.confidence, provisional, false);
      }
    }
  }

  // Dedupe overlapping corrections (keep the higher confidence one).
  corrections.sort((a, b) => a.start - b.start || b.confidence - a.confidence);
  const kept = [];
  for (const c of corrections) {
    const conflict = kept.find((k) => c.start < k.end && k.start < c.end);
    if (!conflict) kept.push(c);
  }
  return { provisional, corrections: kept };
}

/**
 * Split a transcript into sentences (used by final deep checks and reports).
 * @param {string} text
 * @returns {string[]}
 */
export function splitSentences(text) {
  return String(text ?? "")
    .replace(/\s+/g, " ")
    .split(/(?<=[.!?])\s+(?=[A-Z"'])/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/** Apply corrections to produce the corrected text (used by reports). */
export function applyCorrections(text, corrections) {
  let out = String(text ?? "");
  // apply from the end so offsets stay valid
  for (const c of [...corrections].sort((a, b) => b.start - a.start)) {
    out = out.slice(0, c.start) + c.replacement + out.slice(c.end);
  }
  return out;
}
