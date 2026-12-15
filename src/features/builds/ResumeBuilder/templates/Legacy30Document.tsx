"use client";
import Image from 'next/image';
import './legacy30.css';
import { getLegacy30Template, LEGACY30_SECTION_TITLES, legacy30OrderedKeys, type Legacy30Layout, type Legacy30Template } from '@/features/builds/ResumeBuilder/templates/legacy30Config';
import type { ResumeFormatting } from '@/features/builds/ResumeBuilder/formatting';
import SafeHtml, { sanitizeResumeHtml } from '@/features/builds/ResumeBuilder/safeHtml';

/**
 * Legacy-30 document renderer - React port of the original static
 * single-file renderer (entry/items/sec/draw). Same DOM order (header,
 * main column, side column) and same class names so the ported CSS stays
 * 1:1 with the source designs. Reads the canonical ResumeContent model,
 * so one data model renders all 30 templates.
 */

type AnyRec = Record<string, unknown>;

function esc(s: unknown): string {
  return String(s ?? '');
}

function fmtDate(v: unknown): string {
  const s = String(v || '').trim();
  if (!s) return '';
  const m = s.match(/^(\d{4})-(\d{2})(?:-\d{2})?$/);
  if (m) return `${m[2]}/${m[1]}`;
  return s;
}

function rangeStr(start: unknown, end: unknown, current?: boolean): string {
  const s = fmtDate(start);
  const e = current ? 'Present' : fmtDate(end);
  return [s, e].filter(Boolean).join(' - ');
}

function skillFlat(skills: unknown): string[] {
  if (!Array.isArray(skills)) return [];
  const out: string[] = [];
  for (const g of skills) {
    if (typeof g === 'string') {
      if (g.trim()) out.push(g.trim());
      continue;
    }
    if (g && typeof g === 'object') {
      const raw: unknown = (g as { items?: unknown }).items;
      if (Array.isArray(raw)) {
        for (const i of raw) if (String(i || '').trim()) out.push(String(i).trim());
      } else if (typeof raw === 'string') {
        if (raw.trim()) out.push(raw.trim());
      }
    }
  }
  return [...new Set(out)];
}

function bulletsOf(v: unknown): string[] {
  if (Array.isArray(v)) return v.map((x) => String(x || '').trim()).filter(Boolean);
  if (typeof v === 'string') return v.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  return [];
}

function levelDots(level: unknown): number {
  const s = String(level || '').toLowerCase();
  if (/native|fluent/.test(s)) return 5;
  if (/professional|advanced|proficient|full/.test(s)) return 4;
  if (/intermediate|moderate/.test(s)) return 3;
  if (/beginner|basic|elementary|limited/.test(s)) return 2;
  return 4;
}

function Entry({ t, o, d, l, desc, list }: { t: string; o?: string; d?: string; l?: string; desc?: string; list?: string[] }) {
  if (!t && !o && !d && !l && !desc && (!list || !list.length)) return null;
  return (
    <article className="entry">
      {!!t && <h3 className="e-t">{esc(t)}</h3>}
      {!!o && <div className="e-o">{esc(o)}</div>}
      {!!d && <div className="e-d">{esc(d)}</div>}
      {!!l && <div className="e-l">{esc(l)}</div>}
      {(desc || (list && list.length > 0)) && (
        <div className="e-b">
          {!!desc && <p><SafeHtml html={desc} /></p>}
          {!!list && list.length > 0 && (
            <ul>{list.map((x, i) => <li key={i}><SafeHtml html={x} /></li>)}</ul>
          )}
        </div>
      )}
    </article>
  );
}

function Items({ items }: { items: Array<{ title: string; text?: string }> }) {
  if (!items.length) return null;
  return (
    <div className="items">
      {items.map((it, i) => (
        <div className="item" key={i}>
          <div className="item-t">{esc(it.title)}</div>
          {!!it.text && <div className="item-x">{esc(it.text)}</div>}
        </div>
      ))}
    </div>
  );
}

