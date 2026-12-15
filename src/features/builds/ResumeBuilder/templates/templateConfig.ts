"use client";
/**
 * Template registry - only the 30 legacy designs (s30-01..s30-30) ship.
 * The removed Studio template configs were deleted; ids stored on existing
 * resumes map to their nearest legacy design so nothing breaks.
 */
import { LEGACY30_IDS, LEGACY30_SECTION_TITLES } from '@/features/builds/ResumeBuilder/templates/legacy30Config';

export const TEMPLATE_IDS = LEGACY30_IDS;

/** Removed Studio ids (still stored on older resumes) → nearest legacy design. */
export const TEMPLATE_ALIASES: Record<string, string> = {
  modern: 's30-03',
  minimal: 's30-13',
  professional: 's30-01',
  executive: 's30-14',
  creative: 's30-29',
  'ats-optimized': 's30-13',
  'classic-professional': 's30-27',
  'modern-minimal': 's30-03',
  'tech-developer': 's30-13',
  'graduate-fresher': 's30-21',
  'executive-professional': 's30-14',
  'two-column-pro': 's30-03',
  'project-focused': 's30-08',
  'academic-research': 's30-27',
  'creative-professional': 's30-06',
  'ats-pure': 's30-13',
  'ats-classic-chloe': 's30-01',
  'modern-split-ava': 's30-02',
  'pro-split-leroy': 's30-10',
  'retail-split-paisley': 's30-02',
  'teal-rail-charlotte': 's30-05',
  'lab-bold-zoe': 's30-06',
  'navy-banner-aiden': 's30-07',
  'it-split-zoey': 's30-08',
  'exec-teal-andrew': 's30-11',
  'photo-modern-andrew': 's30-10',
};

export function resolveTemplateId(id?: string | null): string {
  const key = id ?? '';
  if ((LEGACY30_IDS as readonly string[]).includes(key)) return key;
  return TEMPLATE_ALIASES[key] || 's30-03';
}

export const SECTION_TITLES: Record<string, string> = LEGACY30_SECTION_TITLES;
