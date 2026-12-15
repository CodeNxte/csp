/**
 * Pronunciation & Fuzzy Phonetic Matcher (en-IN + Cross-Dialect Speech Tolerance)
 *
 * Implements:
 * 1. Clean tokenization & punctuation normalization.
 * 2. Indian English (en-IN) phonetic mapping:
 *    - w/v interchange ("very" <-> "wery", "village" <-> "willage", "water" <-> "vater")
 *    - th/d/t dental fricative shift ("the" -> "de", "that" -> "dat", "think" -> "tink")
 *    - s/z interchange ("realize" <-> "realise", "organize" <-> "organise")
 *    - ph/f interchange ("phone" -> "fone", "phrase" -> "frase")
 *    - Silent letter elision ("kn", "ps", "pn", "wr", "gn", "wh")
 *    - Consonant degemination ("ll" -> "l", "tt" -> "t", "pp" -> "p", etc.)
 *    - Suffix stem tolerance ("tion", "sion", "ing", "ed", "es", "s")
 * 3. Levenshtein edit distance & similarity ratio.
 * 4. Stem/root matching for grammatical derivations.
 * 5. Real-time syllable & interim containment matching (evaluates interimResults + final
 *    without waiting for silence timeouts).
 */

export interface WordMatchResult {
  matched: boolean;
  score: number; // 0 to 100
  method?: "exact" | "phonetic" | "stem" | "levenshtein" | "none";
}

export interface PronunciationMatchResult {
  matched: boolean;
  score: number; // 0 to 100
  bestMatch?: string;
  isPartial?: boolean;
}

export interface SentenceProgressResult {
  matchedIndices: Set<number>;
  matchedCount: number;
  totalWords: number;
  accuracy: number; // 0 to 100
  completed: boolean; // accuracy >= 80%
}

/** Clean punctuation and lowercase */
export function cleanToken(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9']/g, "")
    .replace(/^'+|'+$/g, "")
    .trim();
}

/** Tokenize a string into cleaned words */
export function tokenizeTranscript(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\s+/)
    .map(cleanToken)
    .filter(Boolean);
}

/**
 * Standard Levenshtein edit distance
 */
export function levenshteinDistance(a: string, b: string): number {
  const s1 = a || "";
  const s2 = b || "";
  const m = s1.length;
  const n = s2.length;

  if (m === 0) return n;
  if (n === 0) return m;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = s1[i - 1] === s2[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,     // deletion
        dp[i][j - 1] + 1,     // insertion
        dp[i - 1][j - 1] + cost // substitution
      );
    }
  }

  return dp[m][n];
}

/**
 * Normalized similarity ratio from 0.0 to 1.0
 */
export function levenshteinRatio(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1.0;
  const dist = levenshteinDistance(a, b);
  return Math.max(0, 1 - dist / maxLen);
}

/**
 * Indian English (en-IN) phonetic normalizer.
 * Maps accent variations and common Speech-to-Text misheard syllables to canonical phonetic representations.
 */
export function indianEnglishPhonetics(raw: string): string {
  let s = cleanToken(raw).toLowerCase();
  if (!s) return "";

  // 1. Silent letters & consonant clusters at start of word
  if (s.startsWith("kn") || s.startsWith("gn") || s.startsWith("pn")) {
    s = s.slice(1);
  } else if (s.startsWith("ps")) {
    s = s.slice(1);
  } else if (s.startsWith("wr")) {
    s = s.slice(1);
  } else if (s.startsWith("wh")) {
    s = "w" + s.slice(2);
  }

  // 2. Common multi-character replacements
  s = s
    .replace(/ph/g, "f")
    .replace(/qu/g, "k")
    .replace(/ck/g, "k")
    .replace(/x/g, "ks")
    .replace(/z/g, "s"); // Indian English s/z interchange

  // 3. Indian English dental fricative normalization:
  // "th" pronounced as retroflex/dental "t" or "d"
  // "the" -> "de", "that" -> "dat", "think" -> "tink"
  s = s
    .replace(/^th/, "d")
    .replace(/th/g, "t");

  // 4. Indian English v/w interchange:
  // Map all w to v
  s = s.replace(/w/g, "v");

  // 5. Suffix normalizations (stemming & common unstressed endings)
  if (s.endsWith("tion") || s.endsWith("sion") || s.endsWith("xion") || s.endsWith("shun")) {
    s = s.replace(/(tion|sion|xion|shun)$/, "xn");
  } else if (s.endsWith("ing") && s.length > 4) {
    s = s.replace(/ing$/, "ng");
  } else if (s.endsWith("ed") && s.length > 4) {
    s = s.replace(/ed$/, "d");
  } else if (s.endsWith("es") && s.length > 4) {
    s = s.replace(/es$/, "s");
  }

  // 6. Degeminate consecutive duplicate consonants (e.g. "ll" -> "l", "tt" -> "t")
  let degem = "";
  for (let i = 0; i < s.length; i++) {
    if (i > 0 && s[i] === s[i - 1]) continue;
    degem += s[i];
  }
  s = degem;

  // 7. Double vowel collapse (e.g. "ee" -> "e", "oo" -> "u")
  s = s.replace(/ee/g, "e").replace(/oo/g, "u");

  return s;
}

