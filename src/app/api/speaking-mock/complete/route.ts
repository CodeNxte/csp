import { prisma } from "@/server/db";
import { awardXpForCompletedActivity } from "@/lib/awards";
import { getSessionUser } from "@/server/auth/auth";
import { created, fail, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { generateJson } from "@/lib/ai";
import { getEffectivePrompt } from "@/lib/ai-prompts";
import { overallOf, unifyAnalysis } from "@/lib/voice-analysis";
import { heuristicAnalyzeSentence } from "@/lib/ai/grammar-analysis";
import { recalculateAndPersistCareerScore } from "@/lib/career-score";
import { sanitizePII } from "@/lib/privacySanitizer";
import { sanitizeEnglishText } from "@/lib/english-only";

/**
 * POST /api/speaking-mock/complete - analyze transcript + save unified voice session.
 * Port of voice/routes.mock.js + services/speakingMock.service.js + services/voiceSession.service.js.
 * AI outage never fails the request: heuristic analysis always fills the gap.
 */

const MIN_WORDS = 8;
/** 2-minute (120 s) minimum speaking-time contract, minus a grace window that
 * absorbs client timer drift (background-tab setInterval throttling, pause
 * toggling). Mirrors SPEAKING_MIN_TIME = 120 on the client, which unlocks
 * Stop & Submit at 120 s - the frontend can never send below 120 s, so a
 * stricter gate here would only hard-reject valid submissions with a 400. */
const MIN_SECONDS = 110;

export interface Scenario {
  id?: string;
  title?: string;
  category?: string;
  difficulty?: string;
  estimatedDuration?: number;
  situation?: string;
  objective?: string;
  instructions?: string[];
  conversationGoal?: string;
}

export interface SpeakingAnalysis {
  scenarioId: string;
  durationSeconds: number;
  summary: string;
  scores: { grammar: number; fluency: number; vocabulary: number; clarity: number; relevance: number };
  /** Words-per-minute pacing across the full session (fluency & pacing stat). */
  wpm?: number;
  overall: number;
  strengths: string[];
  improvements: string[];
  betterVersion: string;
  grammarCorrections: { original: string; incorrectPhrase: string; errorCategory: string; explanation: string; correctedSentence: string; naturalAlternative: string; deterministic?: boolean }[];
  vocabularySuggestions: { used: string; suggestion: string; reason: string }[];
  wordsToPractice: string[];
  transcript: string;
  aiGenerated?: boolean;
  varianceGuardApplied?: boolean;
  /** Sentence-level construction notes (incomplete, confusing, repetitive, unnatural). */
  sentenceConstruction?: { type: string; sentence: string; issue: string; suggestion: string }[];
  /** Coherence and logical flow assessment. */
  clarityCoherence?: { understandable: boolean; logicallyOrdered: boolean; wellConnected: boolean; explanation: string };
  /** Pronunciation findings - only populated when audio analysis supports it. */
  pronunciation?: { available: boolean; words: { word: string; targetPronunciation: string; explanation: string }[]; limitationNotice?: string };
  /** Personalized practice plan based on detected errors. */
  practicePlan?: { exercises: { title: string; description: string; targetError: string }[]; focusAreas: string[] };
}

const clamp = (v: unknown) => Math.max(0, Math.min(100, Math.round(Number(v) || 0)));

/** Words-per-minute over the measured session duration (guarding tiny durations). */
function computeWpm(transcript: string, durationSeconds: number): number {
  const words = String(transcript || "").trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(0.5, durationSeconds / 60);
  return Math.round(words / minutes);
}


const STOPWORDS = new Set(
  "a,an,the,and,or,but,if,then,else,for,with,about,into,through,during,before,after,above,below,to,from,up,down,in,out,on,off,over,under,again,further,once,here,there,when,where,why,how,all,any,both,each,few,more,most,other,some,such,no,nor,not,only,own,same,so,than,too,very,can,will,just,don,should,now,you,your,yours,yourself,they,them,their,what,which,who,whom,this,that,these,those,are,was,were,been,being,have,has,had,having,does,did,doing,would,could,ought,let,please,talk,speak,say,tell,asked,ask".split(","),
);

const FILLERS = ["um", "uh", "like", "you know", "actually", "basically", "well", "right", "so", "i mean", "sort of", "kind of"];

const SIMPLE_UPGRADES = [
  { used: "good", suggestion: "effective", reason: "More precise in a professional context." },
  { used: "very good", suggestion: "excellent", reason: "A single strong adjective sounds more confident than an intensifier." },
  { used: "a lot", suggestion: "a great deal / significantly", reason: '"A lot" is vague; quantify or use a stronger phrase.' },
  { used: "thing", suggestion: "a specific noun (project, task, feature)", reason: '"Thing" hides meaning - name the thing.' },
  { used: "things", suggestion: "specific nouns (projects, tasks, results)", reason: 'Plural "things" is vague; be concrete.' },
  { used: "nice", suggestion: "pleasant / impressive / well-designed", reason: '"Nice" is weak - pick the exact quality you mean.' },
  { used: "big", suggestion: "significant / substantial", reason: "Stronger adjectives carry more weight at work." },
  { used: "get", suggestion: "receive / obtain / achieve", reason: '"Get" is informal; use the precise verb.' },
  { used: "want", suggestion: "would like / aim to", reason: "Softer phrasing sounds more professional in requests." },
  { used: "happy", suggestion: "pleased / delighted / satisfied", reason: "Match the exact emotion or level of satisfaction." },
];

const GRAMMAR_PATTERNS: { test: RegExp; fix: (s: string) => string; explanation: string }[] = [
  {
    test: /\b(am|is|are)\b[^.?!]*\bsince\b/i,
    fix: (s) => {
      const sinceIdx = s.toLowerCase().lastIndexOf("since");
      const before = s.slice(0, sinceIdx);
      const verbs = [...before.matchAll(/\b(am|is|are)\b/gi)];
      if (!verbs.length) return s.replace(/\bsince\b/i, "for");
      const last = verbs[verbs.length - 1];
      const idx = last.index ?? 0;
      return `${before.slice(0, idx)}have been${before.slice(idx + last[0].length)}for${s.slice(sinceIdx + 5)}`;
    },
    explanation: 'Use present perfect continuous ("have been … for") for an action that started in the past and continues now; "since" needs a point in time, "for" needs a duration.',
  },
  {
    test: /\bsince\s+(two|three|four|five|\d+)\s+(years|months|weeks|days)/i,
    fix: (s) => s.replace(/\bsince\b/i, "for"),
    explanation: '"Since" is followed by a point in time (e.g. "since 2022"); durations ("two years") take "for".',
  },
  {
    test: /\bdidn['\u2019]?t\s+(\w+ed|went|came|saw|did|had|took|got|made|said|knew|thought|felt|left|kept|brought|bought|taught|caught|chose|drove|ate|drank|wrote|spoke|broke|forgot|gave|met)\b/i,
    fix: (s) =>
      s.replace(/\bdidn['\u2019]?t\s+(\w+)\b/i, (_, w: string) => {
        const bases: Record<string, string> = { went: "go", came: "come", saw: "see", did: "do", had: "have", took: "take", got: "get", made: "make", said: "say", knew: "know", thought: "think", felt: "feel", left: "leave" };
        const lower = String(w).toLowerCase();
        return `didn't ${bases[lower] || (/ed$/i.test(w) ? w.slice(0, -2) : w)}`;
      }),
    explanation: 'After "didn\'t", use the base form of the verb ("didn\'t go", not "didn\'t went").',
  },
  { test: /\bmore\s+better\b/i, fix: (s) => s.replace(/\bmore\s+better\b/i, "better"), explanation: '"Better" is already comparative - "more better" is a double comparative.' },
  {
    test: /\b(he|she|it)\s+don['\u2019]?t\b/i,
    fix: (s) => s.replace(/\b(he|she|it)\s+don['\u2019]?t\b/i, (_, p: string) => `${p} doesn't`),
    explanation: 'Third-person singular takes "doesn\'t" ("he doesn\'t", not "he don\'t").',
  },
  {
    test: /\bthere\s+is\s+\w+s\b/i,
    fix: (s) => s.replace(/\bthere\s+is\b/i, "there are"),
    explanation: 'Plural subjects take "there are" ("there are many options", not "there is many options").',
  },
  {
    test: /\b(informations|advices|furnitures|luggages|equipments|knowledges|researches)\b/i,
    fix: (s) =>
      s.replace(/\b(informations|advices|furnitures|luggages|equipments|knowledges|researches)\b/gi, (w: string) => {
        const map: Record<string, string> = { informations: "information", advices: "advice", furnitures: "furniture", luggages: "luggage", equipments: "equipment", knowledges: "knowledge", researches: "research" };
        const lower = w.toLowerCase();
        const fixed = map[lower] || lower;
        return w[0] === w[0].toUpperCase() ? fixed.charAt(0).toUpperCase() + fixed.slice(1) : fixed;
      }),
    explanation: 'This noun is uncountable in English - it has no plural form ("information", not "informations").',
  },
  {
    test: /\b(he|she|it)\s+(meet|go|come|give|take|make|have|do|say|get|eat|drink|write|speak|discuss|work|play|study)\b(?!\s+to\b)/i,
    fix: (s) =>
      s.replace(/\b(he|she|it)\s+(meet|go|come|give|take|make|have|do|say|get|eat|drink|write|speak|discuss|work|play|study)\b(?!\s+to\b)/gi, (_m: string, p: string, v: string) => {
        const lower = v.toLowerCase();
        const third: Record<string, string> = { go: "goes", do: "does", have: "has", say: "says" };
        const form = third[lower] || (/[sxz]$|ch$|sh$/i.test(v) ? `${v}es` : `${v}s`);
        return `${p} ${v[0] === v[0].toUpperCase() ? form.charAt(0).toUpperCase() + form.slice(1) : form}`;
      }),
    explanation: 'Third-person singular (he/she/it) takes an -s verb ending ("he meets", not "he meet").',
  },
  {
    test: /\b(we|they)\s+(meets|goes|comes|gives|takes|makes|has|does|says|gets|eats|drinks|writes|speaks|discusses|works|plays|studies)\b/i,
    fix: (s) =>
      s.replace(/\b(we|they)\s+(meets|goes|comes|gives|takes|makes|has|does|says|gets|eats|drinks|writes|speaks|discusses|works|plays|studies)\b/gi, (_m: string, p: string, v: string) => {
        const lower = v.toLowerCase();
        const base: Record<string, string> = { meets: "meet", goes: "go", comes: "come", gives: "give", takes: "take", makes: "make", has: "have", does: "do", says: "say", gets: "get", eats: "eat", drinks: "drink", writes: "write", speaks: "speak", discusses: "discuss", works: "work", plays: "play", studies: "study" };
        return `${p} ${base[lower] || v}`;
      }),
    explanation: 'Plural subjects (we/they) take the base verb form ("we discuss", not "we discusses").',
  },
];

function sentencesOf(text: string): string[] {
  return String(text || "")
    .split(/(?<=[.?!])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1);
}

function keywordsOf(...texts: (string | undefined)[]): string[] {
  const words = texts
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOPWORDS.has(w));
  return [...new Set(words)];
}

function fillerCount(lower: string): number {
  let n = 0;
  for (const f of FILLERS) {
    const re = new RegExp(`\\b${f.replace(/\s+/g, "\\s+")}\\b`, "g");
    n += (lower.match(re) || []).length;
  }
  return n;
}

export function heuristicAnalyze(scenario: Scenario, transcript: string, durationSeconds: number): SpeakingAnalysis {
  const text = String(transcript || "").trim();
  const lower = text.toLowerCase();
  const words = lower.split(/\s+/).filter(Boolean);
  const sentences = sentencesOf(text);
  let statSentences = sentences;
  if (sentences.length <= 1 && words.length > 25) {
    const pseudo = text
      .split(/\s*(?:[;,]|\b(?:and|but|so|because|since|as|while|when|actually|well|right)\b)\s*/i)
      .map((s) => s.trim())
      .filter((s) => s.split(/\s+/).length >= 3);
    if (pseudo.length > 1) statSentences = pseudo;
  }
  const fillers = fillerCount(lower);
  const fillerRate = words.length ? (fillers / words.length) * 100 : 0;
  const avgLen = statSentences.length ? words.length / statSentences.length : 0;
  const singleBlob = statSentences.length <= 1 && words.length > 0;

  const grammarCorrections: SpeakingAnalysis["grammarCorrections"] = [];
  const seenFixes = new Set<string>();

  // Run centralized grammar analysis service across sentences
  for (const s of sentences) {
    const analysis = heuristicAnalyzeSentence(s);
    for (const err of analysis.errors) {
      const key = `${err.original}=>${err.correction}`;
      if (!seenFixes.has(key)) {
        seenFixes.add(key);
        grammarCorrections.push({
          original: s,
          incorrectPhrase: err.original,
          errorCategory: err.category,
          explanation: err.explanation,
          correctedSentence: analysis.correctedText,
          naturalAlternative: err.naturalAlternative || analysis.improvedVersion || err.correction,
          deterministic: true,
        });
      }
      if (grammarCorrections.length >= 6) break;
    }

    for (const p of GRAMMAR_PATTERNS) {
      p.test.lastIndex = 0;
      if (p.test.test(s)) {
        const corrected = p.fix(s);
        const key = `${s}=>${corrected}`;
        if (!seenFixes.has(key)) {
          seenFixes.add(key);
          grammarCorrections.push({
            original: s,
            incorrectPhrase: s,
            errorCategory: 'grammar',
            explanation: p.explanation,
            correctedSentence: corrected,
            naturalAlternative: corrected,
          });
        }
      }
      if (grammarCorrections.length >= 6) break;
    }
    if (grammarCorrections.length >= 6) break;
  }

  const vocabularySuggestions = SIMPLE_UPGRADES.filter(({ used }) =>
    new RegExp(`\\b${used.replace(/\s+/g, "\\s+")}\\b`, "i").test(lower),
  ).slice(0, 5);

  const freq: Record<string, number> = {};
  for (const w of words) {
    const clean = w.replace(/[^a-z]/g, "");
    if (clean.length > 4 && !STOPWORDS.has(clean)) freq[clean] = (freq[clean] || 0) + 1;
  }
  const repeated = Object.entries(freq)
    .filter(([, c]) => c >= 4)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  const scenarioKeys = keywordsOf(scenario?.situation || "", scenario?.objective || "", ...(scenario?.instructions || []));
  const hitKeys = scenarioKeys.filter((k) => lower.includes(k));
  const coverage = scenarioKeys.length ? hitKeys.length / scenarioKeys.length : 1;
  const coveredPoints = (scenario?.instructions || []).filter((inst) => {
    const keys = keywordsOf(inst);
    return keys.length > 0 && keys.some((k) => lower.includes(k));
  });
  const missingPoints = (scenario?.instructions || []).filter((i) => !coveredPoints.includes(i));

  const floor = (v: number) => Math.max(5, clamp(v));
  const grammar = floor(92 - grammarCorrections.length * 12 - (words.length < 20 ? 10 : 0));
  const fluency = floor(90 - Math.min(45, fillerRate * 4) - (singleBlob ? 12 : 0) - (words.length < 20 ? 8 : 0));
  const vocabulary = floor(88 - repeated.length * 6 - vocabularySuggestions.length * 4 - (words.length < 20 ? 8 : 0));
  const clarity = floor(90 - fillerRate * 3 - (avgLen > 0 && avgLen < 4 ? 12 : 0) - (avgLen > 35 ? 10 : 0));
  const relevance = floor(55 + coverage * 45);

  const strengths: string[] = [];
  if (coverage >= 0.4) strengths.push(`Stayed relevant - covered ${coveredPoints.length || "several"} of the scenario's key points`);
  if (words.length >= 60) strengths.push("Spoke at length with sustained delivery");
  if (fillers === 0 && words.length >= 20) strengths.push("Clean delivery with no filler words detected");
  if (grammarCorrections.length === 0 && words.length >= 20) strengths.push("No clear grammar mistakes detected in the transcript");
  if (avgLen >= 8 && avgLen <= 25) strengths.push("Well-formed sentences of natural length");
  if (!strengths.length) strengths.push("Attempted the scenario and produced scorable speech");

  const improvements: string[] = [];
  if (fillers > 0) improvements.push(`Reduce filler words (${fillers} detected: "um", "uh", "like", …) - pause silently instead`);
  for (const [w, c] of repeated) improvements.push(`Reduce repeated use of "${w}" (${c}×) - vary with synonyms`);
  if (avgLen > 0 && avgLen < 6) improvements.push("Use longer, connected sentences instead of short fragments");
  if (avgLen > 35) improvements.push("Break very long sentences into shorter, clearer ones");
  if (missingPoints.length > 0 && coverage < 0.7) improvements.push(`Address the missed talking points: ${missingPoints.slice(0, 2).join("; ")}`);
  if (vocabularySuggestions.length > 0) improvements.push(`Upgrade simple words (${vocabularySuggestions.slice(0, 2).map((v) => `"${v.used}" → "${v.suggestion}"`).join(", ")})`);
  if (words.length < 30) improvements.push("Speak for longer with examples and details to build fluency");
  if (!improvements.length) improvements.push("Push for richer vocabulary - add one precise professional term per answer");

  let betterVersion = text;
  for (const g of grammarCorrections) betterVersion = betterVersion.replace(g.original, g.correctedSentence);
  if (betterVersion) betterVersion = betterVersion.charAt(0).toUpperCase() + betterVersion.slice(1);

  const wordsToPractice = [...new Set(words.map((w) => w.replace(/[^a-z]/g, "")).filter((w) => w.length >= 8 && !STOPWORDS.has(w)))].slice(0, 6);
  const scores = { grammar, fluency, vocabulary, clarity, relevance };
  const weakest = (Object.entries(scores).sort((a, b) => a[1] - b[1])[0] as [string, number])[0];

  // Sentence construction: flag fragments, run-ons, and repetitive openers.
  const sentenceConstruction: SpeakingAnalysis["sentenceConstruction"] = [];
  for (const s of sentences) {
    const trimmed = s.trim();
    if (trimmed.length < 3) continue;
    if (!/[.?!]$/.test(trimmed) && trimmed.split(/\s+/).length > 4) {
      sentenceConstruction.push({ type: 'incomplete', sentence: trimmed, issue: 'Sentence may be incomplete or missing terminal punctuation.', suggestion: 'End with a period or question mark.' });
    }
    if (trimmed.split(/\s+/).length > 40) {
      sentenceConstruction.push({ type: 'run-on', sentence: trimmed, issue: 'Very long sentence - consider breaking into shorter ones.', suggestion: 'Split at conjunctions (and, but, so, because).' });
    }
    if (sentenceConstruction.length >= 4) break;
  }
  const firstWords = sentences.map((s) => s.trim().split(/\s+/)[0]?.toLowerCase()).filter(Boolean);
  const repeatedOpeners = firstWords.filter((w, i, arr) => arr.indexOf(w) !== i && arr.lastIndexOf(w) !== i);
  if (repeatedOpeners.length > 0) {
    sentenceConstruction.push({ type: 'repetitive', sentence: '', issue: `Repeated sentence openers: ${[...new Set(repeatedOpeners)].join(', ')}`, suggestion: 'Vary how you start sentences.' });
  }

  // Clarity and coherence.
  const clarityCoherence: SpeakingAnalysis["clarityCoherence"] = {
    understandable: avgLen > 0 && avgLen < 35,
    logicallyOrdered: sentences.length >= 2 || words.length < 30,
    wellConnected: fillers === 0 || fillerRate < 5,
    explanation: relevance >= 70 ? "Ideas are understandable and mostly connected." : "Ideas could be better organized - use linking words and stay on topic.",
  };

  // Pronunciation is not available from text alone - label the limitation.
  const pronunciation: SpeakingAnalysis["pronunciation"] = {
    available: false,
    words: [],
    limitationNotice: "Pronunciation analysis requires audio-level speech features. Only transcript-based feedback is provided here.",
  };

  // Personalized practice plan based on detected errors.
  const focusAreas: string[] = [];
  if (grammarCorrections.length > 0) focusAreas.push("Grammar");
  if (fillers > 0) focusAreas.push("Fluency");
  if (repeated.length > 0) focusAreas.push("Vocabulary variety");
  if (vocabularySuggestions.length > 0) focusAreas.push("Word choice");
  if (!focusAreas.length) focusAreas.push("General fluency");

  const practicePlan: SpeakingAnalysis["practicePlan"] = {
    exercises: [
      ...(grammarCorrections.length > 0 ? [{ title: "Grammar drill", description: "Read each corrected sentence aloud 3 times, focusing on the pattern flagged.", targetError: "Grammar accuracy" }] : []),
      ...(fillers > 0 ? [{ title: "Pause instead of filler", description: "Practice answering a simple question with 2-second pauses instead of 'um' or 'uh'.", targetError: "Filler words" }] : []),
      ...(repeated.length > 0 ? [{ title: "Synonym substitution", description: `Replace "${repeated[0][0]}" with a different word each time you use it.`, targetError: "Repeated words" }] : []),
    ].slice(0, 3),
    focusAreas,
  };

  return {
    scenarioId: scenario?.id || "custom",
    durationSeconds: Number(durationSeconds) || 0,
    wpm: computeWpm(text, Number(durationSeconds) || 0),
    summary: `You communicated the main idea ${relevance >= 70 ? "clearly and stayed relevant to the scenario" : "but drifted from the scenario in places"}. Your biggest improvement area is ${weakest}, particularly ${
      weakest === "fluency" ? "reducing filler words and hesitations"
      : weakest === "grammar" ? "the sentence patterns noted below"
      : weakest === "vocabulary" ? "using more precise word choices"
      : weakest === "relevance" ? "covering the scenario talking points"
      : "sharpening sentence structure"
    }.`,
    scores,
    overall: clamp(Math.round((grammar + fluency + vocabulary + clarity + relevance) / 5)),
    strengths: strengths.slice(0, 5),
    improvements: improvements.slice(0, 5),
    betterVersion,
    grammarCorrections,
    vocabularySuggestions,
    wordsToPractice,
    transcript: text,
    sentenceConstruction,
    clarityCoherence,
    pronunciation,
    practicePlan,
  };
}

async function aiAnalyze(scenario: Scenario, transcript: string, durationSeconds: number): Promise<(SpeakingAnalysis & { aiGenerated: true }) | null> {
  const prompt = await getEffectivePrompt("LIVE_SPEAKING_ANALYSIS", {
    scenarioTitle: scenario?.title || "Speaking practice",
    durationSeconds: String(durationSeconds),
    transcript: String(transcript).substring(0, 6000),
  });
  try {
    const p = await generateJson<{
      summary?: unknown; scores?: Record<string, unknown>;
      strengths?: unknown; improvements?: unknown; betterVersion?: unknown;
      grammarCorrections?: { original?: unknown; corrected?: unknown; explanation?: unknown }[];
      vocabularySuggestions?: { used?: unknown; suggestion?: unknown; reason?: unknown }[];
      wordsToPractice?: unknown;
      sentenceConstruction?: unknown;
      clarityCoherence?: unknown;
      personalizedFeedback?: unknown;
    }>([{ text: prompt }]);
    if (!p || typeof p !== "object" || !p.scores) return null;
    const s = p.scores;
    const scores = {
      grammar: clamp(s.grammar), fluency: clamp(s.fluency), vocabulary: clamp(s.vocabulary),
      clarity: clamp(s.clarity), relevance: clamp(s.relevance),
    };
    const gc = Array.isArray(p.grammarCorrections) ? (p.grammarCorrections as unknown[]) : [];
    return {
      scenarioId: scenario?.id || "custom",
      durationSeconds: Number(durationSeconds) || 0,
      // WPM is always computed locally from the real transcript/duration so
      // pacing is reported even when the AI omits it.
      wpm: computeWpm(transcript, Number(durationSeconds) || 0),
      summary: String(p.summary || ""),
      scores,
      overall: clamp(Math.round((scores.grammar + scores.fluency + scores.vocabulary + scores.clarity + scores.relevance) / 5)),
      strengths: Array.isArray(p.strengths) ? p.strengths.map(String).slice(0, 5) : [],
      improvements: Array.isArray(p.improvements) ? p.improvements.map(String).slice(0, 5) : [],
      betterVersion: String(p.betterVersion || ""),
      grammarCorrections: gc.slice(0, 6).map((g) => {
        const gg = g && typeof g === "object" ? (g as Record<string, unknown>) : {};
        return {
          original: String(gg.original || ""),
          incorrectPhrase: String(gg.incorrectPhrase || gg.original || ""),
          errorCategory: String(gg.errorCategory || "grammar"),
          explanation: String(gg.explanation || ""),
          correctedSentence: String(gg.correctedSentence || gg.corrected || ""),
          naturalAlternative: String(gg.naturalAlternative || gg.correctedSentence || gg.corrected || ""),
        };
      }),
      vocabularySuggestions: (p.vocabularySuggestions || []).slice(0, 6).map((v) => ({
        used: String(v.used || ""), suggestion: String(v.suggestion || ""), reason: String(v.reason || ""),
      })),
      wordsToPractice: Array.isArray(p.wordsToPractice) ? p.wordsToPractice.map(String).slice(0, 6) : [],
      transcript: String(transcript),
      sentenceConstruction: Array.isArray(p.sentenceConstruction) ? (p.sentenceConstruction as unknown[]).slice(0, 4).map((s) => {
        const ss = s && typeof s === "object" ? (s as Record<string, unknown>) : {};
        return { type: String(ss.type || "unclear"), sentence: String(ss.sentence || ""), issue: String(ss.issue || ""), suggestion: String(ss.suggestion || "") };
      }) : [],
      clarityCoherence: {
        understandable: true,
        logicallyOrdered: true,
        wellConnected: true,
        explanation: typeof p.clarityCoherence === "object" && p.clarityCoherence !== null ? String((p.clarityCoherence as Record<string, unknown>).explanation || "") : "Ideas are understandable and mostly connected.",
      },
      pronunciation: {
        available: false,
        words: [],
        limitationNotice: "Pronunciation analysis requires audio-level speech features. Only transcript-based feedback is provided here.",
      },
      practicePlan: {
        focusAreas: [],
        exercises: [],
      },
      aiGenerated: true,
    };
  } catch {
    return null;
  }
}

export async function analyzeSpeaking(scenario: Scenario, transcript: string, durationSeconds: number): Promise<SpeakingAnalysis> {
  const text = sanitizePII(sanitizeEnglishText(String(transcript || "").trim()), { redactIds: true });
  // Optional text-AI enrichment of the LOCAL heuristic analysis. This is text
  // generation (the app's existing text AI core), not voice processing; the
  // deterministic heuristic result below is always available. Set
  // VOICE_ANALYSIS_TEXT_AI=0 to disable and use pure local analysis.
  const ai = process.env.VOICE_ANALYSIS_TEXT_AI === "0" ? null : await aiAnalyze(scenario, text, durationSeconds);
  const heur = heuristicAnalyze(scenario, text, durationSeconds);
  if (!ai) return { ...heur, aiGenerated: false };

  // Guarantee transcript and suggested statement are always populated
  if (!ai.transcript || !ai.transcript.trim()) {
    ai.transcript = text;
  }
  if (!ai.betterVersion || !ai.betterVersion.trim()) {
    ai.betterVersion = heur.betterVersion || text;
  }

  const aiQuotes = new Set((ai.grammarCorrections || []).map((g) => String(g.original || "").toLowerCase()));
  const missed = (heur.grammarCorrections || []).filter((g) => !aiQuotes.has(String(g.original || "").toLowerCase()));
  if (missed.length) {
    const grammarCorrections = [...(ai.grammarCorrections || []), ...missed.map((g) => ({ ...g, deterministic: true }))].slice(0, 6);
    const grammar = Math.min(ai.scores.grammar, heur.scores.grammar);
    const scores = { ...ai.scores, grammar };
    const overall = clamp(Math.round((grammar + ai.scores.fluency + ai.scores.vocabulary + ai.scores.clarity + ai.scores.relevance) / 5));
    return { ...ai, transcript: text, betterVersion: ai.betterVersion, scores, overall, grammarCorrections, varianceGuardApplied: true };
  }
  return { ...ai, transcript: text, betterVersion: ai.betterVersion };
}

// ── Unified voice-session write path (port of recordVoiceSession) ──

export async function recordVoiceSession(
  userId: number,
  opts: {
    type: "speaking_mock" | "live_speaking";
    title: string;
    sourceId?: string | null;
    durationSeconds?: number;
    transcript: { role: string; text: string; at?: string }[];
    analysis: unknown;
    details?: Record<string, unknown>;
    attempt?: {
      type: string; name: string; topic: string; difficulty: string;
      score: number; accuracy: number; questions: number; correct: number; wrong: number;
      durationMin: number; meta: Record<string, unknown>;
    } | null;
    xpType?: string;
    activityType?: string;
    idempotencyKey?: string | null;
  },
) {
  const unified = unifyAnalysis(opts.analysis);
  const overall = overallOf(unified);
  let attemptRow: { id: number; meta: unknown } | null = null;
  if (opts.attempt) {
    const a = opts.attempt;
    attemptRow = await prisma.assessmentAttempt.create({
      data: {
        userId,
        type: a.type || "voice",
        name: String(a.name || opts.title || "Voice session").slice(0, 200),
        topic: String(a.topic || "Voice").slice(0, 120),
        difficulty: String(a.difficulty || "Medium").slice(0, 20),
        score: Number(a.score) || 0,
        accuracy: Number(a.accuracy ?? a.score) || 0,
        questions: Number(a.questions) || 0,
        correct: Number(a.correct) || 0,
        wrong: Number(a.wrong) || 0,
        duration: Number(a.durationMin) || 0,
        status: "completed",
        meta: (a.meta || {}) as unknown as object,
      },
    });
  }
  const safeTranscript = Array.isArray(opts.transcript)
    ? opts.transcript.map((t) => ({
        ...t,
        text: sanitizePII(sanitizeEnglishText(String(t?.text ?? "")), { redactIds: true }),
      }))
    : opts.transcript;

  const session = await prisma.voiceSession.create({
    data: {
      userId,
      type: opts.type,
      title: String(opts.title || "Voice session").slice(0, 200),
      sourceId: opts.sourceId ? String(opts.sourceId).slice(0, 120) : null,
      durationSeconds: Math.max(0, Math.round(Number(opts.durationSeconds) || 0)),
      status: "completed",
      transcript: safeTranscript as unknown as object,
      analysis: { ...unified, overall } as unknown as object,
      details: opts.details && typeof opts.details === "object" ? (opts.details as unknown as object) : {},
      attemptId: attemptRow ? attemptRow.id : null,
    },
  });

  let xpEarned = 0;
  let progress = null;
  let duplicate = false;
  try {
    const actType = opts.type === "live_speaking" ? "live_speaking" : "scenario_conversation";
    const awardResult = await awardXpForCompletedActivity({
      userId,
      activityType: actType,
      attemptId: session.id,
      durationSeconds: session.durationSeconds,
      score: overall ?? 0,
      metadata: {
        title: session.title,
        type: opts.type,
      },
    });
    xpEarned = awardResult.awarded;
    progress = awardResult.progress;
    duplicate = awardResult.duplicate;
  } catch {
    /* award is best-effort only */
  }
  try {
    await prisma.userActivity.create({
      data: {
        userId,
        type: opts.activityType || "voice_session",
        detail: `Completed "${session.title}"${overall != null ? ` with score ${overall}%` : ""}`,
        module: "Voice",
        score: overall,
        duration: String(session.durationSeconds),
        status: "success",
      },
    });
  } catch {
    /* best-effort only */
  }

  if (attemptRow) {
    try {
      const meta = (attemptRow.meta && typeof attemptRow.meta === "object" ? attemptRow.meta : {}) as Record<string, unknown>;
      await prisma.assessmentAttempt.updateMany({
        where: { id: attemptRow.id, userId },
        data: { meta: { ...meta, migratedToSession: session.id } },
      });
    } catch {
      /* best-effort only */
    }
  }
  return { attempt: attemptRow, session, xpEarned, duplicate, progress };
}

function toDetail(session: { id: number; durationSeconds: number; completedAt: Date; analysis: unknown; details: unknown; transcript: unknown }, analysis: SpeakingAnalysis) {
  const details = (session.details && typeof session.details === "object" ? session.details : {}) as { scenario?: unknown };
  const transcriptArr = Array.isArray(session.transcript) ? session.transcript as { role?: string; text?: string }[] : [];
  const analysisObj = (session.analysis && typeof session.analysis === "object" ? session.analysis : {}) as { overall?: unknown };
  return {
    id: session.id,
    scenario: details.scenario || null,
    transcript: transcriptArr.filter((t) => t.role === "user").map((t) => t.text).join(" "),
    durationSeconds: session.durationSeconds ?? 0,
    analysis: analysis || null,
    overall: typeof analysisObj.overall === "number" ? analysisObj.overall : null,
    difficulty: null,
    completedAt: session.completedAt,
  };
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => null)) as {
    scenario?: Scenario | null; transcript?: unknown; durationSeconds?: unknown; completionKey?: unknown;
  } | null;
  const text = String(body?.transcript || "").trim();
  const wordCount = text ? text.split(/\s+/).length : 0;
  if (wordCount < MIN_WORDS) {
    return fail("Please speak for a moment before marking this scenario as completed.", 400);
  }
  const scenario = (body?.scenario || {}) as Scenario;
  const duration = Math.max(0, Math.round(Number(body?.durationSeconds) || 0));
  // 2-minute (120 s) minimum speaking-time lock, mirroring the client contract
  // ("2-minute minimum reached! Stop & Submit is now unlocked."). The 10-second
  // grace (MIN_SECONDS = 110) absorbs client clock drift before the
  // authoritative comparison.
  if (duration < MIN_SECONDS) {
    return fail("Speaking Scenario requires the full 2-minute (120 seconds) minimum speaking time before completion and evaluation.", 400);
  }

  try {
    const analysis = await analyzeSpeaking(scenario, text, duration);
    const overall = analysis.overall ?? 0;
    const completionKey = typeof body?.completionKey === "string" ? body.completionKey : null;
    const result = await recordVoiceSession(session.id, {
      type: "speaking_mock",
      title: String(scenario.title || "Speaking Mock").slice(0, 200),
      sourceId: scenario.id,
      durationSeconds: duration,
      transcript: [{ role: "user", text }],
      analysis,
      details: {
        scenario: {
          id: scenario.id, title: scenario.title, category: scenario.category, difficulty: scenario.difficulty,
          estimatedDuration: scenario.estimatedDuration, situation: scenario.situation, objective: scenario.objective,
          instructions: scenario.instructions || [], conversationGoal: scenario.conversationGoal,
        },
        difficulty: scenario.difficulty,
        strengths: analysis.strengths || [],
        improvements: analysis.improvements || [],
        betterVersion: analysis.betterVersion || null,
        grammarCorrections: analysis.grammarCorrections || [],
        vocabularySuggestions: analysis.vocabularySuggestions || [],
        wordsToPractice: analysis.wordsToPractice || [],
        summary: analysis.summary || null,
      },
      attempt: {
        type: "speaking",
        name: String(scenario.title || "Speaking Mock").slice(0, 200),
        topic: String(scenario.category || "General").slice(0, 120),
        difficulty: String(scenario.difficulty || "Medium").slice(0, 20),
        score: overall,
        accuracy: overall,
        questions: 1,
        correct: overall >= 55 ? 1 : 0,
        wrong: overall >= 55 ? 0 : 1,
        durationMin: Math.max(1, Math.round(duration / 60)),
        meta: {
          scenario: {
            id: scenario.id, title: scenario.title, category: scenario.category, difficulty: scenario.difficulty,
            estimatedDuration: scenario.estimatedDuration, situation: scenario.situation, objective: scenario.objective,
            instructions: scenario.instructions || [], conversationGoal: scenario.conversationGoal,
          },
          transcript: text,
          durationSeconds: duration,
          analysis,
        },
      },
      xpType: "speaking",
      activityType: "speaking_attempt",
      idempotencyKey: completionKey ? `speaking:${session.id}:${completionKey}` : null,
    });
    // Immediately persist and propagate Communication Score to CareerScore and Dashboard
    await recalculateAndPersistCareerScore(session.id).catch(() => null);

    return created({
      attempt: toDetail(result.session, analysis),
      analysis,
      communicationScore: overall,
      xpEarned: result.xpEarned,
      sessionId: result.session.id,
      progress: result.progress,
    });
  } catch (e) {
    return prismaError(e);
  }
}
