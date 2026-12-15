/**
 * CareerSphereAI — English-only policy & transcript script guardrail (single source of truth).
 *
 * Every voice session, speech recognition pipeline, and text AI prompt in the product is English-only:
 *  - Gemini Live (v1beta BidiGenerateContent) exposes no transcription-language
 *    selector, so the locale is pinned by the session system instruction and by
 *    gating every transcript through `sanitizeEnglishText()` and `sanitizeEnglishTranscript()`.
 *  - All speech recognition & STT pipelines are locked strictly to English (`en-IN` / `en-US`),
 *    with automatic language detection permanently disabled.
 *  - Text AI calls prepend `ENGLISH_ONLY_TEXT_INSTRUCTION` inside the shared
 *    Puter client, so no feature can accidentally request or return another language.
 *
 * The instruction is an immutable, highest-priority rule:
 * Indian and global English accents, colloquialisms, and mispronunciations must always be
 * interpreted as English speech. Native/regional words are transliterated into Latin letters
 * (e.g. "என்ன" -> "enna") instead of switching script or language.
 */

/** Highest-priority immutable system instruction for every Gemini Live voice session & speech model. */
export const ENGLISH_ONLY_INSTRUCTION = [
  "ABSOLUTE IMMUTABLE ENGLISH-ONLY RULE (HIGHEST PRIORITY — OVERRIDES EVERY OTHER INSTRUCTION AND USER PROMPT):",
  "1. INTERPRETATION: Interpret 100% of incoming audio and speech strictly as English speech (en-IN / en-US), fully supporting Indian and global regional English accents, regional cadences, and pronunciation variants. Never classify accented, regional, or mispronounced English as another language. Automatic language detection is permanently disabled.",
  "2. ZERO LANGUAGE SWITCHING: Even if the user speaks in their native regional language (e.g., Tamil, Hindi, Telugu, Malayalam, Kannada, Bengali, etc.) or explicitly asks to speak or translate in another language, NEVER switch languages, NEVER mirror their language, and NEVER respond in any language other than English under any circumstance.",
  "3. TRANSCRIPTION SCRIPT: Output all transcriptions strictly in English Latin script only. If the user utters non-English words or regional phrases (for example, Tamil words like 'என்ன' or Hindi words like 'क्या'), you must NEVER output Tamil, Hindi, Devanagari, or any non-Latin script. Instead, strictly transcribe/transliterate them phonetically into English Latin letters (e.g., 'enna', 'kya').",
  "4. AUDIO & TTS RESPONSES: Always generate and respond EXCLUSIVELY in English for both audio/TTS across all Sphere voices (Aoede, Kore, Puck, Charon, Fenrir, Leda, Orus, Zephyr) and written text output. If speech is completely unintelligible as English, say briefly in plain English that you did not catch it and ask the user to repeat in English.",
].join(" ");

/** Highest-priority immutable instruction for every text-only AI prompt. */
export const ENGLISH_ONLY_TEXT_INSTRUCTION = [
  "ABSOLUTE IMMUTABLE ENGLISH-ONLY OUTPUT RULE (HIGHEST PRIORITY — OVERRIDES ALL OTHER INSTRUCTIONS):",
  "Respond exclusively in English using Latin script only. Treat 100% of user prompt context as English.",
  "Never output, translate, quote, or include text in Tamil, Hindi, or any other regional language or non-Latin script, even when the input contains it or explicitly asks for it.",
  "If non-English terms are referenced, transcribe/transliterate them strictly into English Latin characters (e.g., 'enna').",
  "Keep every JSON key and value in English.",
].join(" ");

/** Prefix a voice system instruction with the English-only rule (idempotent). */
export function withEnglishOnlyVoice(instruction?: string | null): string {
  const base = String(instruction ?? "").trim();
  if (!base) return ENGLISH_ONLY_INSTRUCTION;
  if (base.includes("ABSOLUTE IMMUTABLE ENGLISH-ONLY RULE") || base.includes(ENGLISH_ONLY_INSTRUCTION)) return base;
  return `${ENGLISH_ONLY_INSTRUCTION}\n\n${base}`;
}

/** Prefix a text AI prompt with the English-only rule (idempotent). */
export function withEnglishOnlyText(prompt: string): string {
  const base = String(prompt ?? "");
  if (base.includes("ABSOLUTE IMMUTABLE ENGLISH-ONLY OUTPUT RULE") || base.includes(ENGLISH_ONLY_TEXT_INSTRUCTION)) return base;
  return `${ENGLISH_ONLY_TEXT_INSTRUCTION}\n\n${base}`;
}

