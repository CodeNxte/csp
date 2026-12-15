/**
 * Legacy-30 template registry - direct port of the 30 single-file HTML
 * templates (T1..T30) shipped with the original static resume project.
 *
 * Analysis of the original implementations (kept intact, not redesigned):
 * - One shared renderer: header + column sections, DOM order = reading order
 *   (header, main column, side column) so ATS parsers read linearly.
 * - Layouts: `single` (1 col) | `two` (main + rail) | `sideL`/`sideR`
 *   (full-height sidebar). Variants: `band` (full-bleed header band),
 *   `topbar` (accent top rule), `hbox` (boxed header), `swap` (rail left),
 *   `light` (light sidebar instead of dark).
 * - Entry styles: default grid | `m-right` (dates right) | `tl` (timeline).
 * - Skills: `sk-chips` (underlined chips) | `sk-inline` (middle-dot inline).
 * - Item markers: `mk-dot` (icon dots) | `mk-bar` (accent left bar).
 * - Heading styles (`hs-*`): fill | left-bar | short-rule | double | dotted.
 * - Each template declares `a` (main/single column sections) and `b`
 *   (rail sections for 2-col/sidebar layouts). Sections with no data render
 *   nothing - templates never force a section to appear.
 * - Design tokens per template live in `v` (CSS vars: --accent, --org,
 *   --h-*, --n-color, --side, --band, --dot, --font, --rw).
 *
 * IDs are `s30-01`..`s30-30` so they never collide with the Studio ids.
 * Rendering lives in Legacy30Document.tsx + legacy30.css (same file scope).
 */

export type Legacy30Layout = 'single' | 'two' | 'sideL' | 'sideR';

export interface Legacy30Template {
  id: string;
  /** Original number + name, e.g. "13 - Minimal Mono (safest)". */
  name: string;
  short: string;
  layout: Legacy30Layout;
  ctr?: boolean;
  entry?: 'm-right' | 'tl';
  skills?: 'sk-inline' | 'sk-chips';
  cols3?: boolean;
  mk?: 'mk-dot' | 'mk-bar';
  sep?: boolean;
  photo?: boolean;
  band?: boolean;
  hs?: 'hs-fill' | 'hs-left' | 'hs-short' | 'hs-dbl' | 'hs-dot';
  topbar?: boolean;
  hbox?: boolean;
  swap?: boolean;
  light?: boolean;
  /** Main (or single) column section keys, in order. */
  a: string[];
  /** Rail / sidebar section keys (two-col + sidebar layouts). */
  b?: string[];
  /** CSS vars applied inline on the document root. */
  v?: Record<string, string>;
  category: string;
  atsLevel: 'Maximum' | 'High' | 'Medium' | 'Medium-High';
  color: string;
  description: string;
}

const V = (v: Record<string, string>): Record<string, string> => v;

