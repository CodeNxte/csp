"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import ResumeDocument from '@/features/builds/ResumeBuilder/templates/templateEngine';
import { resolveTemplateId } from '@/features/builds/ResumeBuilder/templates/templateConfig';
import type { ResumeFormatting } from '@/features/builds/ResumeBuilder/formatting';
import type { ResumeContent } from '@/features/builds/ResumeBuilder/contentModel';

/**
 * ResumePagePreview - the shared Word-style page preview.
 *
 * Renders one realistic A4-proportioned page per page of content (measured
 * after paint, so overflow flows onto following pages exactly like a printed
 * document). Used by the builder preview and by the admin Resume Template
 * Designer, so both surfaces show the same layout the export produces.
 *
 * The page frame geometry (794px wide at 96dpi, 32px inner padding) matches
 * the document the export uses, so what is measured here is what prints.
 */

const BASE_PAGE_WIDTH = 794;
const PAGE_RATIO = 297 / 210;
const PAGE_PADDING = 32; // px per side, mirrors the exported page padding

export interface ResumePagePreviewProps {
  content?: ResumeContent;
  template?: string;
  accent?: string;
  formatting?: ResumeFormatting | null;
  templateDef?: Record<string, unknown> | null;
  /** Initial zoom percentage (50–150). */
  defaultZoom?: number;
  /** Show the zoom / page controls above the pages. */
  showControls?: boolean;
  /** Extra controls rendered at the end of the control row (e.g. Print). */
  actions?: ReactNode;
  className?: string;
  /** Extra class on each page frame (e.g. print styling). */
  pageClassName?: string;
}

export default function ResumePagePreview({
  content = {},
  template,
  accent,
  formatting,
  templateDef,
  defaultZoom = 100,
  showControls = true,
  actions,
  className,
  pageClassName,
}: ResumePagePreviewProps) {
  const [zoom, setZoom] = useState(defaultZoom);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const measurerRef = useRef<HTMLDivElement | null>(null);

  const pageWidth = Math.round(BASE_PAGE_WIDTH * (zoom / 100));
  const pageHeight = Math.round(pageWidth * PAGE_RATIO);
  const band = pageHeight - PAGE_PADDING * 2;
  const templateId = resolveTemplateId(template);

  // Re-measure the rendered document and derive the page count. Runs after
  // every content/design/formatting/zoom change so preview and export stay in
  // sync without the caller passing anything else.
  useEffect(() => {
    const measure = () => {
      const el = measurerRef.current;
      if (!el) return;
      const contentH = el.scrollHeight || 0;
      setPages((prev) => {
        const next = contentH > 0 && band > 0 ? Math.max(1, Math.ceil(contentH / band)) : 1;
        return next === prev ? prev : next;
      });
    };
    const t = setTimeout(measure, 60);
    return () => clearTimeout(t);
  }, [content, templateId, accent, formatting, templateDef, band]);

  // Keep the selected page valid when the document shrinks: the derived page
  // clamps instead of an effect writing state back.
  const currentPage = Math.min(Math.max(1, page), pages);

  const measurer = useMemo(
    () => (
      <div aria-hidden className="pointer-events-none absolute invisible overflow-hidden" style={{ width: pageWidth }}>
        <div ref={measurerRef}>
          <ResumeDocument content={content} template={templateId} accent={accent} formatting={formatting} templateDef={templateDef} />
        </div>
      </div>
    ),
    [content, templateId, accent, formatting, templateDef, pageWidth],
  );

  return (
    <div className={cn('space-y-3', className)}>
      {showControls && (
        <div className="flex flex-wrap items-center gap-2 rounded-full border border-indigo-100/80 bg-white/85 backdrop-blur-md px-3.5 py-1.5 shadow-xs">
          <div className="flex items-center gap-1">
            <Button size="xs" variant="ghost" icon={ZoomOut} onClick={() => setZoom((z) => Math.max(50, z - 10))} aria-label="Zoom out" />
            <span className="w-12 text-center text-xs font-semibold text-[#475569] tabular-nums">{zoom}%</span>
            <Button size="xs" variant="ghost" icon={ZoomIn} onClick={() => setZoom((z) => Math.min(150, z + 10))} aria-label="Zoom in" />
          </div>
          {pages > 1 && (
            <div className="flex items-center gap-1 border-l border-indigo-100 pl-2">
              <Button size="xs" variant="ghost" icon={ChevronLeft} disabled={currentPage <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} aria-label="Previous page" />
              <span className="text-xs font-semibold text-[#475569] tabular-nums">Page {currentPage} / {pages}</span>
              <Button size="xs" variant="ghost" icon={ChevronRight} disabled={currentPage >= pages} onClick={() => setPage((p) => Math.min(pages, p + 1))} aria-label="Next page" />
            </div>
          )}
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-600">
            {pages} page{pages === 1 ? '' : 's'} · A4
          </span>
          {actions ? <div className="ml-auto flex items-center gap-2">{actions}</div> : null}
        </div>
      )}

      <div className="flex flex-col items-center gap-4">
        {Array.from({ length: pages }, (_, i) => (
          <div
            key={i}
            className={cn('bg-white shadow-elevated rounded-sm', pageClassName)}
            style={{ width: pageWidth, height: pageHeight }}
            aria-label={`Page ${i + 1}`}
          >
            <div className="h-full overflow-hidden" style={{ padding: PAGE_PADDING }}>
              <div style={{ transform: `translateY(${-i * band}px)` }}>
                <ResumeDocument content={content} template={templateId} accent={accent} formatting={formatting} templateDef={templateDef} />
              </div>
            </div>
          </div>
        ))}
      </div>
      {measurer}
      <span className="sr-only" aria-live="polite">Preview: {pages} page{pages === 1 ? '' : 's'}</span>
    </div>
  );
}
