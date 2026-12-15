/**
 * Phonetic Pronunciation & Smart Speech Correction Engine
 *
 * Implements:
 * 1. Levenshtein edit distance & normalized similarity ratio.
 * 2. Soundex & Metaphone phonetic algorithms for accent-tolerant matching.
 * 3. Domain-aware speech-to-text smart phonetic corrections (e.g. "my sequel" -> "MySQL").
 * 4. Word-level and phrase-level pronunciation assessment.
 */

export interface PhoneticMatchResult {
  matched: boolean;
  score: number; // 0 - 100
  targetWord: string;
  bestSpokenWord: string;
  phoneticTarget: string;
  phoneticSpoken: string;
  feedback: string;
}

export interface PhraseTokenMatch {
  target: string;
  spoken?: string;
  matched: boolean;
  score: number;
}

export interface PhraseEvaluationResult {
  accuracy: number; // 0 - 100
  grade: "Excellent" | "Good" | "Developing" | "Needs Practice";
  tokens: PhraseTokenMatch[];
  correctWords: number;
  totalWords: number;
  spokenText: string;
  suggestedFocus?: string;
}

/** Clean punctuation and lowercase */
export function cleanWord(raw: string | null | undefined): string {
  if (!raw) return "";
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9']/g, "")
    .replace(/^'+|'+$/g, "")
    .trim();
}

/** Tokenize a phrase into cleaned words */
export function tokenizeText(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\s+/)
    .map(cleanWord)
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
 * American Soundex algorithm
 */
export function soundex(word: string): string {
  const clean = cleanWord(word).toUpperCase();
  if (!clean) return "0000";

  const firstLetter = clean[0];
  const map: Record<string, string> = {
    B: "1", F: "1", P: "1", V: "1",
    C: "2", G: "2", J: "2", K: "2", Q: "2", S: "2", X: "2", Z: "2",
    D: "3", T: "3",
    L: "4",
    M: "5", N: "5",
    R: "6",
  };

  let out = firstLetter;
  let prevCode = map[firstLetter] || "0";

  for (let i = 1; i < clean.length; i++) {
    const char = clean[i];
    const code = map[char] || "0";

    if (code !== "0" && code !== prevCode) {
      out += code;
    }
    prevCode = code;
    if (out.length >= 4) break;
  }

  while (out.length < 4) {
    out += "0";
  }

  return out.slice(0, 4);
}

/**
 * Simplified Metaphone phonetic representation for English
 */
export function metaphone(word: string): string {
  let s = cleanWord(word).toUpperCase();
  if (!s) return "";

  // Drop silent letters at start
  if (/^(KN|GN|PN|WR|AE|WR)/.test(s)) {
    s = s.slice(1);
  } else if (/^PS/.test(s)) {
    s = "S" + s.slice(2);
  } else if (/^X/.test(s)) {
    s = "S" + s.slice(1);
  }

  let res = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    const next = s[i + 1] || "";
    const prev = s[i - 1] || "";

    // Skip duplicate letters except C
    if (c === prev && c !== "C") continue;

    switch (c) {
      case "B":
        if (prev === "M" && i === s.length - 1) continue; // dumb, climb
        res += "B";
        break;
      case "C":
        if (next === "H") {
          res += "X";
          i++;
        } else if (next === "I" || next === "E" || next === "Y") {
          res += "S";
        } else {
          res += "K";
        }
        break;
      case "D":
        if (next === "G" && (s[i + 2] === "E" || s[i + 2] === "I" || s[i + 2] === "Y")) {
          res += "J";
          i += 2;
        } else {
          res += "T";
        }
        break;
      case "G":
        if (next === "H") {
          i++;
        } else if (next === "N" && i === s.length - 2) {
          // sign
          continue;
        } else if (next === "I" || next === "E" || next === "Y") {
          res += "J";
        } else {
          res += "K";
        }
        break;
      case "H":
        if ("AEIOU".includes(next) && (!"CGPSTW".includes(prev) || i === 0)) {
          res += "H";
        }
        break;
      case "K":
        if (prev !== "C") res += "K";
        break;
      case "P":
        if (next === "H") {
          res += "F";
          i++;
        } else {
          res += "P";
        }
        break;
      case "Q":
        res += "K";
        break;
      case "S":
        if (next === "H") {
          res += "X";
          i++;
        } else if (next === "I" && (s[i + 2] === "O" || s[i + 2] === "A")) {
          res += "X";
          i += 2;
        } else {
          res += "S";
        }
        break;
      case "T":
        if (next === "H") {
          res += "0"; // theta
          i++;
        } else if (next === "I" && (s[i + 2] === "O" || s[i + 2] === "A")) {
          res += "X";
          i += 2;
        } else if (next !== "C") {
          res += "T";
        }
        break;
      case "V":
        res += "F";
        break;
      case "W":
      case "Y":
        if ("AEIOU".includes(next)) res += c;
        break;
      case "Z":
        res += "S";
        break;
      default:
        if ("FJLMNR".includes(c)) {
          res += c;
        } else if (i === 0 && "AEIOU".includes(c)) {
          res += c;
        }
        break;
    }
  }

  return res.slice(0, 8);
}