export const LEGACY30_TEMPLATES: Legacy30Template[] = [
  { id: 's30-01', name: '1 - Classic Centered', short: 'Classic Centered', layout: 'single', ctr: true, entry: 'm-right', skills: 'sk-inline', cols3: true, a: ['summary', 'skills', 'experience', 'projects', 'education', 'achievements'], v: V({ '--accent': '#555', '--org': '#444', '--h-size': '14pt', '--h-weight': '500', '--h-color': '#222', '--h-rule': '1px solid #222', '--h-tt': 'none', '--h-align': 'center' }), category: 'Professional', atsLevel: 'High', color: '#555555', description: 'Centered classic single column with right-aligned dates and inline skills.' },
  { id: 's30-02', name: '2 - Blue Two-Column + Photo', short: 'Blue Two-Column + Photo', layout: 'two', photo: true, skills: 'sk-chips', mk: 'mk-dot', a: ['summary', 'experience', 'projects'], b: ['achievements', 'skills', 'certifications', 'education'], v: V({}), category: 'Modern', atsLevel: 'Medium', color: '#1683f4', description: 'Blue two-column with photo header and dotted achievement markers.' },
  { id: 's30-03', name: '3 - Blue Two-Column', short: 'Blue Two-Column', layout: 'two', skills: 'sk-chips', mk: 'mk-dot', a: ['summary', 'experience', 'projects', 'education', 'skills'], b: ['strengths', 'achievements', 'awards', 'languages'], v: V({}), category: 'Modern', atsLevel: 'Medium', color: '#1683f4', description: 'Clean blue two-column; strengths and languages ride in the rail.' },
  { id: 's30-04', name: '4 - Light Two-Column', short: 'Light Two-Column', layout: 'two', skills: 'sk-chips', mk: 'mk-dot', a: ['summary', 'experience', 'projects', 'education'], b: ['achievements', 'skills', 'certifications', 'languages'], v: V({ '--h-color': '#666', '--h-rule': '2px solid #c8c8c8', '--ink': '#333' }), category: 'Minimal', atsLevel: 'Medium', color: '#666666', description: 'Light grey two-column with soft rules for a quiet, readable page.' },
  { id: 's30-05', name: '5 - Teal Sidebar (left)', short: 'Teal Sidebar Left', layout: 'sideL', skills: 'sk-inline', a: ['summary', 'experience', 'projects', 'education', 'languages'], b: ['skills', 'strengths', 'achievements', 'awards'], v: V({ '--org': '#0a7f78', '--accent': '#0a7f78', '--h-size': '13pt', '--h-weight': '500', '--h-color': '#111', '--h-rule': '1px solid #888', '--n-color': '#0b2f2c', '--dot': '#0a7f78' }), category: 'Professional', atsLevel: 'Medium', color: '#0a7f78', description: 'Dark-teal left sidebar for strengths; white career column on the right.' },
  { id: 's30-06', name: '6 - Bold Black Headings', short: 'Bold Black Headings', layout: 'two', sep: true, mk: 'mk-bar', skills: 'sk-chips', a: ['summary', 'experience', 'projects', 'education'], b: ['achievements', 'skills', 'certifications', 'interests'], v: V({ '--h-size': '17pt', '--h-weight': '800', '--h-color': '#000', '--h-rule': '3px solid #000', '--n-color': '#000' }), category: 'Minimal', atsLevel: 'Medium', color: '#111111', description: 'High-contrast black headings with dashed separators and bar markers.' },
  { id: 's30-07', name: '7 - Navy Header Band', short: 'Navy Header Band', layout: 'two', band: true, photo: true, sep: true, skills: 'sk-chips', a: ['summary', 'experience', 'projects'], b: ['education', 'achievements', 'skills', 'certifications'], v: V({ '--org': '#27386a', '--accent': '#27386a', '--h-size': '15pt', '--h-weight': '800', '--h-color': '#5b3f3b', '--h-rule': '3px solid #5b3f3b' }), category: 'Professional', atsLevel: 'Medium', color: '#27386a', description: 'Full-width navy header band with photo and a dense career column.' },
  { id: 's30-08', name: '8 - Bold Black + Projects', short: 'Bold Black + Projects', layout: 'two', photo: true, sep: true, mk: 'mk-bar', skills: 'sk-chips', a: ['summary', 'experience', 'education'], b: ['projects', 'achievements', 'skills', 'certifications'], v: V({ '--h-size': '17pt', '--h-weight': '800', '--h-color': '#000', '--h-rule': '3px solid #000', '--n-color': '#000' }), category: 'Minimal', atsLevel: 'Medium', color: '#111111', description: 'Bold black headings with a projects-first right rail and photo.' },
  { id: 's30-09', name: '9 - Teal Sidebar (right, serif)', short: 'Teal Sidebar Right Serif', layout: 'sideR', skills: 'sk-inline', a: ['summary', 'experience', 'projects', 'education'], b: ['skills', 'strengths', 'languages'], v: V({ '--font': "Georgia,'Times New Roman',serif", '--org': '#0a7f78', '--accent': '#0a7f78', '--h-size': '14pt', '--h-weight': '700', '--h-color': '#333', '--h-rule': '1px solid #999', '--n-color': '#333' }), category: 'Professional', atsLevel: 'Medium', color: '#0a7f78', description: 'Serif teal sidebar on the right; timeless executive reading order.' },
  { id: 's30-10', name: '10 - Blue Photo + Dots', short: 'Blue Photo + Dots', layout: 'two', photo: true, skills: 'sk-chips', mk: 'mk-dot', a: ['summary', 'experience', 'projects', 'education'], b: ['skills', 'strengths', 'achievements', 'languages'], v: V({}), category: 'Modern', atsLevel: 'Medium', color: '#1683f4', description: 'Photo header with underlined skills and language dot ratings.' },
  { id: 's30-11', name: '11 - Gold Timeline', short: 'Gold Timeline', layout: 'single', entry: 'tl', skills: 'sk-chips', a: ['summary', 'skills', 'experience', 'projects', 'education'], v: V({ '--font': 'Verdana,Geneva,sans-serif', '--org': '#b07a12', '--accent': '#b07a12', '--h-size': '17pt', '--h-weight': '800', '--h-color': '#1b2a41', '--h-rule': 'none', '--n-color': '#1b2a41' }), category: 'Creative', atsLevel: 'Medium', color: '#b07a12', description: 'Gold-accent single column with a career timeline spine.' },
  { id: 's30-12', name: '12 - Bold Blue Bars + Photo', short: 'Bold Blue Bars + Photo', layout: 'two', photo: true, sep: true, skills: 'sk-chips', a: ['summary', 'experience', 'projects', 'education'], b: ['skills', 'strengths', 'languages'], v: V({ '--h-size': '17pt', '--h-weight': '800', '--h-color': '#000', '--h-rule': '3px solid #000', '--n-color': '#000', '--dot': '#1683f4' }), category: 'Modern', atsLevel: 'Medium', color: '#1683f4', description: 'Bold rules with photo header and skill chips in the rail.' },
  { id: 's30-13', name: '13 - Minimal Mono (safest)', short: 'Minimal Mono', layout: 'single', entry: 'm-right', skills: 'sk-inline', a: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'achievements'], v: V({ '--accent': '#333', '--org': '#222', '--h-size': '11pt', '--h-weight': '700', '--h-color': '#111', '--h-rule': '1px solid #111', '--n-color': '#111' }), category: 'ATS', atsLevel: 'Maximum', color: '#333333', description: 'Safest single-column mono layout. Maximum parser compatibility.' },
  { id: 's30-14', name: '14 - Executive Navy Fill (safest)', short: 'Executive Navy Fill', layout: 'single', entry: 'm-right', skills: 'sk-inline', hs: 'hs-fill', a: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'achievements'], v: V({ '--accent': '#14365d', '--org': '#14365d', '--h-size': '11pt', '--h-weight': '700' }), category: 'ATS', atsLevel: 'Maximum', color: '#14365d', description: 'Safest ATS layout with filled navy section headings.' },
  { id: 's30-15', name: '15 - Green Accent Bar (safest)', short: 'Green Accent Bar', layout: 'single', skills: 'sk-chips', hs: 'hs-left', a: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'achievements'], v: V({ '--accent': '#0b6e4f', '--org': '#0b6e4f', '--h-size': '12pt' }), category: 'ATS', atsLevel: 'Maximum', color: '#0b6e4f', description: 'Safest single column with a green left-bar heading treatment.' },
  { id: 's30-16', name: '16 - Compact Green Two-Column', short: 'Compact Green Two-Column', layout: 'two', skills: 'sk-chips', mk: 'mk-dot', hs: 'hs-short', a: ['summary', 'experience', 'projects', 'education'], b: ['skills', 'strengths', 'achievements', 'certifications'], v: V({ '--accent': '#2e7d32', '--org': '#2e7d32', '--h-size': '12pt', '--rw': '2.2in' }), category: 'Modern', atsLevel: 'Medium', color: '#2e7d32', description: 'Compact green two-column with short-rule headings and dot markers.' },
  { id: 's30-17', name: '17 - Purple Narrow Left Column', short: 'Purple Narrow Left Column', layout: 'two', swap: true, photo: true, skills: 'sk-chips', hs: 'hs-short', a: ['summary', 'experience', 'projects'], b: ['skills', 'education', 'languages', 'certifications'], v: V({ '--accent': '#6a1b9a', '--org': '#6a1b9a', '--h-size': '12pt', '--rw': '2.3in' }), category: 'Creative', atsLevel: 'Medium', color: '#6a1b9a', description: 'Purple narrow left rail with photo; career history on the right.' },
  { id: 's30-18', name: '18 - Maroon Header Band', short: 'Maroon Header Band', layout: 'two', band: true, photo: true, sep: true, skills: 'sk-chips', hs: 'hs-left', a: ['summary', 'experience', 'projects'], b: ['skills', 'education', 'achievements', 'certifications'], v: V({ '--band': '#7b1e3a', '--accent': '#7b1e3a', '--org': '#7b1e3a', '--h-size': '12pt' }), category: 'Professional', atsLevel: 'Medium', color: '#7b1e3a', description: 'Maroon full-width header band with photo and left-bar headings.' },
  { id: 's30-19', name: '19 - Charcoal Sidebar Left', short: 'Charcoal Sidebar Left', layout: 'sideL', skills: 'sk-inline', hs: 'hs-short', a: ['summary', 'experience', 'projects', 'education', 'languages'], b: ['skills', 'strengths', 'achievements', 'certifications'], v: V({ '--side': '#2b2f36', '--accent': '#d35400', '--org': '#d35400', '--h-size': '13pt', '--n-color': '#222', '--dot': '#d35400' }), category: 'Modern', atsLevel: 'Medium', color: '#2b2f36', description: 'Charcoal left sidebar with burnt-orange accents; strong contrast.' },
  { id: 's30-20', name: '20 - Light Grey Sidebar Right', short: 'Light Grey Sidebar Right', layout: 'sideR', light: true, skills: 'sk-chips', hs: 'hs-left', a: ['summary', 'experience', 'projects', 'education'], b: ['skills', 'strengths', 'languages', 'certifications'], v: V({ '--side': '#eef1f4', '--accent': '#1565c0', '--org': '#1565c0', '--h-size': '12pt', '--dot': '#1565c0' }), category: 'Modern', atsLevel: 'High', color: '#1565c0', description: 'Light-grey right sidebar; prints cleanly and parses reliably.' },
  { id: 's30-21', name: '21 - Light Teal Sidebar Left', short: 'Light Teal Sidebar Left', layout: 'sideL', light: true, skills: 'sk-inline', hs: 'hs-short', a: ['summary', 'experience', 'projects', 'education'], b: ['skills', 'strengths', 'languages', 'achievements'], v: V({ '--side': '#f1f3f5', '--accent': '#00897b', '--org': '#00897b', '--h-size': '12pt', '--dot': '#00897b' }), category: 'Fresher', atsLevel: 'High', color: '#00897b', description: 'Light left sidebar in soft teal; friendly fresher-ready layout.' },
  { id: 's30-22', name: '22 - Blue Top Bar (safest)', short: 'Blue Top Bar', layout: 'single', topbar: true, entry: 'm-right', skills: 'sk-inline', hs: 'hs-dbl', a: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'achievements'], v: V({ '--accent': '#0d47a1', '--org': '#0d47a1', '--h-size': '12pt' }), category: 'ATS', atsLevel: 'Maximum', color: '#0d47a1', description: 'Safest single column with a blue top bar and double-rule headings.' },
  { id: 's30-23', name: '23 - Blue Timeline (safest)', short: 'Blue Timeline', layout: 'single', entry: 'tl', skills: 'sk-chips', hs: 'hs-short', a: ['summary', 'skills', 'experience', 'projects', 'education'], v: V({ '--accent': '#1565c0', '--org': '#1565c0', '--h-size': '14pt' }), category: 'ATS', atsLevel: 'High', color: '#1565c0', description: 'Readable timeline spine in a safe single-column flow.' },
  { id: 's30-24', name: '24 - Purple Timeline + Photo (safest)', short: 'Purple Timeline + Photo', layout: 'single', entry: 'tl', photo: true, skills: 'sk-chips', hs: 'hs-left', a: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications'], v: V({ '--accent': '#6a1b9a', '--org': '#6a1b9a', '--h-size': '13pt' }), category: 'ATS', atsLevel: 'High', color: '#6a1b9a', description: 'Photo header with a purple timeline; still a linear safe flow.' },
  { id: 's30-25', name: '25 - Slate Centered Two-Column', short: 'Slate Centered Two-Column', layout: 'two', ctr: true, sep: true, skills: 'sk-chips', hs: 'hs-dbl', a: ['summary', 'experience', 'projects', 'education'], b: ['skills', 'strengths', 'achievements', 'languages'], v: V({ '--accent': '#37474f', '--org': '#37474f', '--h-size': '12pt' }), category: 'Professional', atsLevel: 'Medium', color: '#37474f', description: 'Centered slate two-column with double-rule headings and separators.' },
  { id: 's30-26', name: '26 - Boxed Header Centered (safest)', short: 'Boxed Header Centered', layout: 'single', ctr: true, hbox: true, entry: 'm-right', skills: 'sk-inline', cols3: true, hs: 'hs-dot', a: ['summary', 'skills', 'experience', 'projects', 'education', 'achievements'], v: V({ '--accent': '#004d40', '--org': '#004d40', '--h-size': '12pt' }), category: 'ATS', atsLevel: 'Maximum', color: '#004d40', description: 'Safest centered layout with a boxed header and dotted headings.' },
  { id: 's30-27', name: '27 - Serif Classic (safest)', short: 'Serif Classic', layout: 'single', ctr: true, entry: 'm-right', skills: 'sk-inline', a: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'achievements'], v: V({ '--font': "Georgia,'Times New Roman',serif", '--accent': '#333', '--org': '#333', '--h-size': '12pt', '--h-weight': '700', '--h-color': '#111', '--h-rule': '1px solid #333', '--n-color': '#111' }), category: 'ATS', atsLevel: 'Maximum', color: '#333333', description: 'Timeless serif single column. The safest choice for any parser.' },
  { id: 's30-28', name: '28 - Serif Burgundy Two-Column', short: 'Serif Burgundy Two-Column', layout: 'two', sep: true, mk: 'mk-bar', skills: 'sk-chips', hs: 'hs-dbl', a: ['summary', 'experience', 'projects', 'education'], b: ['skills', 'strengths', 'achievements', 'certifications'], v: V({ '--font': "Georgia,'Times New Roman',serif", '--accent': '#7b1e3a', '--org': '#7b1e3a', '--h-size': '12pt' }), category: 'Professional', atsLevel: 'Medium', color: '#7b1e3a', description: 'Burgundy serif two-column with bar markers and double rules.' },
  { id: 's30-29', name: '29 - Orange Modern + Photo', short: 'Orange Modern + Photo', layout: 'two', photo: true, mk: 'mk-dot', skills: 'sk-chips', hs: 'hs-left', a: ['summary', 'experience', 'projects', 'education'], b: ['skills', 'strengths', 'achievements', 'languages'], v: V({ '--accent': '#ef6c00', '--org': '#c25700', '--h-size': '12pt', '--rw': '2.3in', '--dot': '#ef6c00' }), category: 'Creative', atsLevel: 'Medium', color: '#ef6c00', description: 'Warm orange modern two-column with photo and dot markers.' },
  { id: 's30-30', name: '30 - Slate Header Band (safest)', short: 'Slate Header Band', layout: 'single', band: true, photo: true, entry: 'm-right', skills: 'sk-chips', hs: 'hs-left', a: ['summary', 'skills', 'experience', 'projects', 'education', 'certifications', 'achievements'], v: V({ '--band': '#1f2937', '--accent': '#0369a1', '--org': '#0369a1', '--h-size': '12pt' }), category: 'ATS', atsLevel: 'Maximum', color: '#1f2937', description: 'Safest slate header band with photo; linear single-column body.' },
];