function sectionBody(key: string, c: AnyRec): React.ReactNode {
  switch (key) {
    case 'summary':
      return sanitizeResumeHtml(String(c.summary || '')) ? <p><SafeHtml html={String(c.summary)} /></p> : null;
    case 'skills': {
      const items = skillFlat(c.skills);
      if (!items.length) return null;
      return <ul className="skills">{items.map((s, i) => <li key={i}>{esc(s)}</li>)}</ul>;
    }
    case 'experience':
      return (
        <>
          {((c.experience as AnyRec[]) || []).map((x: AnyRec, i: number) => (
            <Entry
              key={String(x.id || i)}
              t={String(x.title || x.role || '')}
              o={String(x.company || '')}
              d={rangeStr(x.startDate || x.start, x.endDate || x.end, !!x.current)}
              l={String(x.location || '')}
              desc={typeof x.description === 'string' ? x.description : ''}
              list={bulletsOf(x.bullets)}
            />
          ))}
        </>
      );
    case 'projects':
      return (
        <>
          {((c.projects as AnyRec[]) || []).map((p: AnyRec, i: number) => (
            <Entry
              key={String(p.id || i)}
              t={String(p.name || p.title || '')}
              o={[p.tech, p.link].filter(Boolean).map(String).join('  |  ')}
              d={rangeStr(p.startDate || p.start, p.endDate || p.end, false)}
              desc={typeof p.description === 'string' ? p.description : ''}
              list={bulletsOf(p.bullets)}
            />
          ))}
        </>
      );
    case 'education':
      return (
        <>
          {((c.education as AnyRec[]) || []).map((e: AnyRec, i: number) => (
            <Entry
              key={String(e.id || i)}
              t={[e.degree, e.field].filter(Boolean).map(String).join(', ')}
              o={String(e.school || e.institution || '')}
              d={rangeStr(e.start || '', e.gradYear || e.year || e.end || '', false)}
              l={String(e.location || '')}
              list={[e.gpa ? `GPA ${e.gpa}` : '', ...(Array.isArray(e.details) ? e.details.map(String) : [])].filter(Boolean)}
            />
          ))}
        </>
      );
    case 'certifications': {
      const list = ((c.certifications as AnyRec[]) || []).map((x: AnyRec) => ({
        title: String(x.name || x.title || ''),
        text: [x.issuer, x.year].filter(Boolean).map(String).join(' - '),
      })).filter((x) => x.title || x.text);
      return <Items items={list} />;
    }
    case 'achievements':
    case 'strengths':
    case 'awards': {
      const list = ((c[key] as AnyRec[]) || []).map((x: AnyRec) => {
        if (typeof x === 'string') return { title: x, text: '' };
        return {
          title: String(x.title || x.name || x.role || ''),
          text: String(x.description || x.text || [x.issuer, x.year].filter(Boolean).join(' - ') || ''),
        };
      }).filter((x) => x.title || x.text);
      return <Items items={list} />;
    }
    case 'languages': {
      const list = ((c.languages as AnyRec[]) || []).map((l: AnyRec) => {
        if (typeof l === 'string') return { name: l, level: '', dots: 4 };
        return { name: String(l.name || ''), level: String(l.level || ''), dots: typeof l.dots === 'number' ? l.dots : levelDots(l.level) };
      }).filter((x) => x.name);
      if (!list.length) return null;
      return (
        <>
          {list.map((l, i) => (
            <div className="lang" key={i}>
              <b>{esc(l.name)}</b>
              <span>{esc(l.level)}</span>
              <span className="dots" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((n) => <i key={n} className={`dot${n <= l.dots ? ' on' : ''}`} />)}
              </span>
            </div>
          ))}
        </>
      );
    }
    case 'interests': {
      const arr = Array.isArray(c.interests) ? (c.interests as unknown[]).map(String).filter(Boolean) : [];
      return arr.length ? <p>{esc(arr.join(', '))}</p> : null;
    }
    default: {
      const custom = ((c.customSections as Array<{ id?: string; title?: string; content?: string }>) || []).find((x) => x.id === key);
      return custom?.content?.trim() ? <p><SafeHtml html={custom.content} /></p> : null;
    }
  }
}

function titleFor(content: AnyRec, key: string): string {
  const custom = ((content.customSections as Array<{ id?: string; title?: string }>) || []).find((x) => x.id === key);
  if (custom?.title) return custom.title;
  return LEGACY30_SECTION_TITLES[key] || key;
}