/**
 * Smart phonetic vocabulary correction for interview and career terms
 */
const COMMON_RECOGNITION_CORRECTIONS: Array<[RegExp, string]> = [
  [/\bmy\s+sequel\b/gi, "mysql"],
  [/\bpost\s+gress?\b/gi, "postgresql"],
  [/\btype\s+script\b/gi, "typescript"],
  [/\bjava\s+script\b/gi, "javascript"],
  [/\bnode\s+j\s*s\b/gi, "nodejs"],
  [/\bnext\s+j\s*s\b/gi, "nextjs"],
  [/\breact\s+j\s*s\b/gi, "reactjs"],
  [/\bview\s+j\s*s\b/gi, "vuejs"],
  [/\bgit\s+hub\b/gi, "github"],
  [/\bgit\s+lab\b/gi, "gitlab"],
  [/\bfront\s+end\b/gi, "frontend"],
  [/\bback\s+end\b/gi, "backend"],
  [/\bfull\s+stack\b/gi, "fullstack"],
  [/\brest\s+a\s*p\s*i\b/gi, "rest api"],
  [/\bstar\s+method\b/gi, "star method"],
  [/\bdoc\s*ker\b/gi, "docker"],
  [/\bkuber\s*net(?:ies|ees|is)?\b/gi, "kubernetes"],
  [/\bci\s+cd\b/gi, "ci/cd"],
];

export function applySmartDomainCorrections(text: string): string {
  let corrected = text;
  for (const [re, rep] of COMMON_RECOGNITION_CORRECTIONS) {
    corrected = corrected.replace(re, rep);
  }
  return corrected;
}

/**
 * Evaluates whether a spoken utterance matches a single vocabulary target word,
 * with accent tolerance, phonetic matching, and token isolation.
 */