export const LEGACY30_IDS = LEGACY30_TEMPLATES.map((t) => t.id);

export function isLegacy30Template(id?: string | null): boolean {
  return !!id && (LEGACY30_IDS as readonly string[]).includes(id);
}

export function getLegacy30Template(id?: string | null): Legacy30Template {
  return LEGACY30_TEMPLATES.find((t) => t.id === id) || LEGACY30_TEMPLATES[2];
}

export const LEGACY30_SECTION_TITLES: Record<string, string> = {
  summary: 'Professional Summary',
  skills: 'Skills',
  experience: 'Experience',
  projects: 'Projects',
  education: 'Education',
  certifications: 'Certifications',
  achievements: 'Achievements',
  strengths: 'Key Strengths',
  awards: 'Awards',
  languages: 'Languages',
  interests: 'Interests',
};

/** Section keys (in template order) that have visible body for given content. */
export function legacy30OrderedKeys(
  content: Record<string, unknown> = {},
  templateId?: string | null,
): string[] {
  const t = getLegacy30Template(templateId);
  const hidden = new Set((content.hiddenSections as string[]) || []);
  const stored = Array.isArray(content.sectionOrder) && content.sectionOrder.length
    ? (content.sectionOrder as string[])
    : [...(t.a || []), ...(t.b || [])];
  // Keep template order first, then any stored extras (custom sections).
  const base = [...stored];
  for (const k of [...t.a, ...(t.b || [])]) if (!base.includes(k)) base.unshift(k);
  for (const c of ((content.customSections as Array<{ id?: string }>) || [])) {
    if (c?.id && !base.includes(c.id)) base.push(c.id);
  }
  return base.filter((k) => !hidden.has(k) && legacy30HasBody(k, content));
}

function legacy30HasBody(key: string, content: Record<string, unknown>): boolean {
  const v = content[key];
  if (key === 'summary') return !!String(content.summary || '').trim();
  if (key === 'skills') {
    if (!Array.isArray(v)) return false;
    return (v as unknown[]).flatMap((g) => (typeof g === 'string' ? [g] : ((g as { items?: unknown[] }).items || []))).filter(Boolean).length > 0;
  }
  if (key === 'interests') return Array.isArray(v) && v.length > 0;
  if (['experience', 'education', 'projects', 'certifications', 'achievements', 'strengths', 'awards', 'languages'].includes(key)) {
    return Array.isArray(v) && v.length > 0;
  }
  const custom = ((content.customSections as Array<{ id?: string; content?: string }>) || []).find((x) => x.id === key);
  return !!custom?.content?.trim();
}
