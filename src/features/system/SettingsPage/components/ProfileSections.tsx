"use client";
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import toast from 'react-hot-toast';
import {
  User as UserIcon, Briefcase, GraduationCap,
  FileText, Link2, X,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Dropdown } from '@/components/ui/Dropdown';
import { cn } from '@/lib/cn';
import type { PrefillPatch } from '@/features/system/SettingsPage/components/PrefillReview';
import { skillService } from '@/services/skill.service';

const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced'];

const inputCls = 'w-full max-w-full min-w-0 box-border rounded-xl border border-indigo-100 bg-white/90 px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 transition-all';

/* ── Shared types ──────────────────────────────────────── */

/** A skill entry as stored on the profile (plain string or leveled object). */
export interface ProfileSkill {
  name: string;
  level?: string | null;
}

/** The profile fields this hub edits (subset of the API `/me` payload). */
export interface ProfileUser {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  target_role?: string | null;
  current_skills?: Array<string | ProfileSkill>;
  education_status?: string | null;
  degree?: string | null;
  college?: string | null;
  graduation_year?: string | number | null;
  linkedin_url?: string | null;
  github_url?: string | null;
}

/** Save hook ProfileTab threads through the sections (payload comes from the form). */
type SaveHandler = (payload?: Record<string, unknown>) => void;

/** Action props each section forwards to its shell. */
interface SectionShell {
  onEdit?: () => void;
  onCancel?: () => void;
  onSave?: SaveHandler;
  saving?: boolean;
  suggested?: boolean;
  hideActions?: boolean;
}

interface ShellProps extends SectionShell {
  id: string;
  title: string;
  subtitle: string;
  icon?: LucideIcon;
  done?: boolean;
  editing?: boolean;
  children?: ReactNode;
}

type FieldEvent = ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>;

/** Per-section edit-form state. The index signature absorbs prefill spreads. */
interface PersonalForm {
  name: string;
  phone: string;
  location: string;
  [key: string]: unknown;
}

interface EducationForm {
  education_status: string;
  degree: string;
  college: string;
  graduation_year: string | number;
  [key: string]: unknown;
}

interface LinksForm {
  linkedin_url: string;
  github_url: string;
  [key: string]: unknown;
}

export interface PersonalSectionProps extends SectionShell {
  user: ProfileUser;
  editing: boolean;
  prefill?: PrefillPatch | null;
}

export interface EducationSectionProps extends SectionShell {
  user: ProfileUser;
  editing: boolean;
  prefill?: PrefillPatch | null;
}

export interface LinksSectionProps extends SectionShell {
  user: ProfileUser;
  editing: boolean;
}