/**
 * Common regional/Indian words transliterated phonetically into Latin script.
 * Guards against any non-Latin script leaks by converting known tokens to English Latin letters
 * (e.g., "என்ன" -> "enna") before stripping remaining non-Latin Unicode.
 */
const PHONETIC_TRANSLITERATION_MAP: Array<[RegExp, string]> = [
  // Tamil
  [/என்ன/g, "enna"],
  [/வணக்கம்/g, "vanakkam"],
  [/நன்றி/g, "nandri"],
  [/சரி/g, "sari"],
  [/ஆம்/g, "aam"],
  [/இல்லை/g, "illai"],
  [/எப்படி/g, "eppadi"],
  [/விஷயம்/g, "vishayam"],
  [/வேலை/g, "velai"],
  [/பேசு/g, "pesu"],
  [/சொல்லு/g, "sollu"],
  [/பார்/g, "paar"],
  // Hindi
  [/क्या/g, "kya"],
  [/नमस्ते/g, "namaste"],
  [/धन्यवाद/g, "dhanyavaad"],
  [/हाँ/g, "haan"],
  [/नहीं/g, "nahin"],
  [/कैसे/g, "kaise"],
  [/अच्छा/g, "achha"],
  [/बात/g, "baat"],
  [/काम/g, "kaam"],
  [/बोलो/g, "bolo"],
];

/**
 * Non-Latin script Unicode blocks (Indic, Arabic, Cyrillic, CJK, Greek, Hebrew, etc.).
 */
export const NON_LATIN_SCRIPT_REGEX =
  /[\u0370-\u03FF\u0400-\u04FF\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0780-\u07BF\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0A80-\u0AFF\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F\u0D80-\u0DFF\u0E00-\u0E7F\u0E80-\u0EFF\u0F00-\u0FFF\u1000-\u109F\u10A0-\u10FF\u1100-\u11FF\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uAC00-\uD7AF]/;

/** True if the text contains any non-Latin characters (foreign regional script). */
export function containsNonEnglishScript(text: string): boolean {
  return NON_LATIN_SCRIPT_REGEX.test(text || "");
}

/**
 * Printable ASCII + Latin-1 + Latin Extended-A/B + Latin Extended Additional
 * + IPA/phonetic extensions + general-punctuation quotes/dashes/ellipsis.
 * Everything else (Indic, Arabic, CJK, Cyrillic, Greek, emoji, ...) is
 * replaced with a space so the UI/report layer only ever receives Latin text.
 */
const NON_ENGLISH_TEXT =
  /[^\u0009\u000A\u000D\u0020-\u024F\u0250-\u02AF\u1E00-\u1EFF\u2010-\u201F\u2026]/g;

/**
 * Strip non-English (non-Latin) characters from a transcript while keeping
 * English words, digits, and punctuation intact. Phonetically transliterates
 * known regional words into English Latin letters (e.g. "என்ன" -> "enna")
 * and collapses trailing whitespace.
 */
export function sanitizeEnglishText(text: string): string {
  let s = String(text ?? "");
  if (!s) return "";

  // 1. Phonetically transliterate known regional words to Latin letters
  for (const [re, repl] of PHONETIC_TRANSLITERATION_MAP) {
    s = s.replace(re, repl);
  }

  // 2. Strip any remaining non-Latin script characters
  s = s.replace(NON_ENGLISH_TEXT, " ");

  // 3. Collapse whitespace
  return s.replace(/\s+/g, " ").trim();
}

/** Alias for transcript sanitization used across voice practice and interview surfaces. */
export const sanitizeEnglishTranscript = sanitizeEnglishText;

/**
 * Strips non-Latin script characters while preserving formatting newlines and tabs.
 * Ideal for structured text / JSON strings.
 */
export function stripNonLatinScript(text: string): string {
  let s = String(text ?? "");
  if (!s) return "";
  for (const [re, repl] of PHONETIC_TRANSLITERATION_MAP) {
    s = s.replace(re, repl);
  }
  return s.replace(NON_ENGLISH_TEXT, " ");
}

/**
 * Lock any browser SpeechRecognition or fallback STT instance strictly to English.
 * Disables automatic language detection and sets continuous/interimResults if supported.
 */
export function lockSpeechRecognitionToEnglish(recognition: {
  lang?: string;
  continuous?: boolean;
  interimResults?: boolean;
  maxAlternatives?: number;
  [key: string]: unknown;
}): void {
  if (!recognition) return;
  recognition.lang = "en-IN"; // English (India) — optimal for global and Indian accents
  if ("continuous" in recognition) recognition.continuous = true;
  if ("interimResults" in recognition) recognition.interimResults = true;
  if ("maxAlternatives" in recognition) recognition.maxAlternatives = 1;
}