const LEGACY30_LAYOUTS: Legacy30Layout[] = ['single', 'two', 'sideL', 'sideR'];

const asTemplateString = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined);
const asTemplateBool = (v: unknown): boolean | undefined => (typeof v === 'boolean' ? v : undefined);
const asTemplateList = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => String(x)).filter(Boolean) : []);

/**
 * Coerce a resolved template definition (the DB/built-in shape that is
 * validated + clamped on write) into the internal Legacy30Template the
 * renderer consumes, so ONE renderer draws both DB-authored and built-in
 * designs. Missing/unknown fields fall back to the code definition of the
 * same id (or the built-in s30-03 fallback) so a malformed edit can never
 * crash a render.
 */
function coerceDefToTemplate(def: Record<string, unknown>): Legacy30Template {
  const base = getLegacy30Template(asTemplateString(def.id));
  const a = asTemplateList(def.a);
  const v = def.v && typeof def.v === 'object' && !Array.isArray(def.v)
    ? Object.fromEntries(
        Object.entries(def.v as Record<string, unknown>)
          .filter(([k, x]) => k.startsWith('--') && (typeof x === 'string' || typeof x === 'number'))
          .map(([k, x]): [string, string] => [k, String(x)]),
      )
    : undefined;
  return {
    id: asTemplateString(def.id) ?? base.id,
    name: asTemplateString(def.name) ?? base.name,
    short: asTemplateString(def.short) ?? base.short,
    layout: LEGACY30_LAYOUTS.includes(def.layout as Legacy30Layout) ? (def.layout as Legacy30Layout) : base.layout,
    ctr: asTemplateBool(def.ctr),
    entry: asTemplateString(def.entry) as Legacy30Template['entry'],
    skills: asTemplateString(def.skills) as Legacy30Template['skills'],
    cols3: asTemplateBool(def.cols3),
    mk: asTemplateString(def.mk) as Legacy30Template['mk'],
    sep: asTemplateBool(def.sep),
    photo: asTemplateBool(def.photo),
    band: asTemplateBool(def.band),
    hs: asTemplateString(def.hs) as Legacy30Template['hs'],
    topbar: asTemplateBool(def.topbar),
    hbox: asTemplateBool(def.hbox),
    swap: asTemplateBool(def.swap),
    light: asTemplateBool(def.light),
    a: a.length ? a : base.a,
    b: Array.isArray(def.b) ? asTemplateList(def.b) : undefined,
    v,
    category: asTemplateString(def.category) ?? base.category,
    atsLevel: (asTemplateString(def.atsLevel) as Legacy30Template['atsLevel']) ?? base.atsLevel,
    color: asTemplateString(def.color) ?? base.color,
    description: asTemplateString(def.description) ?? base.description,
  };
}

/**
 * Resolve the single template object the renderer draws from. When a resolved
 * definition (DB-authored, or the registered built-in) is supplied it drives
 * every internal use; otherwise the id path is unchanged, so existing callers
 * that pass no definition render byte-for-byte as before.
 */
function resolveTemplate(template: string | undefined, templateDef?: Record<string, unknown> | null): Legacy30Template {
  if (templateDef && typeof templateDef === 'object' && typeof templateDef.layout === 'string') {
    return coerceDefToTemplate(templateDef);
  }
  return getLegacy30Template(template);
}

export interface Legacy30DocumentProps {
  content?: Record<string, unknown>;
  template?: string;
  accent?: string;
  formatting?: ResumeFormatting | null;
  /** Resolved definition to render (DB-authored or built-in); null/undefined renders the code template. */
  templateDef?: Record<string, unknown> | null;
}