/** Common derivational and inflectional suffixes for stem checking */
const SUFFIXES = ["ing", "ed", "tion", "sion", "ment", "ness", "able", "ible", "ly", "er", "est", "es", "s"];

/**
 * Checks whether two words share a common root or stem.
 */
export function isStemMatch(target: string, spoken: string): boolean {
  const t = cleanToken(target);
  const s = cleanToken(spoken);
  if (!t || !s) return false;
  if (t === s) return true;

  // Check if stripping common grammatical suffixes produces an exact root match
  const stripSuffix = (w: string) => {
    for (const suf of SUFFIXES) {
      if (w.endsWith(suf) && w.length - suf.length >= 3) {
        return w.slice(0, -suf.length);
      }
    }
    return w;
  };

  const rootT = stripSuffix(t);
  const rootS = stripSuffix(s);
  if (rootT.length >= 3 && (rootT === rootS || rootT.replace(/[aeiou]$/, "") === rootS.replace(/[aeiou]$/, ""))) {
    return true;
  }

  return false;
}

/**
 * Evaluates a single spoken token against a single target word.
 */
export function matchWord(
  spokenWord: string,
  targetWord: string,
  threshold = 0.78
): WordMatchResult {
  const cleanSpoken = cleanToken(spokenWord);
  const cleanTarget = cleanToken(targetWord);

  if (!cleanSpoken || !cleanTarget) {
    return { matched: false, score: 0, method: "none" };
  }

  // 1. Exact match
  if (cleanSpoken === cleanTarget) {
    return { matched: true, score: 100, method: "exact" };
  }

  // 2. Indian English phonetic match
  const spokenPhonetic = indianEnglishPhonetics(cleanSpoken);
  const targetPhonetic = indianEnglishPhonetics(cleanTarget);

  if (spokenPhonetic === targetPhonetic && targetPhonetic.length > 0) {
    return { matched: true, score: 95, method: "phonetic" };
  }

  // 3. Phonetic Levenshtein similarity
  const phoneticRatio = levenshteinRatio(spokenPhonetic, targetPhonetic);
  if (phoneticRatio >= threshold) {
    return { matched: true, score: Math.round(phoneticRatio * 100), method: "phonetic" };
  }

  // 4. Raw Levenshtein similarity
  const rawRatio = levenshteinRatio(cleanSpoken, cleanTarget);
  if (rawRatio >= threshold) {
    return { matched: true, score: Math.round(rawRatio * 100), method: "levenshtein" };
  }

  // 5. Stem / morphological root match
  if (isStemMatch(cleanTarget, cleanSpoken)) {
    return { matched: true, score: 85, method: "stem" };
  }

  const bestRatio = Math.max(rawRatio, phoneticRatio);
  return {
    matched: bestRatio >= threshold,
    score: Math.round(bestRatio * 100),
    method: "none",
  };
}

/**
 * Evaluates whether spoken text matches a single word or multi-word target.
 * Tolerates interim syllable sequences, accents, and compound word splits.
 */
