import "server-only";
import { generateJson } from "./puter";
import { getEffectivePrompt } from "@/lib/ai-prompts";

export interface GrammarErrorDetail {
  original: string;
  category: string;
  explanation: string;
  correction: string;
  naturalAlternative?: string;
}

export interface GrammarAnalysisResult {
  originalText: string;
  correctedText: string;
  errors: GrammarErrorDetail[];
  improvedVersion: string;
  communicationSuggestions: string[];
  confidence: number;
  aiGenerated: boolean;
}

const COMMON_PATTERNS: Array<{
  test: RegExp;
  category: string;
  fix: (match: RegExpMatchArray, text: string) => { problematic: string; correction: string; explanation: string };
}> = [
  {
    test: /\b(am|is|are)\s+working\s+here\s+since\b/i,
    category: "tense_and_preposition",
    fix: () => ({
      problematic: "am working here since",
      correction: "have been working here for",
      explanation: 'Use the present perfect continuous ("have been working") with "for" when expressing an ongoing duration from the past into the present.',
    }),
  },
  {
    test: /\bsince\s+(\d+|two|three|four|five|six|seven|eight|nine|ten)\s+(years?|months?|weeks?|days?)\b/i,
    category: "preposition",
    fix: (m) => ({
      problematic: m[0],
      correction: m[0].replace(/^since/i, "for"),
      explanation: 'Use "for" with a duration of time (e.g., "for two years"), and "since" only with a specific starting point in time (e.g., "since 2022").',
    }),
  },
  {
    test: /\bdidn['\u2019]?t\s+(\w+ed|went|came|saw|did|had|took|got|made|said|knew|thought|felt|left|kept|brought|bought|taught|caught|chose|drove|ate|drank|wrote|spoke|broke|forgot|gave|met)\b/i,
    category: "verb_form",
    fix: (m) => {
      const irregulars: Record<string, string> = {
        went: "go", came: "come", saw: "see", did: "do", had: "have", took: "take",
        got: "get", made: "make", said: "say", knew: "know", thought: "think",
        felt: "feel", left: "leave", kept: "keep", brought: "bring", bought: "buy",
        taught: "teach", caught: "catch", chose: "choose", drove: "drive", ate: "eat",
        drank: "drink", wrote: "write", spoke: "speak", broke: "break", forgot: "forget",
        gave: "give", met: "meet",
      };
      const verb = m[1].toLowerCase();
      const base = irregulars[verb] || (verb.endsWith("ed") ? verb.slice(0, -2) : verb);
      return {
        problematic: m[0],
        correction: `didn't ${base}`,
        explanation: 'After the auxiliary "didn\'t", always use the base form of the verb.',
      };
    },
  },
  {
    test: /\bmore\s+better\b/i,
    category: "comparative_form",
    fix: () => ({
      problematic: "more better",
      correction: "better",
      explanation: '"Better" is already the comparative form of "good"; adding "more" creates an unnecessary double comparative.',
    }),
  },
  {
    test: /\b(he|she|it)\s+don['\u2019]?t\b/i,
    category: "subject_verb_agreement",
    fix: (m) => ({
      problematic: m[0],
      correction: `${m[1]} doesn't`,
      explanation: 'Third-person singular subjects (he, she, it) take "doesn\'t", not "don\'t".',
    }),
  },
  {
    test: /\bthere\s+is\s+(\d+|many|several|multiple|[a-z]+s)\b/i,
    category: "subject_verb_agreement",
    fix: (m) => ({
      problematic: `there is ${m[1]}`,
      correction: `there are ${m[1]}`,
      explanation: 'Use "there are" when followed by plural nouns or quantities.',
    }),
  },
  {
    test: /\b(informations|advices|furnitures|equipments|knowledges|researches)\b/i,
    category: "uncountable_noun",
    fix: (m) => {
      const map: Record<string, string> = {
        informations: "information",
        advices: "advice",
        furnitures: "furniture",
        equipments: "equipment",
        knowledges: "knowledge",
        researches: "research",
      };
      const singular = map[m[1].toLowerCase()] || m[1];
      return {
        problematic: m[1],
        correction: singular,
        explanation: `"${singular}" is an uncountable noun in standard English and does not take a plural -s ending.`,
      };
    },
  },
  {
    test: /\b(yesterday|last\s+(?:week|month|year|night|monday|tuesday|wednesday|thursday|friday|saturday|sunday))\s+([a-zA-Z\s,]*?)\b(go|meet|see|buy|take|make|eat|write|come|give|tell)\b/i,
    category: "tense",
    fix: (m) => {
      const verb = m[3].toLowerCase();
      const pastForms: Record<string, string> = {
        go: "went", meet: "met", see: "saw", buy: "bought", take: "took",
        make: "made", eat: "ate", write: "wrote", come: "came", give: "gave", tell: "told",
      };
      const past = pastForms[verb] || verb;
      return {
        problematic: m[3],
        correction: past,
        explanation: `Use the simple past tense ("${past}") for completed events specified by "${m[1]}".`,
      };
    },
  },
  {
    test: /\bto\s+office\b/i,
    category: "article",
    fix: () => ({
      problematic: "to office",
      correction: "to the office",
      explanation: '"to office" is more naturally and correctly expressed as "to the office" in this context.',
    }),
  },
  {
    test: /\bdiscuss\s+about\b/i,
    category: "preposition",
    fix: () => ({
      problematic: "discuss about",
      correction: "discuss",
      explanation: '"Discuss" means "to talk about"; adding "about" creates an unnecessary redundancy.',
    }),
  },
  {
    test: /\bmarried\s+with\b/i,
    category: "preposition",
    fix: () => ({
      problematic: "married with",
      correction: "married to",
      explanation: 'Use the preposition "to" with "married" (e.g., "married to").',
    }),
  },
  {
    test: /\blisten\s+music\b/i,
    category: "preposition",
    fix: () => ({
      problematic: "listen music",
      correction: "listen to music",
      explanation: 'The verb "listen" requires the preposition "to" before an object ("listen to music").',
    }),
  },
  {
    test: /\bcan\s+able\s+to\b/i,
    category: "verb_form",
    fix: () => ({
      problematic: "can able to",
      correction: "can",
      explanation: '"Can" and "able to" express the same ability; use either "can" or "am able to", not both.',
    }),
  },
  {
    test: /\bone\s+of\s+my\s+friend\b/i,
    category: "singular_plural",
    fix: () => ({
      problematic: "one of my friend",
      correction: "one of my friends",
      explanation: 'Use plural nouns following "one of my" ("one of my friends").',
    }),
  },
  {
    test: /\bI\s+am\s+agree\b/i,
    category: "verb_form",
    fix: () => ({
      problematic: "I am agree",
      correction: "I agree",
      explanation: '"Agree" is already an active verb; say "I agree" rather than "I am agree".',
    }),
  },
  {
    test: /\blook\s+forward\s+to\s+meet\b/i,
    category: "verb_form",
    fix: () => ({
      problematic: "look forward to meet",
      correction: "look forward to meeting",
      explanation: 'The phrase "look forward to" is followed by a gerund ("meeting", not "meet").',
    }),
  },
  {
    test: /\b(he|she|it)\s+(meet|go|come|give|take|make|say|get|eat|drink|write|speak|discuss|work|play|study)\b(?!\s+to\b)/i,
    category: "subject_verb_agreement",
    fix: (m) => {
      const p = m[1];
      const v = m[2].toLowerCase();
      const third: Record<string, string> = { go: "goes", have: "has", say: "says" };
      const form = third[v] || (/[sxz]$|ch$|sh$/i.test(v) ? `${v}es` : `${v}s`);
      return {
        problematic: m[0],
        correction: `${p} ${form}`,
        explanation: `Third-person singular subjects (${p}) take an -s verb ending ("${p} ${form}") in simple present tense.`,
      };
    },
  },
];

export function heuristicAnalyzeSentence(text: string): GrammarAnalysisResult {
  const clean = text.trim();
  if (!clean) {
    return {
      originalText: "",
      correctedText: "",
      errors: [],
      improvedVersion: "",
      communicationSuggestions: [],
      confidence: 1.0,
      aiGenerated: false,
    };
  }

  const errors: GrammarErrorDetail[] = [];
  let corrected = clean;

  for (const pattern of COMMON_PATTERNS) {
    const match = clean.match(pattern.test);
    if (match) {
      const detail = pattern.fix(match, clean);
      errors.push({
        original: detail.problematic,
        category: pattern.category,
        explanation: detail.explanation,
        correction: detail.correction,
        naturalAlternative: detail.correction,
      });
      corrected = corrected.replace(detail.problematic, detail.correction);
    }
  }

  // Capitalize first letter and ensure ending punctuation
  if (corrected.length > 0) {
    corrected = corrected.charAt(0).toUpperCase() + corrected.slice(1);
    if (!/[.!?]$/.test(corrected)) corrected += ".";
  }

  const suggestions: string[] = [];
  if (errors.length === 0) {
    suggestions.push("Grammar is sound and natural.");
  } else {
    suggestions.push("Review the highlighted grammar patterns to enhance professional clarity.");
  }

  return {
    originalText: clean,
    correctedText: corrected,
    errors,
    improvedVersion: corrected,
    communicationSuggestions: suggestions,
    confidence: errors.length > 0 ? 0.92 : 0.98,
    aiGenerated: false,
  };
}

export async function analyzeGrammar(
  text: string,
  _context?: { scenarioTitle?: string; situation?: string; role?: string },
): Promise<GrammarAnalysisResult> {
  const clean = String(text || "").trim();
  if (!clean) return heuristicAnalyzeSentence("");

  const prompt = await getEffectivePrompt("VOICE_GRAMMAR_ANALYSIS", { text: clean });

  try {
    const parsed = await generateJson<{
      originalText?: unknown;
      correctedText?: unknown;
      errors?: unknown;
      improvedVersion?: unknown;
      communicationSuggestions?: unknown;
      confidence?: unknown;
    }>([{ text: prompt }]);

    if (parsed && typeof parsed === "object") {
        const rawErrors = Array.isArray(parsed.errors) ? parsed.errors : [];
        const errors: GrammarErrorDetail[] = rawErrors
          .filter((e): e is Record<string, unknown> => e && typeof e === "object")
          .map((e) => ({
            original: String(e.original || "").slice(0, 200),
            category: String(e.category || "grammar").slice(0, 60),
            explanation: String(e.explanation || "").slice(0, 400),
            correction: String(e.correction || "").slice(0, 200),
            naturalAlternative: typeof e.naturalAlternative === "string" ? e.naturalAlternative.slice(0, 200) : undefined,
          }))
          .filter((e) => Boolean(e.original && e.correction));

        const correctedText = typeof parsed.correctedText === "string" && parsed.correctedText.trim()
          ? parsed.correctedText.trim()
          : clean;

        const improvedVersion = typeof parsed.improvedVersion === "string" && parsed.improvedVersion.trim()
          ? parsed.improvedVersion.trim()
          : correctedText;

        const communicationSuggestions = Array.isArray(parsed.communicationSuggestions)
          ? parsed.communicationSuggestions.map(String).filter(Boolean).slice(0, 4)
          : [];

        const confidence = typeof parsed.confidence === "number" ? parsed.confidence : 0.95;

        // Variance guard: ensure high-confidence grammar errors are never missed
        const heur = heuristicAnalyzeSentence(clean);
        const aiErrors = new Set(errors.map((e) => e.original.toLowerCase()));
        for (const h of heur.errors) {
          if (!aiErrors.has(h.original.toLowerCase())) {
            errors.push(h);
          }
        }

        return {
          originalText: clean,
          correctedText,
          errors,
          improvedVersion,
          communicationSuggestions,
          confidence,
          aiGenerated: true,
        };
      }
  } catch {
    // Graceful fallback to heuristic analysis
  }

  return heuristicAnalyzeSentence(clean);
}
