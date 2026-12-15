"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  AlertTriangle, Archive, ArchiveRestore, ChevronDown, ChevronUp, Copy, FileUser,
  History, Pencil, Plus, RefreshCw, Save, Send, Trash2, X,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SectionHeader } from '@/components/ui/SectionHeader';
import { DataTable, type DataTableColumn } from '@/components/ui/DataTable';
import { Modal, ConfirmDialog, FilterSelect, Pagination, SearchInput } from '@/features/admin/AdminDashboard/components/crmShared';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { Input } from '@/components/ui/Input';
import adminService from '@/services/admin.service';
import { apiErrorMessage } from '@/lib/http';
import { sanitizeTemplateDefinition } from '@/lib/template-definition';
import ResumePagePreview from '@/features/builds/ResumeBuilder/components/ResumePagePreview';
import { SAMPLE_RESUME_CONTENT } from '@/features/builds/ResumeBuilder/sampleResumeContent';
import { getLegacy30Template, isLegacy30Template } from '@/features/builds/ResumeBuilder/templates/legacy30Config';
import { SECTION_DEFS } from '@/features/builds/ResumeBuilder/contentModel';

/**
 * Template Designer (admin/super_admin) - the UI over the resume-template
 * registry: list, design (layout, section slots, design tokens, flags), publish
 * lifecycle and rollback.
 *
 * Rules this panel implements and must not break:
 *   - editing a stored definition stores a DRAFT version server-side; nothing
 *     reaches users until an explicit publish. `sanitizeTemplateDefinition`
 *     clamps on write and `resume_template_versions` is immutable history.
 *   - built-in designs are registered rows an admin may duplicate, so editing
 *     one never mutates what saved resumes already pinned.
 */

type Status = 'active' | 'inactive' | 'archived';
type Layout = 'single' | 'two' | 'sideL' | 'sideR';
type FlagKey = 'ctr' | 'cols3' | 'sep' | 'photo' | 'band' | 'topbar' | 'hbox' | 'swap' | 'light';

interface RegistryRow {
  id: number;
  templateId: string;
  name: string;
  description: string | null;
  category: string;
  atsLevel: string;
  status: Status;
  sortOrder: number;
  version: number;
  source: 'builtin' | 'custom';
  parentId: number | null;
  definition: Record<string, unknown> | null;
}

interface TemplateVersion {
  version: number;
  note: string | null;
  createdBy: string | null;
  createdAt: string | null;
  published: boolean;
}

interface TemplateDetail {
  id: number;
  templateId: string;
  name: string;
  description: string | null;
  category: string;
  atsLevel: string;
  status: Status;
  sortOrder: number;
  version: number;
  source: 'builtin' | 'custom';
  definition: Record<string, unknown> | null;
  versions: TemplateVersion[];
  draft: { version: number; definition: Record<string, unknown> | null } | null;
}

interface TokenRow {
  key: string;
  value: string;
}

interface DesignForm {
  name: string;
  description: string;
  category: string;
  atsLevel: string;
  sortOrder: string;
  note: string;
  layout: Layout;
  a: string[];
  b: string[];
  tokens: TokenRow[];
  color: string;
  flags: Record<FlagKey, boolean>;
  entry: string;
  skills: string;
  mk: string;
  hs: string;
}

interface CreateForm {
  templateId: string;
  name: string;
  category: string;
  atsLevel: string;
  description: string;
  layout: Layout;
  a: string[];
  b: string[];
}

interface PendingConfirm {
  key: string;
  title: string;
  message: string;
  confirmLabel: string;
  run: () => Promise<void>;
}
const PAGE_SIZE = 10;
const MAX_TOKENS = 40;
const TEMPLATE_ID_RE = /^[\w\-.]+$/;

const STATUS_OPTIONS = ['active', 'inactive', 'archived'] as const;
const SOURCE_OPTIONS = ['builtin', 'custom'] as const;
const STATUS_COLOR: Record<Status, 'green' | 'yellow' | 'gray'> = {
  active: 'green',
  inactive: 'yellow',
  archived: 'gray',
};

const LAYOUTS: Layout[] = ['single', 'two', 'sideL', 'sideR'];
const LAYOUT_LABELS: Record<Layout, string> = {
  single: 'single - one column',
  two: 'two - main column + rail',
  sideL: 'sideL - left sidebar',
  sideR: 'sideR - right sidebar',
};

const FLAG_FIELDS: Array<{ key: FlagKey; label: string }> = [
  { key: 'ctr', label: 'ctr - centered header' },
  { key: 'cols3', label: 'cols3 - achievements in three columns' },
  { key: 'sep', label: 'sep - dashed separators' },
  { key: 'photo', label: 'photo - photo header' },
  { key: 'band', label: 'band - full-bleed header band' },
  { key: 'topbar', label: 'topbar - accent top rule' },
  { key: 'hbox', label: 'hbox - boxed header' },
  { key: 'swap', label: 'swap - rail on the left' },
  { key: 'light', label: 'light - light sidebar' },
];

