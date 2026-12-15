/** Resume domain types (list rows, ATS scoring and AI actions). */

import type { ISODateString } from "./common";

// ─── Resume ──────────────────────────────────────────────────────────────────

export interface ResumeItem {
  id: number;
  title?: string;
  versionLabel?: string | null;
  updatedAt?: ISODateString;
  [key: string]: unknown;
}

/** Result of an ATS scoring run. */
export interface AtsReport {
  score?: number;
  breakdown?: Record<string, number>;
  suggestions?: string[];
  [key: string]: unknown;
}

/** An AI field-level action result - never auto-applied. */
export interface ResumeAiActionResult {
  suggestion: string;
  changes: unknown[];
  engine: string;
}

/** Payload for the 8 field-level AI actions. */
export interface ResumeAiActionInput {
  action: string;
  fieldPath: string;
  currentText?: string;
  jobDescription?: string;
}

export interface ResumeDuplicateInput {
  title?: string;
  versionLabel?: string;
  jobDescription?: string;
}

/** Query params shared by the resume download endpoints. */
export interface ResumeDownloadParams {
  template?: string;
  [key: string]: string | number | boolean | null | undefined;
}