export function matchesPronunciation(
  spokenText: string,
  target: string,
  threshold = 0.78
): PronunciationMatchResult {
  const cleanTarget = cleanToken(target);
  const spokenTokens = tokenizeTranscript(spokenText);

  if (!cleanTarget) {
    return { matched: false, score: 0 };
  }

  if (spokenTokens.length === 0) {
    return { matched: false, score: 0 };
  }

  // Target has multiple words (phrase match):
  const targetTokens = tokenizeTranscript(target);
  if (targetTokens.length > 1) {
    let matchedWords = 0;
    let spokenIndex = 0;

    for (let i = 0; i < targetTokens.length; i++) {
      const tWord = targetTokens[i];
      let bestWordScore = 0;
      let bestIndex = -1;

      const searchStart = Math.max(0, spokenIndex - 1);
      const searchEnd = Math.min(spokenTokens.length, spokenIndex + 4);

      for (let j = searchStart; j < searchEnd; j++) {
        const candidate = spokenTokens[j];
        const res = matchWord(candidate, tWord, threshold);
        if (res.score > bestWordScore) {
          bestWordScore = res.score;
          bestIndex = j;
        }
      }

      if (bestWordScore >= threshold * 100) {
        matchedWords++;
        if (bestIndex >= 0) {
          spokenIndex = bestIndex + 1;
        }
      }
    }

    const accuracy = Math.round((matchedWords / targetTokens.length) * 100);
    return {
      matched: accuracy >= Math.round(threshold * 100),
      score: accuracy,
    };
  }

  // Single word target:
  let bestScore = 0;
  let bestToken = spokenTokens[0];

  // Check individual tokens
  for (const token of spokenTokens) {
    const res = matchWord(token, cleanTarget, threshold);
    if (res.score > bestScore) {
      bestScore = res.score;
      bestToken = token;
      if (bestScore === 100) break;
    }
  }

  // Check adjacent bigrams in case ASR split a word (e.g. "per form" -> "perform")
  if (bestScore < 80 && spokenTokens.length >= 2) {
    for (let i = 0; i < spokenTokens.length - 1; i++) {
      const joined = spokenTokens[i] + spokenTokens[i + 1];
      const res = matchWord(joined, cleanTarget, threshold);
      if (res.score > bestScore) {
        bestScore = res.score;
        bestToken = joined;
      }
    }
  }

  return {
    matched: bestScore >= Math.round(threshold * 100),
    score: bestScore,
    bestMatch: bestToken,
  };
}

/**
 * Specifically designed for real-time `interimResults` stream!
 * Evaluates partial incoming syllables and phrases as speech flows in:
 * - If user pronounced the target word or phrase with score >= 80%, triggers matched immediately.
 * - If user is actively articulating the target's starting syllables (>= 3 chars), flags isPartial = true.
 */
export function containsTargetMatch(
  spokenTranscript: string,
  target: string,
  threshold = 0.78
): PronunciationMatchResult {
  const match = matchesPronunciation(spokenTranscript, target, threshold);
  if (match.matched) {
    return { ...match, isPartial: false };
  }

  // Check for in-progress syllable / prefix match
  const cleanT = cleanToken(target);
  const spokenTokens = tokenizeTranscript(spokenTranscript);
  const lastToken = spokenTokens[spokenTokens.length - 1] || "";

  let isPartial = false;
  if (cleanT.length >= 3 && lastToken.length >= 2) {
    const prefixLen = Math.min(cleanT.length, Math.max(3, lastToken.length));
    if (cleanT.startsWith(lastToken.slice(0, prefixLen)) || lastToken.startsWith(cleanT.slice(0, 3))) {
      isPartial = true;
    }
  }

  return {
    matched: false,
    score: match.score,
    bestMatch: match.bestMatch,
    isPartial,
  };
}

/**
 * Evaluates real-time pronunciation progress for a multi-word sentence drill.
 * Analyzes which words in the target phrase have been articulated in the live transcript.
 * When >= 80% of words are matched, completed is marked true immediately (< 100ms).
 */
export function evaluateSentenceProgress(
  spokenTranscript: string,
  targetPhrase: string,
  threshold = 0.78
): SentenceProgressResult {
  const targetWords = tokenizeTranscript(targetPhrase);
  const spokenTokens = tokenizeTranscript(spokenTranscript);

  if (targetWords.length === 0) {
    return {
      matchedIndices: new Set(),
      matchedCount: 0,
      totalWords: 0,
      accuracy: 0,
      completed: false,
    };
  }

  const matchedIndices = new Set<number>();
  let spokenIndex = 0;

  for (let i = 0; i < targetWords.length; i++) {
    const tWord = targetWords[i];
    let found = false;

    // Search in a sliding window around the current spoken position
    const start = Math.max(0, spokenIndex - 2);
    const end = Math.min(spokenTokens.length, spokenIndex + 5);

    for (let j = start; j < end; j++) {
      const sToken = spokenTokens[j];
      const match = matchWord(sToken, tWord, threshold);
      if (match.matched || match.score >= threshold * 100) {
        matchedIndices.add(i);
        spokenIndex = j + 1;
        found = true;
        break;
      }
    }

    // If not found in sliding window, check all spoken tokens (in case of slight ordering shifts)
    if (!found) {
      for (let j = 0; j < spokenTokens.length; j++) {
        const sToken = spokenTokens[j];
        const match = matchWord(sToken, tWord, threshold);
        if (match.matched || match.score >= threshold * 100) {
          matchedIndices.add(i);
          found = true;
          break;
        }
      }
    }
  }

  const matchedCount = matchedIndices.size;
  const accuracy = Math.round((matchedCount / targetWords.length) * 100);
  const completed = accuracy >= 80;

  return {
    matchedIndices,
    matchedCount,
    totalWords: targetWords.length,
    accuracy,
    completed,
  };
}