export default function Legacy30Document({ content = {}, template, accent, formatting, templateDef }: Legacy30DocumentProps) {
  const t = resolveTemplate(template, templateDef);
  const c = content as AnyRec;
  const personal = (c.personal && typeof c.personal === 'object' ? c.personal : {}) as AnyRec;
  const usePhoto = !!(t.photo && personal.photoUrl);
  const links: Array<{ label: string; url: string }> = [];
  for (const [k, label] of [['linkedin', 'LinkedIn'], ['github', 'GitHub'], ['website', 'Website']] as Array<[string, string]>) {
    const v = String(personal[k] || '').trim();
    if (v) links.push({ label: v, url: v });
    void label;
  }
  const cls = ['l30-doc', `L-${t.layout}`, t.band && 'band', usePhoto && 'has-photo', t.entry, t.skills, t.mk, t.sep && 'sep', t.ctr && 'ctr', t.cols3 && 'cols3', t.hs, t.topbar && 'topbar', t.hbox && 'hbox', t.swap && 'swap', t.light && 'sd-light'].filter(Boolean).join(' ');
  const vars: Record<string, string> = { ...(t.v || {}) };
  // Typeface always matches the application (Playpen Sans) - template
  // tokens only control color, size, weight, rules and spacing.
  vars['--font'] = "var(--font-playpen-sans), 'Playpen Sans', Arial, Helvetica, sans-serif";
  if (accent && /^#[0-9a-fA-F]{3,8}$/.test(accent)) {
    vars['--accent'] = accent;
    vars['--org'] = accent;
  }
  // Editor formatting lives apart from template design tokens and only
  // adjusts type metrics - never the template's own layout.
  const fmt = formatting || {};
  const fmtStyle: React.CSSProperties = {};
  if (typeof fmt.fontSize === 'number') fmtStyle.fontSize = `${fmt.fontSize}pt`;
  if (typeof fmt.lineHeight === 'number') fmtStyle.lineHeight = fmt.lineHeight;
  if (fmt.align) fmtStyle.textAlign = fmt.align;
  const sectionGap = typeof fmt.sectionGap === 'number' ? `${fmt.sectionGap}px` : undefined;

  const contact = [
    personal.phone ? String(personal.phone) : '',
    personal.email ? String(personal.email) : '',
    ...links.map((l) => l.label),
    personal.location ? String(personal.location) : '',
  ].filter(Boolean);

  const keys = legacy30OrderedKeys(c, t.id);
  const inRail = (k: string): boolean => !!t.b && t.b.includes(k);
  const col = (list: string[] | undefined): React.ReactNode =>
    (list || []).filter((k) => keys.includes(k)).map((k) => {
      const body = sectionBody(k, c);
      if (!body) return null;
      return (
        <section className={`sec s-${k}`} key={k} style={sectionGap ? { marginBottom: sectionGap } : undefined}>
          <h2>{esc(titleFor(c, k))}</h2>
          {body}
        </section>
      );
    });

  let body: React.ReactNode;
  if (t.layout === 'single') {
    body = (
      <>
        <header className="head">
          <h1>{esc(personal.fullName || 'Your Name')}</h1>
          {!!personal.jobTitle && <div className="headline">{esc(String(personal.jobTitle))}</div>}
          <ul className="contact">{contact.map((x, i) => <li key={i}>{esc(x)}</li>)}</ul>
        </header>
        {col(t.a)}
        {/* Stored extras (custom sections) never dropped. */}
        {col(keys.filter((k) => !t.a.includes(k) && !(t.b || []).includes(k)))}
      </>
    );
  } else if (t.layout === 'two') {
    body = (
      <>
        <header className="head">
          <h1>{esc(personal.fullName || 'Your Name')}</h1>
          {!!personal.jobTitle && <div className="headline">{esc(String(personal.jobTitle))}</div>}
          <ul className="contact">{contact.map((x, i) => <li key={i}>{esc(x)}</li>)}</ul>
        </header>
        <div className="left">{col(t.a)}</div>
        <aside className="right">{col(t.b)}</aside>
      </>
    );
  } else {
    body = (
      <>
        <header className="head">
          <h1>{esc(personal.fullName || 'Your Name')}</h1>
          {!!personal.jobTitle && <div className="headline">{esc(String(personal.jobTitle))}</div>}
          <ul className="contact">{contact.map((x, i) => <li key={i}>{esc(x)}</li>)}</ul>
        </header>
        <main className="main">{col(t.a)}</main>
        <aside className="side">{col(t.b)}</aside>
      </>
    );
  }
  void inRail;

  return (
    <div className={cls} style={{ ...vars, ...fmtStyle } as React.CSSProperties}>
      {usePhoto ? <Image className="photo" src={String(personal.photoUrl)} alt="" aria-hidden="true" unoptimized width={160} height={160} /> : null}
      {body}
    </div>
  );
}