export function evaluatePhoneticMatch(
  targetWord: string,
  spokenText: string
): PhoneticMatchResult {
  const cleanTarget = cleanWord(targetWord);
  const targetSoundex = soundex(cleanTarget);
  const targetMetaphone = metaphone(cleanTarget);

  const correctedText = applySmartDomainCorrections(spokenText);
  const spokenTokens = tokenizeText(correctedText);

  if (!cleanTarget) {
    return {
      matched: false,
      score: 0,
      targetWord,
      bestSpokenWord: "",
      phoneticTarget: "",
      phoneticSpoken: "",
      feedback: "No target word provided.",
    };
  }

  if (spokenTokens.length === 0) {
    return {
      matched: false,
      score: 0,
      targetWord: cleanTarget,
      bestSpokenWord: "",
      phoneticTarget: targetMetaphone,
      phoneticSpoken: "",
      feedback: "No speech recognized. Please speak clearly into the microphone.",
    };
  }

  let bestScore = 0;
  let bestToken = spokenTokens[0];

  for (const token of spokenTokens) {
    // 1. Exact string match
    if (token === cleanTarget) {
      bestScore = 100;
      bestToken = token;
      break;
    }

    // 2. Phonetic Metaphone match
    const tokenMetaphone = metaphone(token);
    const tokenSoundex = soundex(token);
    const ratio = levenshteinRatio(cleanTarget, token);

    let tokenScore = Math.round(ratio * 100);

    // Phonetic boost for accent variations
    if (tokenMetaphone === targetMetaphone && targetMetaphone.length > 0) {
      tokenScore = Math.max(tokenScore, 92);
    } else if (tokenSoundex === targetSoundex && tokenSoundex !== "0000") {
      tokenScore = Math.max(tokenScore, 85);
    } else {
      const phoneticRatio = levenshteinRatio(targetMetaphone, tokenMetaphone);
      if (phoneticRatio >= 0.75) {
        tokenScore = Math.max(tokenScore, Math.round(75 + phoneticRatio * 20));
      }
    }

    // Substring root match (e.g. target "articulate" vs spoken "articulated" or "articulating")
    if (
      (cleanTarget.length >= 5 && token.startsWith(cleanTarget.slice(0, 5))) ||
      (token.length >= 5 && cleanTarget.startsWith(token.slice(0, 5)))
    ) {
      tokenScore = Math.max(tokenScore, 82);
    }

    if (tokenScore > bestScore) {
      bestScore = tokenScore;
      bestToken = token;
    }
  }

  const matched = bestScore >= 80;

  let feedback = "";
  if (matched) {
    feedback = bestScore === 100
      ? "Perfect pronunciation!"
      : "Great pronunciation! Very clear articulation.";
  } else if (bestScore >= 60) {
    feedback = `Close attempt (${bestScore}%). Emphasize all syllables of “${cleanTarget}”.`;
  } else {
    feedback = `Try listening to the audio again and repeat slowly.`;
  }

  return {
    matched,
    score: bestScore,
    targetWord: cleanTarget,
    bestSpokenWord: bestToken,
    phoneticTarget: targetMetaphone,
    phoneticSpoken: metaphone(bestToken),
    feedback,
  };
}

/**
 * Evaluates a multi-word phrase (for Speed Drill and full sentences).
 */
export function evaluatePhrasePronunciation(
  targetPhrase: string,
  spokenText: string
): PhraseEvaluationResult {
  const targetTokens = tokenizeText(targetPhrase);
  const correctedSpoken = applySmartDomainCorrections(spokenText);
  const spokenTokens = tokenizeText(correctedSpoken);

  if (targetTokens.length === 0) {
    return {
      accuracy: 0,
      grade: "Needs Practice",
      tokens: [],
      correctWords: 0,
      totalWords: 0,
      spokenText,
    };
  }

  let matchedWords = 0;
  const tokenMatches: PhraseTokenMatch[] = [];
  let spokenIndex = 0;

  for (let i = 0; i < targetTokens.length; i++) {
    const target = targetTokens[i];
    let bestMatchIndex = -1;
    let bestScore = 0;

    // Search within a window around the current spoken position
    const searchStart = Math.max(0, spokenIndex - 1);
    const searchEnd = Math.min(spokenTokens.length, spokenIndex + 4);

    for (let j = searchStart; j < searchEnd; j++) {
      const candidate = spokenTokens[j];
      const match = evaluatePhoneticMatch(target, candidate);
      if (match.score > bestScore) {
        bestScore = match.score;
        bestMatchIndex = j;
      }
    }

    const isMatch = bestScore >= 78;
    if (isMatch) {
      matchedWords++;
      if (bestMatchIndex >= 0) {
        spokenIndex = bestMatchIndex + 1;
      }
    }

    tokenMatches.push({
      target,
      spoken: bestMatchIndex >= 0 ? spokenTokens[bestMatchIndex] : undefined,
      matched: isMatch,
      score: bestScore,
    });
  }

  const accuracy = Math.round((matchedWords / targetTokens.length) * 100);
  let grade: PhraseEvaluationResult["grade"] = "Needs Practice";

  if (accuracy >= 90) grade = "Excellent";
  else if (accuracy >= 80) grade = "Good";
  else if (accuracy >= 60) grade = "Developing";

  return {
    accuracy,
    grade,
    tokens: tokenMatches,
    correctWords: matchedWords,
    totalWords: targetTokens.length,
    spokenText,
  };
}

