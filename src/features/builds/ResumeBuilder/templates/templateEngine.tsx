"use client";
import Legacy30Document from '@/features/builds/ResumeBuilder/templates/Legacy30Document';
import type { ResumeFormatting } from '@/features/builds/ResumeBuilder/formatting';
import type { ResumeContent } from '@/features/builds/ResumeBuilder/contentModel';

/**
 * ResumeDocument - the single resume renderer. Only the 30 legacy
 * single-file designs ship (s30-01..s30-30); this module stays as a thin
 * shim so existing imports keep working unchanged.
 */

/** Props for the single resume-document renderer. */
export interface ResumeDocumentProps {
  content?: ResumeContent;
  template?: string;
  /** Overrides the template's accent colour. */
  accent?: string;
  /** User formatting metrics (type size, spacing, alignment). */
  formatting?: ResumeFormatting | null;
  /** Resolved template definition (DB-authored or built-in); falls back to the code template when absent. */
  templateDef?: Record<string, unknown> | null;
}

export default function ResumeDocument({ content = {}, template = 's30-03', accent, formatting, templateDef }: ResumeDocumentProps) {
  return <Legacy30Document content={content} template={template} accent={accent} formatting={formatting} templateDef={templateDef} />;
}