function Shell({ id, title, subtitle, icon: Icon = FileText, done, editing, onEdit, onCancel, onSave, saving, hideActions, suggested, children }: ShellProps) {
  return (
    <Card id={`profile-section-${id}`} className="scroll-mt-4 rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-5 sm:p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-indigo-100/70">
        <CardTitle className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-[#2563EB]">
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <span className="text-base font-extrabold text-[#0F172A] break-words">{title}</span>
            <span className="mt-0.5 block text-xs font-normal text-[#475569] break-words">{subtitle}</span>
          </div>
        </CardTitle>
        <span className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          {done && <Badge color="green" size="xs">Complete</Badge>}
          {suggested && !done && <Badge color="blue" size="xs">Suggested</Badge>}
          {!hideActions && !editing && (
            <Button size="sm" variant="ai" pill onClick={onEdit} aria-label={`Edit ${title}`}>Edit</Button>
          )}
          {!hideActions && editing && (
            <>
              <Button size="sm" variant="secondary" pill onClick={onCancel}>Cancel</Button>
              <Button size="sm" variant="gradient" pill isLoading={saving} onClick={() => onSave?.()}>Save Changes</Button>
            </>
          )}
        </span>
      </div>
      <CardContent className="mt-4 p-0">{children}</CardContent>
    </Card>
  );
}

function Row({ label, value, placeholder = '-' }: { label: ReactNode; value?: ReactNode; placeholder?: ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-3 py-2.5 min-w-0">
      <span className="text-xs font-medium text-slate-500 shrink-0 sm:w-32">{label}</span>
      <span className={cn('text-sm sm:text-right break-all sm:break-words font-medium min-w-0', value ? 'text-slate-900' : 'text-slate-400')}>{value || placeholder}</span>
    </div>
  );
}

function Field({ label, required, children, hint }: { label: ReactNode; required?: boolean; children?: ReactNode; hint?: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-semibold text-slate-700">
        {label}{required && <span className="ml-0.5 text-red-500">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-slate-500 leading-relaxed">{hint}</p>}
    </div>
  );
}

export function SkillChips({ skills, onRemove, onLevel }: {
  skills?: ReadonlyArray<string | ProfileSkill>;
  onRemove?: (name: string) => void;
  onLevel?: (name: string, level: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {(skills || []).map((s) => {
        const name = typeof s === 'string' ? s : s.name;
        const level = typeof s === 'string' ? null : s.level;
        return (
          <span key={String(name).toLowerCase()} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/80 py-1 pl-3 pr-2 text-xs font-medium text-slate-800">
            <span>{name}</span>
            {onLevel && (
              <Dropdown
                size="sm"
                value={level || 'Beginner'}
                onChange={(val) => onLevel(name, val)}
                ariaLabel={`Proficiency for ${name}`}
                options={SKILL_LEVELS}
              />
            )}
            {!onLevel && level && <span className="text-[11px] font-semibold text-[#2563EB]">· {level}</span>}
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(name)}
                aria-label={`Remove ${name}`}
                className="rounded-md p-0.5 text-slate-400 hover:bg-red-100 hover:text-red-600 transition-colors ml-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </span>
        );
      })}
    </div>
  );
}

export function SkillAutocompleteInput({
  value,
  onChange,
  onAdd,
  suggestions,
  loading,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  onAdd: (name: string) => void;
  suggestions: { id: number; name: string }[];
  loading: boolean;
  placeholder: string;
}) {
  const [showSuggestions, setShowSuggestions] = useState(false);

  const commitPending = (val: string) => {
    if (!val.trim()) return;
    const parts = val.split(',').map((s) => s.trim()).filter(Boolean);
    for (const p of parts) {
      onAdd(p);
    }
    onChange('');
    setShowSuggestions(false);
  };

  return (
    <div className="relative">
      <input
        value={value}
        onChange={(e) => {
          const val = e.target.value;
          if (val.includes(',')) {
            commitPending(val);
          } else {
            onChange(val);
            setShowSuggestions(true);
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            commitPending(value);
          }
        }}
        onFocus={() => setShowSuggestions(true)}
        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
        placeholder={placeholder}
        className={inputCls}
      />
      {showSuggestions && (suggestions.length > 0 || loading) && (
        <div className="absolute z-50 mt-1.5 w-full max-h-48 overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg">
          {loading ? (
            <p className="px-3.5 py-2.5 text-xs text-slate-500">Searching skills catalog…</p>
          ) : (
            suggestions.map((s) => (
              <button
                key={s.id}
                type="button"
                className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-800 hover:bg-slate-50 hover:text-[#2563EB] transition-colors"
                onMouseDown={(e) => { e.preventDefault(); onAdd(s.name); onChange(''); }}
              >
                {s.name}
              </button>
            ))
          )}
          {value.trim() && !loading && suggestions.length === 0 && (
            <button
              type="button"
              className="w-full px-3.5 py-2 text-left text-xs font-semibold text-[#2563EB] hover:bg-slate-50 transition-colors"
              onMouseDown={(e) => { e.preventDefault(); onAdd(value.trim()); onChange(''); }}
            >
              Add &quot;{value.trim()}&quot;
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Basics ───────────────────────────────────────────── */
export function PersonalSection({ user, editing, prefill, ...shell }: PersonalSectionProps) {
  const seed = (): PersonalForm => ({
    name: user.name || '', phone: user.phone || '', location: user.location || '',
    ...(prefill?.personal || {}),
  } as PersonalForm);
  const [form, setForm] = useState<PersonalForm | null>(null);
  const cur = editing ? (form ?? seed()) : null;
  const set = (k: keyof PersonalForm) => (e: FieldEvent) =>
    setForm((p) => ({ ...(p ?? seed()), [k]: e.target.value }) as PersonalForm);
  const done = !!(user.name || user.email);

  return (
    <Shell icon={UserIcon} id="personal" title="Basics" subtitle="Who you are" done={done} editing={editing} {...shell}
      onSave={() => cur && shell.onSave?.({ name: cur.name, phone: cur.phone, location: cur.location })}>
      {!editing || !cur ? (
        <div className="divide-y divide-slate-100">
          <Row label="Full name" value={user.name} />
          <Row label="Email" value={user.email} />
          <Row label="Phone" value={user.phone} />
          <Row label="Location" value={user.location} />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Full Name" required><input className={inputCls} value={cur.name} onChange={set('name')} autoComplete="name" /></Field>
          <Field label="Email"><input className={inputCls} value={user.email || ''} disabled /></Field>
          <Field label="Phone Number" required><input className={inputCls} value={cur.phone} onChange={set('phone')} inputMode="tel" placeholder="+91 98765 43210" /></Field>
          <Field label="Location" required><input className={inputCls} value={cur.location} onChange={set('location')} placeholder="Salem, India" /></Field>
        </div>
      )}
    </Shell>
  );
}

/* ── Target Role & Existing Skills (Merged Single Card) ─────────────────── */
export interface TargetRoleAndSkillsSectionProps extends SectionShell {
  user: ProfileUser;
  editing: boolean;
  prefill?: PrefillPatch | null;
}

interface RoleAndSkillsForm {
  target_role: string;
  current: ProfileSkill[];
  [key: string]: unknown;
}

function buildRoleAndSkillsSeed(user: ProfileUser, prefill?: PrefillPatch | null): RoleAndSkillsForm {
  const userObj = user as Record<string, unknown>;
  const rawSkills =
    user.current_skills ||
    (userObj.existingSkills as unknown[]) ||
    (userObj.skills as unknown[]) ||
    (userObj.userSkills as unknown[]) ||
    ((userObj.careerTarget as { skills?: string[] } | null)?.skills) ||
    [];
  const existing = (Array.isArray(rawSkills) ? rawSkills : [])
    .map((s: unknown) => {
      if (typeof s === 'string') return { name: s, level: 'Beginner' };
      if (s && typeof s === 'object') {
        const obj = s as { name?: string; skillName?: string; skill?: { name?: string }; level?: string };
        const name = obj.name || obj.skillName || obj.skill?.name || '';
        return { name, level: obj.level || 'Beginner' };
      }
      return { name: '', level: 'Beginner' };
    })
    .filter((s: ProfileSkill) => s.name.trim().length > 0);

  const prefilled = prefill?.skills?.current || [];
  const mergedMap = new Map<string, ProfileSkill>();
  for (const s of existing) {
    mergedMap.set(s.name.toLowerCase().trim(), s);
  }
  for (const s of prefilled) {
    const key = s.name.toLowerCase().trim();
    if (!mergedMap.has(key)) {
      mergedMap.set(key, s);
    }
  }
  const targetRole =
    user.target_role ||
    (userObj.targetRole as string) ||
    ((userObj.careerTarget as { targetRole?: string } | null)?.targetRole) ||
    prefill?.professional?.target_role ||
    '';

  return {
    target_role: targetRole,
    current: Array.from(mergedMap.values()),
  };
}

export function TargetRoleAndSkillsSection({ user, editing, prefill, ...shell }: TargetRoleAndSkillsSectionProps) {
  const getSeed = (): RoleAndSkillsForm => buildRoleAndSkillsSeed(user, prefill);
  const [form, setForm] = useState<RoleAndSkillsForm | null>(null);
  const cur = editing ? (form ?? getSeed()) : null;

  // React to prefill changes
  const prevPrefillRef = useRef(prefill);
  useEffect(() => {
    if (prefill && prefill !== prevPrefillRef.current) {
      prevPrefillRef.current = prefill;
      setForm((p) => {
        const base = p ?? buildRoleAndSkillsSeed(user, prefill);
        const incoming = prefill.skills?.current || [];
        const map = new Map<string, ProfileSkill>();
        for (const s of base.current) {
          map.set(s.name.toLowerCase().trim(), s);
        }
        for (const s of incoming) {
          const key = s.name.toLowerCase().trim();
          if (!map.has(key)) map.set(key, s);
        }
        return {
          ...base,
          target_role: prefill.professional?.target_role || base.target_role,
          current: Array.from(map.values()),
        };
      });
    }
  }, [prefill, user]);

  // Skill autocomplete logic
  const [draftCur, setDraftCur] = useState('');
  const [suggestions, setSuggestions] = useState<{ id: number; name: string }[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  const fetchSuggestions = (query: string) => {
    if (debounceTimer.current) clearTimeout(debounceTimer.current);
    if (!query.trim() || query.length < 2) {
      setSuggestions([]);
      setSuggestionsLoading(false);
      return;
    }
    setSuggestionsLoading(true);
    debounceTimer.current = setTimeout(async () => {
      try {
        const res = await skillService.search(query.trim());
        setSuggestions(res.slice(0, 8));
      } catch {
        setSuggestions([]);
      } finally {
        setSuggestionsLoading(false);
      }
    }, 250);
  };

  const onCurDraftChange = (v: string) => {
    setDraftCur(v);
    fetchSuggestions(v);
  };

  const addCur = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setForm((p) => {
      const base = p ?? getSeed();
      if (base.current.some((s: ProfileSkill) => s.name.toLowerCase() === trimmed.toLowerCase())) {
        toast.error(`Skill "${trimmed}" is already in your profile list`);
        return base;
      }
      return {
        ...base,
        current: [...base.current, { name: trimmed, level: 'Beginner' }],
      };
    });
    setDraftCur('');
    setSuggestions([]);
  };

  const userObj = user as Record<string, unknown>;
  const targetRoleVal =
    user.target_role ||
    (userObj.targetRole as string) ||
    ((userObj.careerTarget as { targetRole?: string } | null)?.targetRole) ||
    '';
  const rawCurrentSkills =
    user.current_skills ||
    (userObj.existingSkills as unknown[]) ||
    (userObj.skills as unknown[]) ||
    (userObj.userSkills as unknown[]) ||
    [];
  const currentSkillsList: ProfileSkill[] = (Array.isArray(rawCurrentSkills) ? rawCurrentSkills : [])
    .map((s: unknown) => {
      if (typeof s === 'string') return { name: s, level: 'Beginner' };
      if (s && typeof s === 'object') {
        const obj = s as { name?: string; skillName?: string; skill?: { name?: string }; level?: string };
        const name = obj.name || obj.skillName || obj.skill?.name || '';
        return { name, level: obj.level || 'Beginner' };
      }
      return { name: '', level: 'Beginner' };
    })
    .filter((s: ProfileSkill) => s.name.trim().length > 0);

  const done = Boolean(targetRoleVal.trim().length > 0 && currentSkillsList.length > 0);

  return (
    <Shell
      icon={Briefcase}
      id="roleAndSkills"
      title="Target Role & Existing Skills"
      subtitle="Your career aspiration and current technical skill set (used directly in your Skill Tests)"
      done={done}
      editing={editing}
      {...shell}
      onSave={() => {
        if (!cur) return;
        const finalSkills = [...cur.current];

        // If user typed into the input without pressing Enter or picking autocomplete, auto-parse and add
        if (draftCur.trim()) {
          const parts = draftCur.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean);
          for (const p of parts) {
            if (!finalSkills.some((s) => s.name.toLowerCase() === p.toLowerCase())) {
              finalSkills.push({ name: p, level: 'Beginner' });
            }
          }
          setDraftCur('');
          setSuggestions([]);
        }

        if (!cur.target_role.trim()) {
          toast.error('Please specify your Target Role');
          return;
        }
        if (finalSkills.length === 0) {
          toast.error('Please add at least one Existing Skill');
          return;
        }

        const skillNames = finalSkills.map((s) => s.name.trim()).filter(Boolean);
        const formattedSkills = finalSkills.map((s) => ({ name: s.name.trim(), level: s.level || 'Beginner' }));

        shell.onSave?.({
          target_role: cur.target_role.trim(),
          targetRole: cur.target_role.trim(),
          current_skills: formattedSkills,
          existingSkills: skillNames,
          skills: formattedSkills,
        });
      }}
    >
      {!editing || !cur ? (
        <div className="divide-y divide-slate-100">
          {/* Target Role Row */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-3 py-2.5 min-w-0">
            <span className="text-xs font-medium text-slate-500 shrink-0 sm:w-32">Target Job Role</span>
            <span className="text-sm font-semibold text-slate-900 sm:text-right break-words min-w-0">{targetRoleVal || '-'}</span>
          </div>

          {/* Existing Skills Row */}
          <div className="py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-1.5">
              <span className="text-xs font-semibold text-slate-700">
                Existing Skills ({currentSkillsList.length})
              </span>
              {currentSkillsList.length > 0 && (
                <span className="text-[11px] font-semibold text-[#2563EB]">Included in Skill Tests</span>
              )}
            </div>
            <SkillChips skills={currentSkillsList} />
            {!currentSkillsList.length && (
              <p className="text-xs text-slate-500">No skills added yet - add the technologies you know to unlock your Skill Tests.</p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <Field label="Target Role" required hint="Your target job role (e.g., Full Stack Developer, Data Analyst, Cloud Engineer)">
            <input
              className={inputCls}
              value={cur.target_role}
              onChange={(e) => setForm((p) => ({ ...(p ?? getSeed()), target_role: e.target.value }))}
              placeholder="e.g. Full Stack Developer"
            />
          </Field>
          <Field label="Existing Skills" required hint="Type a skill and press Enter. Every single skill entered here will be evaluated in your Skill Test area.">
            <SkillChips
              skills={cur.current}
              onRemove={(name) => setForm((p) => ({ ...(p ?? getSeed()), current: (p ?? getSeed()).current.filter((s: ProfileSkill) => s.name.toLowerCase() !== name.toLowerCase()) }))}
              onLevel={(name, lvl) => setForm((p) => ({ ...(p ?? getSeed()), current: (p ?? getSeed()).current.map((s: ProfileSkill) => (s.name.toLowerCase() === name.toLowerCase() ? { ...s, level: lvl } : s)) }))}
            />
            <div className="mt-2.5">
              <SkillAutocompleteInput
                value={draftCur}
                onChange={onCurDraftChange}
                onAdd={addCur}
                suggestions={suggestions}
                loading={suggestionsLoading}
                placeholder="Type a skill (e.g. React, TypeScript, Python) and press Enter…"
              />
            </div>
          </Field>
        </div>
      )}
    </Shell>
  );
}

export const ProfessionalSection = TargetRoleAndSkillsSection;
export const SkillsSection = TargetRoleAndSkillsSection;
export type ProfessionalSectionProps = TargetRoleAndSkillsSectionProps;
export type SkillsSectionProps = TargetRoleAndSkillsSectionProps;

/* ── Education ────────────────────────────────────────── */
const EDUCATION_LEVELS = ['After 10th', 'After 12th', 'Diploma', 'Undergraduate', 'Graduate', 'Postgraduate'];

export function EducationSection({ user, editing, prefill, ...shell }: EducationSectionProps) {
  const seed = (): EducationForm => ({
    education_status: user.education_status || '', degree: user.degree || '', college: user.college || '',
    graduation_year: user.graduation_year || '', ...(prefill?.education || {}),
  } as EducationForm);
  const [form, setForm] = useState<EducationForm | null>(null);
  const cur = editing ? (form ?? seed()) : null;
  const set = (k: keyof EducationForm) => (e: FieldEvent) =>
    setForm((p) => ({ ...(p ?? seed()), [k]: e.target.value }) as EducationForm);
  const done = !!(user.education_status && user.degree && user.college && user.graduation_year);

  return (
    <Shell icon={GraduationCap} id="education" title="Education" subtitle="Your academic background" done={done} editing={editing} {...shell}
      onSave={() => cur && shell.onSave?.({
        education_status: cur.education_status, degree: cur.degree, college: cur.college,
        graduation_year: cur.graduation_year ? Number(cur.graduation_year) : undefined,
      })}>
      {!editing || !cur ? (
        <div className="divide-y divide-slate-100">
          <Row label="Level" value={user.education_status} />
          <Row label="Degree" value={user.degree} />
          <Row label="College" value={user.college} />
          <Row label="Graduation" value={user.graduation_year} />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Education Level" required>
              <Dropdown
                fullWidth
                value={cur.education_status}
                onChange={(v) =>
                  setForm((p) => ({ ...(p ?? seed()), education_status: v }) as EducationForm)
                }
                placeholder="Select education level"
                options={[
                  { value: '', label: 'Select…' },
                  ...EDUCATION_LEVELS.map((l) => ({ value: l, label: l })),
                ]}
              />
            </Field>
            <Field label="Degree" required><input className={inputCls} value={cur.degree} onChange={set('degree')} placeholder="B.Tech CSE" /></Field>
            <Field label="College / University" required><input className={inputCls} value={cur.college} onChange={set('college')} /></Field>
            <Field label="Graduation Year" required>
              <Dropdown
                fullWidth
                searchable
                value={String(cur.graduation_year ?? '')}
                onChange={(v) =>
                  setForm((p) => ({ ...(p ?? seed()), graduation_year: v }) as EducationForm)
                }
                placeholder="Select year"
                options={[
                  { value: '', label: 'Select…' },
                  ...Array.from({ length: 16 }, (_, i) => String(2035 - i)).map((y) => ({ value: y, label: y })),
                ]}
              />
            </Field>
          </div>
        </div>
      )}
    </Shell>
  );
}

/* ── Links ────────────────────────────────────────────── */
export function LinksSection({ user, editing, ...shell }: LinksSectionProps) {
  const seed = (): LinksForm => ({
    linkedin_url: user.linkedin_url || '', github_url: user.github_url || '',
  } as LinksForm);
  const [form, setForm] = useState<LinksForm | null>(null);
  const cur = editing ? (form ?? seed()) : null;
  const set = (k: keyof LinksForm) => (e: FieldEvent) =>
    setForm((p) => ({ ...(p ?? seed()), [k]: e.target.value }) as LinksForm);
  const done = !!(user.linkedin_url || user.github_url);

  const linkRow = (label: string, value?: string | null) => (
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-3 py-2.5 min-w-0">
      <span className="text-xs font-medium text-slate-500 shrink-0 sm:w-32">{label}</span>
      {value
        ? <a href={/^https?:/i.test(value) ? value : `https://${value}`} target="_blank" rel="noreferrer"
            className="text-sm text-[#2563EB] font-medium hover:underline break-all sm:text-right min-w-0 max-w-full">{value}</a>
        : <span className="text-sm text-slate-400">-</span>}
    </div>
  );

  return (
    <Shell icon={Link2} id="links" title="Social & Professional Links" subtitle="Where people find your work (strictly optional)" done={done} editing={editing} {...shell}
      onSave={() => cur && shell.onSave?.({
        linkedin_url: cur.linkedin_url, github_url: cur.github_url,
      })}>
      {!editing || !cur ? (
        <div className="divide-y divide-slate-100">
          {linkRow('LinkedIn', user.linkedin_url)}
          {linkRow('GitHub', user.github_url)}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="LinkedIn (Optional)"><input className={inputCls} value={cur.linkedin_url} onChange={set('linkedin_url')} placeholder="https://linkedin.com/in/…" /></Field>
          <Field label="GitHub (Optional)"><input className={inputCls} value={cur.github_url} onChange={set('github_url')} placeholder="https://github.com/username" /></Field>
        </div>
      )}
    </Shell>
  );
}
