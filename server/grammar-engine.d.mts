/**
 * Type declarations for server/grammar-engine.mjs
 *
 * The grammar engine is plain ESM JavaScript so the standalone voice gateway
 * (`node server/voice/index.mjs`) can run it without a TypeScript loader.
 * This .d.mts facade lets the Next.js (TypeScript) codebase import the same
 * single source of truth for grammar rules with full type safety.
 */

export interface GrammarCorrection {
  /** Character offset of the match start in the input text. */
  start: number;
  /** Character offset of the match end (exclusive). */
  end: number;
  /** The exact erroneous span as written by the learner. */
  original: string;
  /** The corrected replacement span. */
  replacement: string;
  /** Stable rule identifier, e.g. "subject-verb-third-singular". */
  rule: string;
  /** Human-readable explanation of why the correction is better. */
  explanation: string;
  /** Confidence in 0..1; only corrections >= 0.6 are reported. */
  confidence: number;
}

export interface GrammarCheckResult {
  /** True when the check ran in provisional (partial-transcript) mode. */
  provisional: boolean;
  corrections: GrammarCorrection[];
}

/**
 * Analyze a transcript span with local deterministic grammar rules
 * (repeated words, a/an, articles before plurals, did + past form,
 * was/were + base verb, subject-verb agreement, prepositions,
 * uncountable nouns). No network, no LLM.
 */
export declare function checkText(
  text: string,
  opts?: { provisional?: boolean }
): GrammarCheckResult;

/** Apply corrections (from checkText) to produce corrected text. */
export declare function applyCorrections(
  text: string,
  corrections: GrammarCorrection[]
): string;

/** Split text into sentences on [.!?] followed by a capital/quote. */
export declare function splitSentences(text: string): string[];