const ENUM_FIELDS: Array<{ key: 'entry' | 'skills' | 'mk' | 'hs'; label: string; options: Array<{ value: string; label: string }> }> = [
  {
    key: 'entry', label: 'Entry style',
    options: [
      { value: '', label: 'default (grid)' },
      { value: 'm-right', label: 'm-right (dates right)' },
      { value: 'tl', label: 'tl (timeline spine)' },
    ],
  },
  {
    key: 'skills', label: 'Skills style',
    options: [
      { value: '', label: 'default' },
      { value: 'sk-inline', label: 'sk-inline (middle dots)' },
      { value: 'sk-chips', label: 'sk-chips (underlined chips)' },
    ],
  },
  {
    key: 'mk', label: 'Item marker',
    options: [
      { value: '', label: 'default' },
      { value: 'mk-dot', label: 'mk-dot (icon dots)' },
      { value: 'mk-bar', label: 'mk-bar (accent bar)' },
    ],
  },
  {
    key: 'hs', label: 'Heading style',
    options: [
      { value: '', label: 'default rule' },
      { value: 'hs-fill', label: 'hs-fill (filled)' },
      { value: 'hs-left', label: 'hs-left (left bar)' },
      { value: 'hs-short', label: 'hs-short (short rule)' },
      { value: 'hs-dbl', label: 'hs-dbl (double rule)' },
      { value: 'hs-dot', label: 'hs-dot (dotted rule)' },
    ],
  },
];

const SECTION_OPTIONS = SECTION_DEFS.filter((d) => d.key !== 'personal')
  .map((d) => ({ key: d.key, label: d.label }))
  .sort((x, y) => x.label.localeCompare(y.label));

const SECTION_LABEL: Record<string, string> = Object.fromEntries(
  SECTION_OPTIONS.map((s) => [s.key, s.label]),
);

const STARTER_SECTIONS = ['summary', 'experience', 'education', 'skills'];

const EMPTY_CREATE: CreateForm = {
  templateId: '',
  name: '',
  category: 'Professional',
  atsLevel: 'Medium',
  description: '',
  layout: 'single',
  a: STARTER_SECTIONS,
  b: [],
};
/* ── normalizers (the registry payload is loosely typed JSON) ─────────────── */

const asRecord = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null;

const asText = (v: unknown, fallback = ''): string => (typeof v === 'string' ? v : fallback);

const asNumber = (v: unknown, fallback = 0): number => (Number.isFinite(Number(v)) ? Number(v) : fallback);

const asStatus = (v: unknown): Status => (v === 'inactive' || v === 'archived' ? v : 'active');

const asSource = (v: unknown): 'builtin' | 'custom' => (v === 'custom' ? 'custom' : 'builtin');

function sectionList(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const known = new Set(SECTION_OPTIONS.map((s) => s.key));
  return [...new Set(v.filter((k): k is string => typeof k === 'string' && known.has(k)))];
}

function tokenList(v: unknown): TokenRow[] {
  const rec = asRecord(v);
  if (!rec) return [];
  return Object.entries(rec)
    .filter(([key, value]) => key.startsWith('--') && (typeof value === 'string' || typeof value === 'number'))
    .map(([key, value]) => ({ key, value: String(value) }));
}

function varsOf(tokens: TokenRow[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (const token of tokens) {
    const key = token.key.trim();
    if (!key.startsWith('--') || key.length <= 2 || key.length > 48) continue;
    out[key] = token.value.trim().slice(0, 120);
  }
  return out;
}

function tokenProblem(tokens: TokenRow[]): string | null {
  const seen = new Set<string>();
  for (const token of tokens) {
    const key = token.key.trim();
    if (!key.startsWith('--') || key.length <= 2) return `Token "${token.key || '(empty)'}" must start with --`;
    if (key.length > 48) return `Token "${key}" is longer than 48 characters`;
    if (seen.has(key)) return `Token "${key}" is listed twice`;
    seen.add(key);
  }
  return null;
}

function toRow(raw: Record<string, unknown>): RegistryRow {
  const definition = asRecord(raw.definition);
  return {
    id: asNumber(raw.id),
    templateId: asText(raw.templateId),
    name: asText(raw.name),
    description: typeof raw.description === 'string' ? raw.description : null,
    category: asText(raw.category),
    atsLevel: asText(raw.atsLevel),
    status: asStatus(raw.status),
    sortOrder: asNumber(raw.sortOrder),
    version: asNumber(raw.version, 1),
    source: asSource(raw.source),
    parentId: raw.parentId === null || raw.parentId === undefined ? null : asNumber(raw.parentId),
    definition,
  };
}

function toVersion(v: unknown): TemplateVersion {
  const rec = asRecord(v) ?? {};
  return {
    version: asNumber(rec.version, 1),
    note: typeof rec.note === 'string' ? rec.note : null,
    createdBy: typeof rec.createdBy === 'string' ? rec.createdBy : null,
    createdAt: typeof rec.createdAt === 'string' ? rec.createdAt : null,
    published: rec.published === true,
  };
}

function toDetail(raw: Record<string, unknown>): TemplateDetail {
  const base = toRow(raw);
  const rawDraft = asRecord(raw.draft);
  return {
    ...base,
    versions: (Array.isArray(raw.versions) ? raw.versions : []).map(toVersion),
    draft: rawDraft ? { version: asNumber(rawDraft.version, 1), definition: asRecord(rawDraft.definition) } : null,
  };
}

function definitionOf(detail: TemplateDetail | null): Record<string, unknown> | null {
  return asRecord(detail?.draft?.definition) ?? asRecord(detail?.definition);
}

function buildDefinition(
  form: DesignForm,
  previous: Record<string, unknown> | null,
  templateId: string,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...(previous ?? {}) };
  out.id = templateId;
  out.name = form.name.trim();
  out.short = asText(previous?.short, form.name.trim()).slice(0, 120) || form.name.trim();
  out.layout = form.layout;
  out.a = form.a;
  out.category = form.category.trim() || 'Professional';
  out.atsLevel = form.atsLevel.trim() || 'Medium';
  out.description = form.description.trim();
  out.color = form.color.trim() || '#333333';
  out.v = varsOf(form.tokens);
  if (form.b.length) out.b = form.b;
  else delete out.b;
  for (const field of FLAG_FIELDS) out[field.key] = form.flags[field.key];
  for (const field of ENUM_FIELDS) {
    if (form[field.key]) out[field.key] = form[field.key];
    else delete out[field.key];
  }
  // Same clamp the server runs on write (client-safe sibling module), so the
  // preview can never show a definition the API would reject.
  return sanitizeTemplateDefinition(out, templateId);
}

