"use client";

/**
 * Transcript validation for the pronunciation surfaces.
 *
 * Root cause this guards against: on some Chromium/Android builds the
 * browser SpeechRecognition API ignores the app's `lang = "en-US"` and
 * recognizes with the device/system locale instead — returning e.g.
 * Tamil-script text for an English target word. Scoring (or worse,
 * auto-completing) such a transcript is wrong, and displaying it under the
 * target word confuses learners.
 *
 * Rule: an English pronunciation attempt is only usable when the transcript
 * actually contains Latin letters and is not dominated by another script.
 * Digits/punctuation are neutral and ignored.
 */

/** Unicode script blocks commonly produced by wrong-locale recognition. */
const NON_LATIN_LETTER =
  /[\u0370-\u03FF\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0780-\u07BF\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0D80-\u0DFF\u0E00-\u0E7F\u0E80-\u0EFF\u0F00-\u0FFF\u1000-\u109F\u10A0-\u10FF\u1100-\u11FF\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF]/g;
const LATIN_LETTER = /[A-Za-z\u00C0-\u024F]/g;

/**
 * Latin-only sanitizer shared by every transcript surface (live captions,
 * recordings, drills, interviews). Non-Latin characters are replaced with a
 * space so no Tamil/Hindi/Arabic/CJK/emoji text can reach the UI or a report.
 */
export {
  sanitizeEnglishText as sanitizeEnglishTranscript,
  sanitizeEnglishText,
  containsNonEnglishScript,
  stripNonLatinScript,
  lockSpeechRecognitionToEnglish,
} from "@/lib/english-only";

export interface TranscriptScriptInfo {
  latinLetters: number;
  nonLatinLetters: number;
}

/** Count Latin vs non-Latin letters in a transcript. */
export function transcriptScriptInfo(text: string): TranscriptScriptInfo {
  const s = String(text ?? "");
  return {
    latinLetters: (s.match(LATIN_LETTER) ?? []).length,
    nonLatinLetters: (s.match(NON_LATIN_LETTER) ?? []).length,
  };
}

/**
 * True when the transcript is reliable for English word matching:
 * it has Latin letters and non-Latin letters do not dominate it.
 */
export function isUsableEnglishTranscript(text: string): boolean {
  const { latinLetters, nonLatinLetters } = transcriptScriptInfo(text);
  if (latinLetters === 0) return false;
  return nonLatinLetters / (latinLetters + nonLatinLetters) < 0.2;
}

/** True when recognition clearly ran in a foreign script (display-worthy). */
export function isForeignScriptTranscript(text: string): boolean {
  const { latinLetters, nonLatinLetters } = transcriptScriptInfo(text);
  return nonLatinLetters > 0 && latinLetters === 0;
}

/**
 * Normalize a word for exact-match comparison: lowercase, strip everything
 * that is not a Latin letter (punctuation, digits, whitespace).
 */
export function normalizedWord(text: string): string {
  return String(text ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // fold accented Latin (é -> e)
    .replace(/[^a-z]/g, "");
}

/**
 * Exact normalized match between a target word and the recognized text.
 * Accepts the spoken text containing the word (e.g. ASR appends a stray
 * "the"), but rejects empty recognition outright.
 */
export function isNormalizedWordMatch(target: string, spokenText: string): boolean {
  const t = normalizedWord(target);
  const spoken = normalizedWord(spokenText);
  if (!t || !spoken) return false;
  return spoken.includes(t);
}
