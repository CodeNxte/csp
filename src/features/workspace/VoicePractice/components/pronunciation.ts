"use client";
/**
 * Pronunciation scoring - compares what was SAID against the target phrase.
 * Ordered LCS alignment: correct words are target words spoken in order,
 * missed words never appear, extra words were added. All scores are 0-100 integers.
 */

/** Indices into the target/spoken token arrays. */
export type TokenIndex = number;

/** Result of the longest-common-subsequence alignment. */
export interface Alignment {
  /** Per target token: was it matched? */
  targetFlags: boolean[];
  /** Per spoken token: was it matched? */
  spokenUsed: boolean[];
  /** Length of the longest common subsequence. */
  lcs: number;
}

/** A word flagged for focused practice, with the reason why. */
export interface FocusSound {
  word: string;
  label: string;
  tip: string;
}

/** Grade bands, produced by {@link gradeLabel}. */
export type PronunciationGrade = 'Excellent' | 'Good' | 'Developing' | 'Needs Practice';

/**
 * Scoring result. `targetTokens`/`spokenTokens` are only present on the success
 * path - the two early returns omit them, hence optional.
 */
export interface PronunciationScore {
  accuracy: number;
  /** Indices of target words that were spoken. */
  correct: TokenIndex[];
  /** Indices of target words that were never spoken. */
  missed: TokenIndex[];
  /** Indices of spoken words absent from the target. */
  extra: TokenIndex[];
  fillers: number;
  wpm: number;
  grade: PronunciationGrade;
  targetTokens?: string[];
  spokenTokens?: string[];
}

export function normalizeWord(w: string | null | undefined): string {
  return String(w || '').toLowerCase().replace(/[^a-z']/g, '').replace(/^'+|'+$/g, '');
}

export function tokenize(text: string | null | undefined): string[] {
  return String(text || '')
    .split(/\s+/)
    .map(normalizeWord)
    .filter(Boolean);
}

/** Longest-common-subsequence alignment of target vs spoken tokens. */
export function alignWords(targetTokens: string[], spokenTokens: string[]): Alignment {
  const n = targetTokens.length;
  const m = spokenTokens.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = targetTokens[i] === spokenTokens[j]
        ? dp[i + 1][j + 1] + 1
        : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const targetFlags: boolean[] = new Array<boolean>(n).fill(false);
  const spokenUsed: boolean[] = new Array<boolean>(m).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (targetTokens[i] === spokenTokens[j]) {
      targetFlags[i] = true;
      spokenUsed[j] = true;
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }
  return { targetFlags, spokenUsed, lcs: dp[0][0] };
}

const FILLER_RE = /\b(um|uh|er|ah|like|you know|basically|actually)\b/gi;

interface SoundPattern {
  re: RegExp;
  label: string;
  tip: string;
}

const SOUND_PATTERNS: SoundPattern[] = [
  { re: /th/, label: '“th” sound', tip: 'Place the tongue lightly between the teeth - thin, this, thorough.' },
  { re: /(sh|ch)\w*$/, label: '“sh/ch” sound', tip: 'Round the lips and push air steadily - she, each, quarterly.' },
  { re: /^wr|^rh/, label: 'silent-letter start', tip: 'The first letter is silent - write, rhythm, wrong.' },
  { re: /(tion|sion|ture)$/, label: '“-tion” ending', tip: 'Stress the syllable before -tion and finish crisply - communication, pressure.' },
  { re: /v.*w|w.*v/, label: '“v / w” contrast', tip: 'v uses teeth on lip; w rounds the lips - very, well, overview.' },
];

/** Words worth isolating for practice, with the reason why. */
export function focusSounds(words: string[]): FocusSound[] {
  const out: FocusSound[] = [];
  const seen = new Set<string>();
  for (const raw of words) {
    const w = normalizeWord(raw);
    if (!w || seen.has(w)) continue;
    const hit = SOUND_PATTERNS.find((p) => p.re.test(w));
    const long = !hit && w.length >= 10;
    if (hit || long) {
      seen.add(w);
      out.push({
        word: raw,
        label: hit ? hit.label : 'long word',
        tip: hit ? hit.tip : 'Break it into syllables and say each part slowly, then blend.',
      });
    }
    if (out.length >= 5) break;
  }
  return out;
}

export function scorePronunciation(
  targetPhrase: string | null | undefined,
  spokenText: string | null | undefined,
  durationSeconds = 0,
): PronunciationScore {
  const targetTokens = tokenize(targetPhrase);
  const spokenTokens = tokenize(spokenText);
  if (!targetTokens.length) {
    return { accuracy: 0, correct: [], missed: [], extra: [], fillers: 0, wpm: 0, grade: 'Needs Practice' };
  }
  if (!spokenTokens.length) {
    return {
      accuracy: 0,
      correct: [],
      missed: targetTokens.map((_, idx) => idx),
      extra: [],
      fillers: 0,
      wpm: 0,
      grade: 'Needs Practice',
    };
  }
  const { targetFlags, spokenUsed, lcs } = alignWords(targetTokens, spokenTokens);
  const correct: TokenIndex[] = [];
  const missed: TokenIndex[] = [];
  targetTokens.forEach((_, idx) => {
    if (targetFlags[idx]) correct.push(idx);
    else missed.push(idx);
  });
  const extra: TokenIndex[] = [];
  spokenTokens.forEach((_, idx) => {
    if (!spokenUsed[idx]) extra.push(idx);
  });
  const accuracy = Math.round((lcs / targetTokens.length) * 100);
  const fillers = (String(spokenText).match(FILLER_RE) || []).length;
  const minutes = Math.max(Number(durationSeconds) || 0, 1) / 60;
  return {
    accuracy,
    correct,
    missed,
    extra,
    fillers,
    wpm: Math.round(spokenTokens.length / minutes),
    grade: gradeLabel(accuracy),
    targetTokens,
    spokenTokens,
  };
}

const pronunciation = { tokenize, alignWords, focusSounds, gradeLabel, scorePronunciation };

export default pronunciation;


export function gradeLabel(accuracy: number): PronunciationGrade {
  if (accuracy >= 90) return 'Excellent';
  if (accuracy >= 75) return 'Good';
  if (accuracy >= 55) return 'Developing';
  return 'Needs Practice';
}
