"use client";
/**
 * Editor formatting model - deliberately separate from Resume Data
 * (content) and Template (layout/design). Stores only user-specific
 * document metrics: type size, alignment, line/paragraph/section spacing.
 * Templates keep full control of colors, fonts-in-spirit, and layout;
 * formatting only tunes readability metrics and survives template switches.
 */

export type DocAlign = 'left' | 'center' | 'justify';

export interface ResumeFormatting {
  /** Base type size in pt. */
  fontSize?: number;
  /** Line spacing multiplier (Word-style 1.0–2.0). */
  lineHeight?: number;
  /** Extra space between paragraphs in px. */
  paragraphGap?: number;
  /** Extra space between sections in px. */
  sectionGap?: number;
  /** Body text alignment. */
  align?: DocAlign;
}

export const DEFAULT_FORMATTING: Required<ResumeFormatting> = {
  fontSize: 10,
  lineHeight: 1.4,
  paragraphGap: 3,
  sectionGap: 15,
  align: 'left',
};

const KEY = 'resume-formatting';

export function normalizeFormatting(raw: unknown): ResumeFormatting {
  const r = (raw && typeof raw === 'object' ? raw : {}) as ResumeFormatting;
  const num = (v: unknown, min: number, max: number, fb: number): number => {
    const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
    return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb;
  };
  const align: DocAlign = r.align === 'center' || r.align === 'justify' ? r.align : 'left';
  return {
    fontSize: num(r.fontSize, 8, 14, DEFAULT_FORMATTING.fontSize),
    lineHeight: num(r.lineHeight, 1, 2, DEFAULT_FORMATTING.lineHeight),
    paragraphGap: num(r.paragraphGap, 0, 16, DEFAULT_FORMATTING.paragraphGap),
    sectionGap: num(r.sectionGap, 4, 40, DEFAULT_FORMATTING.sectionGap),
    align,
  };
}

/** Read formatting stored inside resume content (`content.formatting`). */
export function formattingFromContent(content: Record<string, unknown> = {}): ResumeFormatting {
  return normalizeFormatting((content as { formatting?: unknown }).formatting);
}

export function loadFormatting(): ResumeFormatting {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return normalizeFormatting(JSON.parse(raw));
  } catch { /* noop */ }
  return { ...DEFAULT_FORMATTING };
}

export function saveFormatting(f: ResumeFormatting): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(normalizeFormatting(f)));
  } catch { /* noop */ }
}