function formFromDefinition(row: RegistryRow, detail: TemplateDetail | null): DesignForm {
  const def =
    definitionOf(detail) ??
    asRecord(isLegacy30Template(row.templateId) ? getLegacy30Template(row.templateId) : null) ??
    {};
  const flags = {} as Record<FlagKey, boolean>;
  for (const field of FLAG_FIELDS) flags[field.key] = def[field.key] === true;
  const enumOf = (key: string): string => {
    const value = asText(def[key]);
    const field = ENUM_FIELDS.find((f) => f.key === key);
    return field?.options.some((o) => o.value && o.value === value) ? value : '';
  };
  return {
    name: asText(detail?.name ?? row.name),
    description: asText(detail?.description ?? row.description),
    category: asText(detail?.category ?? row.category, 'Professional') || 'Professional',
    atsLevel: asText(detail?.atsLevel ?? row.atsLevel, 'Medium') || 'Medium',
    sortOrder: String(asNumber(detail?.sortOrder ?? row.sortOrder)),
    note: '',
    layout: LAYOUTS.includes(asText(def.layout) as Layout) ? (asText(def.layout) as Layout) : 'single',
    a: sectionList(def.a),
    b: sectionList(def.b),
    tokens: tokenList(def.v),
    color: asText(def.color, '#333333') || '#333333',
    flags,
    entry: enumOf('entry'),
    skills: enumOf('skills'),
    mk: enumOf('mk'),
    hs: enumOf('hs'),
  };
}

const isHex = (value: string): boolean => /^#[0-9a-fA-F]{3,8}$/.test(value);

const canDelete = (row: RegistryRow): boolean => row.source === 'custom' && row.status !== 'active';

const deleteReason = (row: RegistryRow): string => (row.source === 'builtin'
  ? 'Built-in designs cannot be deleted - unpublish or archive them instead'
  : 'Unpublish the template before deleting it');
/* ── form primitives (admin select / checkbox conventions) ────────────────── */

function SelectField({ label, value, onChange, options, error, helperText }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: Array<{ value: string; label: string }>;
  error?: string;
  helperText?: string;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-slate-900">{label}</label>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        className={cn(
          'w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20',
          error && 'border-error/40 focus:ring-error/40',
        )}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {error ? <p className="text-xs text-error" role="alert">{error}</p> : null}
      {!error && helperText ? <p className="text-xs text-slate-500">{helperText}</p> : null}
    </div>
  );
}

function ToggleField({ label, checked, onChange }: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-xs text-slate-900 transition-colors hover:border-[#2563EB]/30">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="rounded border-[#E2E8F0] accent-accent"
      />
      {label}
    </label>
  );
}

