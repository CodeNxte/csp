"use client";
/**
 * Minimal rich-text sanitizer for user-formatted resume fields.
 * The Word-like editor persists inline formatting (bold/italic/underline/
 * links/lists) as HTML; this allow-lists structural inline tags and strips
 * everything else (scripts, styles, attributes except safe hrefs).
 */

const ALLOWED = new Set(['b', 'strong', 'i', 'em', 'u', 'a', 'ul', 'ol', 'li', 'br', 'p']);

function cleanHref(href: string): string | null {
  const v = href.trim();
  if (/^(https?:|mailto:|tel:)/i.test(v)) return v;
  if (/^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v)) return `https://${v}`;
  return null;
}

/** Strip disallowed tags/attributes, keep text. Safe to inject via innerHTML. */
export function sanitizeResumeHtml(html: string): string {
  const input = String(html || '');
  if (!input) return '';
  // Drop script/style blocks entirely.
  let out = input.replace(/<(script|style)[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  out = out.replace(/<!--[\s\S]*?-->/g, '');
  out = out.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (m, tag: string, attrs: string) => {
    const t = tag.toLowerCase();
    const closing = m.startsWith('</');
    if (!ALLOWED.has(t)) return '';
    if (closing) return `</${t}>`;
    if (t === 'br') return '<br>';
    if (t === 'a') {
      const href = /href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attrs || '');
      const safe = href ? cleanHref(href[1] || href[2] || href[3] || '') : null;
      return safe ? `<a href="${safe}">` : '<a>';
    }
    return `<${t}>`;
  });
  return out.trim();
}

/** Plain-text view of rich HTML (bullets editing, exports, ATS). */
export function htmlToText(html: string): string {
  return String(html || '')
    .replace(/<(br|p|li|ul|ol)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean)
    .join('\n');
}

export function splitLines(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => String(x || '').trim()).filter(Boolean);
  if (typeof v === 'string') {
    if (/<(li|ul|ol|p|br)[^>]*>/i.test(v)) {
      const parts = v
        .replace(/<\/(li|p)>/gi, '\n')
        .replace(/<(br)[^>]*>/gi, '\n')
        .split('\n')
        .map((s) => sanitizeResumeHtml(s).replace(/^(<[^>]+>)+|(<[^>]+>)+$/g, '').trim())
        .filter(Boolean);
      if (parts.length) return parts;
    }
    return v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

/** Render sanitized user HTML (no escaping - content is allow-listed above). */
export default function SafeHtml({ html, as: Tag = 'span', className }: { html: string; as?: 'span' | 'div' | 'p' | 'li'; className?: string }) {
  const clean = sanitizeResumeHtml(html);
  if (!clean) return null;
  return <Tag className={className} dangerouslySetInnerHTML={{ __html: clean }} />;
}