function SectionSlotEditor({ a, b, onChange }: {
  a: string[];
  b: string[];
  onChange: (next: { a: string[]; b: string[] }) => void;
}) {
  const assign = (key: string, column: 'a' | 'b', on: boolean) => {
    const otherList = column === 'a' ? b : a;
    const target = column === 'a' ? a : b;
    const list = target.filter((k) => k !== key);
    if (on) list.push(key);
    onChange(column === 'a'
      ? { a: list, b: otherList.filter((k) => k !== key) }
      : { a: otherList.filter((k) => k !== key), b: list });
  };

  const move = (column: 'a' | 'b', key: string, delta: number) => {
    const list = column === 'a' ? a : b;
    const from = list.indexOf(key);
    const to = from + delta;
    if (from < 0 || to < 0 || to >= list.length) return;
    const next = [...list];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    onChange(column === 'a' ? { a: next, b } : { a, b: next });
  };

  const column = (list: string[], columnKey: 'a' | 'b', title: string, hint: string) => (
    <div className="space-y-2">
      <div>
        <p className="text-sm font-medium text-slate-900">{title}</p>
        <p className="text-xs text-slate-500">{hint}</p>
      </div>
      {list.length === 0 ? (
        <p className="rounded-lg border border-dashed border-[#E2E8F0] px-3 py-2 text-xs text-slate-500">No sections - tick one below.</p>
      ) : null}
      <ol className="space-y-1">
        {list.map((key, index) => (
          <li key={key} className="flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-2 py-1.5">
            <span className="flex-1 truncate text-xs font-medium text-slate-900">{SECTION_LABEL[key] ?? key}</span>
            <Button variant="ghost" size="xs" aria-label={`Move ${SECTION_LABEL[key] ?? key} up`} disabled={index === 0} onClick={() => move(columnKey, key, -1)}>
              <ChevronUp className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="xs" aria-label={`Move ${SECTION_LABEL[key] ?? key} down`} disabled={index === list.length - 1} onClick={() => move(columnKey, key, 1)}>
              <ChevronDown className="w-3.5 h-3.5" />
            </Button>
            <Button variant="ghost" size="xs" aria-label={`Remove ${SECTION_LABEL[key] ?? key} from the ${columnKey === 'a' ? 'main' : 'rail'} column`} onClick={() => assign(key, columnKey, false)}>
              <X className="w-3.5 h-3.5 text-error" />
            </Button>
          </li>
        ))}
      </ol>
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {column(a, 'a', 'Main column (a)', 'Rendered first; used by every layout.')}
        {column(b, 'b', 'Rail column (b)', 'Rail sections render only in two-column and sidebar layouts.')}
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Add sections</p>
        <div className="grid gap-1 sm:grid-cols-2">
          {SECTION_OPTIONS.map((section) => (
            <div key={section.key} className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-2 py-1.5">
              <span className="flex-1 truncate text-xs text-slate-900">{section.label}</span>
              <label className="flex cursor-pointer items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                <input type="checkbox" checked={a.includes(section.key)} onChange={(e) => assign(section.key, 'a', e.target.checked)} className="rounded border-[#E2E8F0] accent-accent" />
                main
              </label>
              <label className="flex cursor-pointer items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                <input type="checkbox" checked={b.includes(section.key)} onChange={(e) => assign(section.key, 'b', e.target.checked)} className="rounded border-[#E2E8F0] accent-accent" />
                rail
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function TokenEditor({ tokens, error, onChange }: {
  tokens: TokenRow[];
  error?: string;
  onChange: (tokens: TokenRow[]) => void;
}) {
  const update = (index: number, patch: Partial<TokenRow>) => {
    onChange(tokens.map((token, i) => (i === index ? { ...token, ...patch } : token)));
  };
  return (
    <div className="space-y-2">
      {tokens.length === 0 ? (
        <p className="text-xs text-slate-500">No design tokens yet. Add CSS variables such as <code>--accent</code>, <code>--h-size</code> or <code>--rw</code>.</p>
      ) : null}
      {tokens.map((token, index) => (
        <div key={`${index}-${token.key}`} className="flex items-center gap-2">
          <Input
            value={token.key}
            onChange={(e) => update(index, { key: e.target.value })}
            placeholder="--accent"
            aria-label="Token name"
            className="font-mono text-xs"
          />
          <Input
            value={token.value}
            onChange={(e) => update(index, { value: e.target.value })}
            placeholder="#1e3a5f"
            aria-label="Token value"
            className="font-mono text-xs"
          />
          <Button variant="ghost" size="sm" aria-label="Remove token" onClick={() => onChange(tokens.filter((_, i) => i !== index))}>
            <X className="w-4 h-4 text-error" />
          </Button>
        </div>
      ))}
      {error ? <p className="text-xs text-error" role="alert">{error}</p> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button size="sm" variant="secondary" disabled={tokens.length >= MAX_TOKENS} onClick={() => onChange([...tokens, { key: '--token', value: '' }])}>
          <Plus className="w-4 h-4" /> Add token
        </Button>
        <p className="text-[11px] text-slate-500">Keys must start with <code>--</code>; values merge over the design&rsquo;s built-in tokens.</p>
      </div>
    </div>
  );
}
/* ── panel ────────────────────────────────────────────────────────────────── */

export default function ResumeTemplateDesignerPanel() {
  const [rows, setRows] = useState<RegistryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [page, setPage] = useState(1);

  const [detail, setDetail] = useState<TemplateDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [editing, setEditing] = useState<RegistryRow | null>(null);
  const [form, setForm] = useState<DesignForm | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState<CreateForm>(EMPTY_CREATE);
  const [createErrors, setCreateErrors] = useState<Record<string, string>>({});

  const [duplicate, setDuplicate] = useState<{ id: number; name: string; note: string } | null>(null);
  const [rollbackOpen, setRollbackOpen] = useState(false);
  const [rollbackVersion, setRollbackVersion] = useState('');
  const [pending, setPending] = useState<PendingConfirm | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params: Record<string, string> = {};
      if (status) params.status = status;
      const data = await adminService.getResumeTemplates(params);
      setRows((Array.isArray(data) ? data : []).map((raw) => toRow(raw as Record<string, unknown>)));
    } catch (err) {
      setError(apiErrorMessage(err, 'Failed to load the template registry'));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    const run = async () => { await load(); };
    void run();
  }, [load]);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return rows.filter((row) => {
      if (source && row.source !== source) return false;
      if (!query) return true;
      return `${row.templateId} ${row.name}`.toLowerCase().includes(query);
    });
  }, [rows, search, source]);

  const paged = useMemo(
    () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    [filtered, page],
  );

  const previewDefinition = useMemo(() => {
    if (!editing) return null;
    if (form) return buildDefinition(form, definitionOf(detail), editing.templateId);
    return definitionOf(detail);
  }, [editing, form, detail]);

  const busy = busyKey !== null;

  const runAction = useCallback(
    async (key: string, work: () => Promise<void>, success: string, failure: string) => {
      setBusyKey(key);
      try {
        await work();
        toast.success(success);
      } catch (err) {
        toast.error(apiErrorMessage(err, failure));
      } finally {
        setBusyKey(null);
      }
    },
    [],
  );

  const refreshDetail = useCallback(async () => {
    if (!editing) return;
    try {
      const next = toDetail(await adminService.getResumeTemplateDetail(editing.id));
      setDetail(next);
      setForm(formFromDefinition(editing, next));
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not refresh the template detail'));
    }
  }, [editing]);

  const openDesigner = useCallback(async (row: RegistryRow) => {
    setEditing(row);
    setDetail(null);
    setForm(null);
    setFieldErrors({});
    setRollbackOpen(false);
    setRollbackVersion('');
    setDetailLoading(true);
    try {
      const next = toDetail(await adminService.getResumeTemplateDetail(row.id));
      setDetail(next);
      setForm(formFromDefinition(row, next));
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not open the template designer'));
      setEditing(null);
    } finally {
      setDetailLoading(false);
    }
  }, []);

  const closeDesigner = useCallback(() => {
    setEditing(null);
    setDetail(null);
    setForm(null);
    setFieldErrors({});
    setRollbackOpen(false);
  }, []);

  /* ── lifecycle actions ─────────────────────────────────────────────────── */

  const publish = async () => {
    if (!editing) return;
    const draftVersion = detail?.draft?.version;
    await runAction('publish', async () => {
      await adminService.publishResumeTemplate(editing.id);
      await Promise.all([load(), refreshDetail()]);
    }, draftVersion ? `Published v${draftVersion} - now live for new resumes` : `${editing.templateId} is now active`, 'Publish failed');
  };

  const lifecycle = async (
    action: 'unpublish' | 'archive' | 'restore' | 'rollback' | 'duplicate',
    payload: Record<string, unknown> = {},
    key = action,
  ) => {
    if (!editing) return;
    const messages: Record<string, string> = {
      unpublish: 'Unpublished - hidden from the builder gallery',
      archive: 'Archived - history kept, hidden from the gallery',
      restore: 'Restored to the builder gallery',
      rollback: 'Rolled back to the selected version',
      duplicate: 'Duplicated into a new unpublished custom template',
    };
    await runAction(key, async () => {
      await adminService.resumeTemplateLifecycle(editing.id, { action, ...payload });
      await Promise.all([load(), refreshDetail()]);
    }, messages[action] ?? 'Done', 'Lifecycle action failed');
  };

  const remove = async (row: RegistryRow) => {
    await runAction(`delete-${row.id}`, async () => {
      await adminService.deleteResumeTemplate(row.id);
      if (editing?.id === row.id) closeDesigner();
      await load();
    }, `${row.name} deleted`, 'Delete failed');
  };

  const saveDraft = async () => {
    if (!editing || !form) return;
    const errors: Record<string, string> = {};
    if (!form.name.trim()) errors.name = 'Name is required';
    if (!form.category.trim()) errors.category = 'Category is required';
    if (!form.a.length) errors.a = 'Add at least one section to the main column';
    const problem = tokenProblem(form.tokens);
    if (problem) errors.tokens = problem;
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      toast.error('Fix the highlighted fields before saving');
      return;
    }
    await runAction('save', async () => {
      await adminService.updateResumeTemplate(editing.id, {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category.trim(),
        atsLevel: form.atsLevel.trim(),
        sortOrder: Number(form.sortOrder) || 0,
        note: form.note.trim() || undefined,
        definition: buildDefinition(form, definitionOf(detail), editing.templateId),
      });
      await Promise.all([load(), refreshDetail()]);
    }, 'Draft saved - publish to make it live', 'Could not save the draft');
  };

  const rollback = async () => {
    if (!editing) return;
    const version = Number(rollbackVersion);
    if (!Number.isSafeInteger(version) || version < 1) {
      toast.error('Choose a version to roll back to');
      return;
    }
    setRollbackOpen(false);
    await lifecycle('rollback', { version }, 'rollback');
  };

  const duplicateTemplate = async () => {
    if (!duplicate) return;
    const payload: Record<string, unknown> = { action: 'duplicate' };
    if (duplicate.name.trim()) payload.name = duplicate.name.trim();
    if (duplicate.note.trim()) payload.note = duplicate.note.trim();
    await runAction('duplicate', async () => {
      await adminService.resumeTemplateLifecycle(duplicate.id, payload);
      setDuplicate(null);
      await load();
    }, 'Duplicated as an unpublished custom template', 'Duplicate failed');
  };

  const createTemplate = async () => {
    const errors: Record<string, string> = {};
    const templateId = createForm.templateId.trim();
    if (!templateId) errors.templateId = 'Template id is required';
    else if (!TEMPLATE_ID_RE.test(templateId)) errors.templateId = 'Only letters, numbers, _ - . are allowed';
    else if (templateId.length > 60) errors.templateId = 'Maximum 60 characters';
    if (!createForm.name.trim()) errors.name = 'Name is required';
    if (!createForm.a.length) errors.a = 'Pick at least one section for the main column';
    setCreateErrors(errors);
    if (Object.keys(errors).length) {
      toast.error('Fix the highlighted fields before creating');
      return;
    }
    await runAction('create', async () => {
      const definition = sanitizeTemplateDefinition({
        id: templateId,
        name: createForm.name.trim(),
        description: createForm.description.trim(),
        category: createForm.category.trim(),
        atsLevel: createForm.atsLevel.trim(),
        layout: createForm.layout,
        a: createForm.a,
        b: createForm.b,
      }, templateId);
      await adminService.createResumeTemplate({
        templateId,
        name: createForm.name.trim(),
        category: createForm.category.trim(),
        atsLevel: createForm.atsLevel.trim(),
        description: createForm.description.trim() || undefined,
        definition,
      });
      setCreateOpen(false);
      setCreateForm(EMPTY_CREATE);
      await load();
    }, 'Custom template created as an unpublished draft', 'Could not create the template');
  };
  const columns: DataTableColumn<RegistryRow>[] = [
    { key: 'name', label: 'Name', render: (row) => <span className="font-semibold text-slate-900">{row.name}</span> },
    { key: 'templateId', label: 'Template ID', render: (row) => <code className="text-xs font-semibold text-[#2563EB]">{row.templateId}</code> },
    { key: 'category', label: 'Category', render: (row) => <span className="text-slate-500">{row.category}</span> },
    { key: 'atsLevel', label: 'ATS', render: (row) => <Badge color="accent" size="sm">{row.atsLevel || 'Medium'}</Badge> },
    { key: 'version', label: 'Version', render: (row) => <span className="text-slate-500">v{row.version}</span> },
    {
      key: 'status', label: 'Status',
      render: (row) => <Badge color={STATUS_COLOR[row.status]} dot size="sm">{row.status}</Badge>,
    },
    {
      key: 'source', label: 'Source',
      render: (row) => <Badge color={row.source === 'builtin' ? 'info' : 'purple'} size="sm">{row.source}</Badge>,
    },
    {
      key: 'actions', label: 'Actions', align: 'right',
      render: (row) => (
        <div onClick={(e) => e.stopPropagation()} className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="sm" title="Open in the designer" disabled={busy} onClick={() => void openDesigner(row)}>
            <Pencil className="w-4 h-4 text-[#2563EB]" />
          </Button>
          <Button variant="ghost" size="sm" title={canDelete(row) ? 'Delete template' : deleteReason(row)} disabled={busy || !canDelete(row)} onClick={() => setPending({
            key: `delete-${row.id}`,
            title: 'Delete template?',
            message: `${row.name} (${row.templateId}) is removed together with its version history. Resumes already saved keep rendering the version they pinned.`,
            confirmLabel: 'Delete',
            run: async () => { await remove(row); },
          })}>
            <Trash2 className="w-4 h-4 text-error" />
          </Button>
        </div>
      ),
    },
  ];

  const versions = detail?.versions ?? [];
  const rollbackCandidates = versions.filter((v) => !v.published);

  return (
    <div className="space-y-6">
      <SectionHeader
        title="Resume Template Designer"
        subtitle={`${rows.length} designs in the registry · built-in catalog plus custom templates`}
        action={
          <div className="flex gap-2">
            <Button variant="secondary" size="sm" onClick={() => void load()}><RefreshCw className="w-4 h-4" /> Refresh</Button>
            <Button size="sm" onClick={() => { setCreateForm(EMPTY_CREATE); setCreateErrors({}); setCreateOpen(true); }} disabled={busy}>
              <Plus className="w-4 h-4" /> New template
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Search template id or name…" />
        <FilterSelect label="Status" value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={STATUS_OPTIONS} />
        <FilterSelect label="Source" value={source} onChange={(v) => { setSource(v); setPage(1); }} options={SOURCE_OPTIONS} />
      </div>

      <Card>
        <CardContent className="p-0">
          {loading && rows.length === 0 ? (
            <GlobalLoader variant="section" label="Loading template registry…" />
          ) : (
            <>
              {error ? (
                <div className="flex flex-col gap-2 border-b border-[#E2E8F0] px-5 py-3 sm:flex-row sm:items-center sm:justify-between" role="alert">
                  <p className="text-xs text-slate-500">{error}</p>
                  <button type="button" onClick={() => void load()} className="text-xs font-semibold text-[#2563EB] hover:underline">Retry</button>
                </div>
              ) : null}
              <DataTable
                columns={columns}
                rows={paged}
                rowKey="id"
                minWidth="min-w-[980px]"
                onRowClick={(row) => void openDesigner(row)}
                empty={{
                  icon: FileUser,
                  title: 'No templates match the filters',
                  description: 'Clear the search or filters, or create a new custom template.',
                }}
                footer={<Pagination page={page} pageSize={PAGE_SIZE} total={filtered.length} onPage={setPage} />}
              />
            </>
          )}
        </CardContent>
      </Card>
      <Modal
        open={!!editing}
        onClose={closeDesigner}
        size="full"
        title={`Design - ${editing?.name ?? ''}`}
        description={editing ? `${editing.templateId} · ${editing.source} · published v${detail?.version ?? editing.version} · ${detail?.status ?? editing.status}` : undefined}
        footer={
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                disabled={busy}
                isLoading={busyKey === 'publish'}
                onClick={() => setPending({
                  key: 'publish',
                  title: detail?.draft ? `Publish draft v${detail.draft.version}?` : `Publish ${editing?.templateId ?? ''}?`,
                  message: detail?.draft
                    ? `v${detail.draft.version} becomes the live design for every newly created resume. Resumes already saved keep rendering the version they pinned.`
                    : 'No draft is stored, so this only marks the template active in the builder gallery.',
                  confirmLabel: 'Publish',
                  run: publish,
                })}
              >
                <Send className="w-4 h-4" /> Publish{detail?.draft ? ` v${detail.draft.version}` : ''}
              </Button>
              {detail?.status === 'active' ? (
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => setPending({
                  key: 'unpublish',
                  title: 'Unpublish template?',
                  message: 'The template disappears from the builder gallery. Saved resumes keep rendering the version they pinned.',
                  confirmLabel: 'Unpublish',
                  run: async () => { await lifecycle('unpublish'); },
                })}>
                  Unpublish
                </Button>
              ) : null}
              {detail?.status !== 'archived' ? (
                <Button size="sm" variant="secondary" disabled={busy} isLoading={busyKey === 'archive'} onClick={() => setPending({
                  key: 'archive',
                  title: 'Archive template?',
                  message: 'Archiving hides the template from the gallery but keeps its version history for existing pins.',
                  confirmLabel: 'Archive',
                  run: async () => { await lifecycle('archive'); },
                })}>
                  <Archive className="w-4 h-4" /> Archive
                </Button>
              ) : (
                <Button size="sm" variant="secondary" disabled={busy} isLoading={busyKey === 'restore'} onClick={() => void lifecycle('restore')}>
                  <ArchiveRestore className="w-4 h-4" /> Restore
                </Button>
              )}
              {rollbackCandidates.length > 0 ? (
                <Button size="sm" variant="secondary" disabled={busy} onClick={() => { setRollbackVersion(''); setRollbackOpen(true); }}>
                  <History className="w-4 h-4" /> Rollback
                </Button>
              ) : null}
              <Button
                size="sm"
                variant="secondary"
                disabled={busy}
                onClick={() => setDuplicate({ id: editing?.id ?? 0, name: `${editing?.name ?? ''} (Copy)`, note: '' })}
              >
                <Copy className="w-4 h-4" /> Duplicate
              </Button>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={closeDesigner} disabled={busy}>Close</Button>
              <Button size="sm" onClick={() => void saveDraft()} isLoading={busyKey === 'save'} disabled={busy}>
                <Save className="w-4 h-4" /> Save draft
              </Button>
            </div>
          </div>
        }
      >
        {!form ? (
          detailLoading ? (
            <GlobalLoader variant="section" label="Loading template definition…" />
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">The template definition could not be loaded. Close the designer and try again.</p>
          )
        ) : (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_440px]">
            <div className="space-y-5">
              {detail?.draft ? (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2">
                  <AlertTriangle className="w-4 h-4 text-warning" />
                  <p className="text-xs text-slate-900">
                    Draft v{detail.draft.version} is not published - users still render v{detail.version}. Publish to make it live.
                  </p>
                </div>
              ) : (
                <p className="rounded-lg border border-[#E2E8F0] bg-slate-50/70 px-3 py-2 text-xs text-slate-500">
                  No unpublished changes. Saving these edits stores draft v{(detail?.version ?? 1) + 1}, which stays invisible to learners until you publish it.
                </p>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <Input
                  label="Display name"
                  required
                  value={form.name}
                  error={fieldErrors.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <Input
                  label="Category"
                  value={form.category}
                  error={fieldErrors.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                />
                <Input
                  label="ATS level"
                  value={form.atsLevel}
                  onChange={(e) => setForm({ ...form, atsLevel: e.target.value })}
                />
                <Input
                  label="Sort order"
                  inputMode="numeric"
                  value={form.sortOrder}
                  onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Description"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    helperText={`${form.description.length}/500`}
                  />
                </div>
              </div>

              <div className={cn('space-y-3 rounded-lg border border-[#E2E8F0] p-3', fieldErrors.a && 'border-error/40')}>
                <p className="text-sm font-medium text-slate-900">Layout &amp; sections</p>
                <SelectField
                  label="Column layout"
                  value={form.layout}
                  onChange={(value) => setForm({ ...form, layout: value as Layout })}
                  options={LAYOUTS.map((layout) => ({ value: layout, label: LAYOUT_LABELS[layout] }))}
                />
                <SectionSlotEditor
                  a={form.a}
                  b={form.b}
                  onChange={(next) => { setForm({ ...form, a: next.a, b: next.b }); setFieldErrors({ ...fieldErrors, a: '' }); }}
                />
                {fieldErrors.a ? <p className="text-xs text-error" role="alert">{fieldErrors.a}</p> : null}
              </div>

              <div className="space-y-3 rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-sm font-medium text-slate-900">Design tokens (v)</p>
                <TokenEditor
                  tokens={form.tokens}
                  error={fieldErrors.tokens}
                  onChange={(tokens) => { setForm({ ...form, tokens }); setFieldErrors({ ...fieldErrors, tokens: '' }); }}
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-slate-900">Accent colour</p>
                  <div className="flex items-center gap-2">
                    <Input
                      type="color"
                      aria-label="Accent colour picker"
                      value={isHex(form.color) ? form.color : '#333333'}
                      onChange={(e) => setForm({ ...form, color: e.target.value })}
                      className="h-10 w-16 cursor-pointer p-1"
                    />
                    <Input
                      value={form.color}
                      placeholder="#333333"
                      onChange={(e) => setForm({ ...form, color: e.target.value })}
                      helperText={isHex(form.color) ? 'Drives --accent / --org in the preview.' : 'Use a hex value such as #1e3a5f.'}
                    />
                  </div>
                </div>
                {ENUM_FIELDS.map((field) => (
                  <SelectField
                    key={field.key}
                    label={field.label}
                    value={form[field.key]}
                    onChange={(value) => setForm({ ...form, [field.key]: value })}
                    options={field.options}
                  />
                ))}
              </div>

              <div className="space-y-2 rounded-lg border border-[#E2E8F0] p-3">
                <p className="text-sm font-medium text-slate-900">Flags</p>
                <div className="grid gap-1 sm:grid-cols-2 lg:grid-cols-3">
                  {FLAG_FIELDS.map((field) => (
                    <ToggleField
                      key={field.key}
                      label={field.label}
                      checked={form.flags[field.key]}
                      onChange={(checked) => setForm({ ...form, flags: { ...form.flags, [field.key]: checked } })}
                    />
                  ))}
                </div>
              </div>

              <Input
                label="Version note (optional)"
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                helperText="Stored on the draft version row so the version history stays readable."
              />
            </div>

            <div className="space-y-2 lg:sticky lg:top-0 lg:self-start">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Live preview</p>
                <Badge color={detail?.draft ? 'warning' : 'gray'} size="sm">{detail?.draft ? 'draft' : 'published'}</Badge>
              </div>
              <div className="max-h-[72vh] overflow-auto rounded-lg border border-[#E2E8F0] bg-slate-50/70 p-3">
                <ResumePagePreview
                  content={SAMPLE_RESUME_CONTENT}
                  template={editing?.templateId ?? 's30-03'}
                  templateDef={previewDefinition}
                  accent={isHex(form.color) ? form.color : undefined}
                  defaultZoom={70}
                />
              </div>
              <p className="text-[11px] text-slate-500">
                Sample content on the {LAYOUT_LABELS[form.layout]} template, rendered on A4 pages exactly like a real resume.
                The definition is clamped client-side before it reaches the renderer.
              </p>
            </div>
          </div>
        )}
      </Modal>
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        size="lg"
        title="New custom template"
        description="Created unpublished (inactive), so nothing reaches learners before you publish it."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCreateOpen(false)} disabled={busy}>Cancel</Button>
            <Button size="sm" onClick={() => void createTemplate()} isLoading={busyKey === 'create'} disabled={busy}>Create</Button>
          </div>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Template ID"
            required
            value={createForm.templateId}
            error={createErrors.templateId}
            helperText="Letters, numbers, _ - . only (max 60 characters)."
            onChange={(e) => setCreateForm({ ...createForm, templateId: e.target.value })}
          />
          <Input
            label="Display name"
            required
            value={createForm.name}
            error={createErrors.name}
            onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
          />
          <Input label="Category" value={createForm.category} onChange={(e) => setCreateForm({ ...createForm, category: e.target.value })} />
          <Input label="ATS level" value={createForm.atsLevel} onChange={(e) => setCreateForm({ ...createForm, atsLevel: e.target.value })} />
          <div className="sm:col-span-2">
            <Input label="Description" value={createForm.description} onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <SelectField
              label="Initial layout"
              value={createForm.layout}
              onChange={(value) => setCreateForm({ ...createForm, layout: value as Layout })}
              options={LAYOUTS.map((layout) => ({ value: layout, label: LAYOUT_LABELS[layout] }))}
            />
          </div>
        </div>
        <div className={cn('mt-4 space-y-2 rounded-lg border border-[#E2E8F0] p-3', createErrors.a && 'border-error/40')}>
          <p className="text-sm font-medium text-slate-900">Starter sections</p>
          <SectionSlotEditor
            a={createForm.a}
            b={createForm.b}
            onChange={(next) => { setCreateForm({ ...createForm, a: next.a, b: next.b }); setCreateErrors({ ...createErrors, a: '' }); }}
          />
          {createErrors.a ? <p className="text-xs text-error" role="alert">{createErrors.a}</p> : null}
        </div>
      </Modal>

      <Modal
        open={!!duplicate}
        onClose={() => setDuplicate(null)}
        size="sm"
        title="Duplicate template"
        description="Clones the design into a new unpublished custom template, so a shared design is never mutated through its copy."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setDuplicate(null)} disabled={busy}>Cancel</Button>
            <Button size="sm" onClick={() => void duplicateTemplate()} isLoading={busyKey === 'duplicate'} disabled={busy}>Duplicate</Button>
          </div>
        }
      >
        <div className="space-y-3">
          <Input
            label="New name (optional)"
            value={duplicate?.name ?? ''}
            onChange={(e) => setDuplicate(duplicate ? { ...duplicate, name: e.target.value } : duplicate)}
          />
          <Input
            label="Version note (optional)"
            value={duplicate?.note ?? ''}
            onChange={(e) => setDuplicate(duplicate ? { ...duplicate, note: e.target.value } : duplicate)}
          />
        </div>
      </Modal>

      <Modal
        open={rollbackOpen}
        onClose={() => setRollbackOpen(false)}
        size="sm"
        title="Roll back to an earlier version"
        description="Republishes an immutable snapshot. Draft versions are not listed."
        footer={
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setRollbackOpen(false)} disabled={busy}>Cancel</Button>
            <Button size="sm" onClick={() => void rollback()} isLoading={busyKey === 'rollback'} disabled={busy}>Roll back</Button>
          </div>
        }
      >
        <SelectField
          label="Version"
          value={rollbackVersion}
          onChange={setRollbackVersion}
          options={rollbackCandidates.map((v) => ({ value: String(v.version), label: `v${v.version}${v.note ? ` - ${v.note}` : ''}` }))}
        />
        {rollbackCandidates.length === 0 ? <p className="mt-2 text-xs text-slate-500">No earlier published version is available to roll back to.</p> : null}
      </Modal>

      <ConfirmDialog
        open={!!pending}
        onClose={() => setPending(null)}
        onConfirm={() => { const next = pending; setPending(null); if (next) void next.run(); }}
        title={pending?.title ?? ''}
        message={pending?.message ?? ''}
        confirmLabel={pending?.confirmLabel ?? 'Confirm'}
      />
    </div>
  );
}