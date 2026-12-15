"use client";
import { useEffect, useState, useMemo } from 'react';
import { Building2, Sliders, Video, Mic, Sparkles, Check, Search, GraduationCap, Briefcase, Award } from 'lucide-react';
import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Dropdown } from '@/components/ui/Dropdown';
import { cn } from '@/lib/cn';
import { dataService } from '@/services/data.service';
import type { RoleContentItem } from '@/types';

export type InterviewType = 'Behavioral' | 'Technical' | 'System Design' | 'HR & Culture Fit' | 'Mixed';
export type ExperienceCategory = 'Fresher' | '0–1 Year Experience' | 'More Than 1 Year Experience';
export type Tone = 'Professional' | 'Friendly' | 'Strict' | 'Encouraging';

export interface MockConfig {
  interviewType: InterviewType;
  role: string;
  experienceCategory: ExperienceCategory;
  difficulty?: string;
  tone: Tone;
}

export interface MockSetupProps {
  onStart: (cfg: MockConfig) => void;
  submitting?: boolean;
}

const TYPES: { value: InterviewType; label: string; desc: string }[] = [
  { value: 'Mixed', label: 'Mixed', desc: 'Balanced blend of technical, situational & behavioral questions' },
  { value: 'Technical', label: 'Technical', desc: 'Role-specific coding, framework depth, and problem-solving' },
  { value: 'System Design', label: 'System Design', desc: 'Architecture, APIs, databases, caching, and scalability' },
  { value: 'Behavioral', label: 'Behavioral', desc: 'STAR-format questions on teamwork, conflict, and ownership' },
  { value: 'HR & Culture Fit', label: 'HR & Culture Fit', desc: 'Career goals, motivation, work style, and alignment' },
];

const EXPERIENCE_CATEGORIES: {
  value: ExperienceCategory;
  title: string;
  icon: typeof GraduationCap;
  summary: string;
  focus: string;
}[] = [
  {
    value: 'Fresher',
    title: 'Fresher',
    icon: GraduationCap,
    summary: 'Graduates & Entry-Level Candidates',
    focus: 'Foundational concepts, data structures, coursework projects & core principles',
  },
  {
    value: '0–1 Year Experience',
    title: '0–1 Year Experience',
    icon: Briefcase,
    summary: 'Junior Engineers & Early Career',
    focus: 'Practical implementation, debugging, real-world tools, Git, and day-to-day delivery',
  },
  {
    value: 'More Than 1 Year Experience',
    title: 'More Than 1 Year Experience',
    icon: Award,
    summary: 'Mid to Senior Engineers',
    focus: 'System architecture, production incidents, scaling, trade-offs & technical ownership',
  },
];

const TONES: { value: Tone; label: string; desc: string }[] = [
  { value: 'Professional', label: 'Professional', desc: 'Standard formal corporate hiring manager' },
  { value: 'Friendly', label: 'Friendly', desc: 'Supportive, conversational, and encouraging tone' },
  { value: 'Strict', label: 'Strict', desc: 'High rigor, concise prompts, deep scrutiny on precision' },
  { value: 'Encouraging', label: 'Encouraging', desc: 'Constructive pacing with confidence-building follow-ups' },
];

const POPULAR_ROLES = [
  'Full Stack Developer',
  'Frontend Engineer',
  'Backend Developer',
  'DevOps Engineer',
  'Data Scientist',
  'Mobile App Developer',
  'Software Engineer',
  'Product Manager',
];

export default function MockSetup({ onStart, submitting }: MockSetupProps) {
  const [cfg, setCfg] = useState<MockConfig>({
    interviewType: 'Mixed',
    role: 'Software Engineer',
    experienceCategory: 'Fresher',
    tone: 'Professional',
  });

  const [availableRoles, setAvailableRoles] = useState<string[]>(POPULAR_ROLES);
  const [roleSearch, setRoleSearch] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Fetch verified roles from backend RoleCatalog
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const roles = await dataService.getRoles();
        if (!cancelled && Array.isArray(roles) && roles.length > 0) {
          const titles = roles
            .map((r: RoleContentItem) => r.title || (r as unknown as { name?: string }).name)
            .filter((t): t is string => Boolean(t && typeof t === 'string'));
          const merged = Array.from(new Set([...titles, ...POPULAR_ROLES]));
          setAvailableRoles(merged);
        }
      } catch {
        // Fallback to POPULAR_ROLES if backend API is temporarily offline
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredRoles = useMemo(() => {
    if (!roleSearch.trim()) return availableRoles.slice(0, 10);
    return availableRoles
      .filter((r) => r.toLowerCase().includes(roleSearch.toLowerCase()))
      .slice(0, 10);
  }, [availableRoles, roleSearch]);

  const selectRole = (role: string) => {
    setCfg((c) => ({ ...c, role }));
    setRoleSearch('');
    setIsDropdownOpen(false);
  };

  const selectedCategoryMeta = EXPERIENCE_CATEGORIES.find(
    (c) => c.value === cfg.experienceCategory,
  ) || EXPERIENCE_CATEGORIES[0];

  const handleStart = () => {
    onStart({
      ...cfg,
      difficulty: cfg.experienceCategory, // backwards-compatible echo
    });
  };

  return (
    <div className="space-y-5 fade-in">
      {/* Header Banner */}
      <div className="rounded-[20px] border border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 backdrop-blur-md p-5 sm:p-6 shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-1.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-md shadow-indigo-500/20">
                <Sliders className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold text-[#0F172A]">Configure Your Interview Session</h2>
                <p className="text-xs text-[#475569] leading-relaxed">
                  Customize target role, career stage, and interviewer persona to simulate a live hiring round.
                </p>
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 border border-indigo-100 px-3.5 py-1.5 text-xs font-bold text-[#4F46E5] shadow-2xs shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-[#8B5CF6]" /> Dynamic AI Interviewer
          </span>
        </div>
      </div>

      {/* Target Role Selector */}
      <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-5 sm:p-6 min-w-0">
        <CardTitle className="flex items-center gap-2.5 text-sm font-bold text-[#0F172A] pb-3 border-b border-indigo-100/70">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-100/80 text-[#2563EB]">
            <Building2 className="w-4 h-4" />
          </span>
          <span>Target Career Role</span>
        </CardTitle>
        <CardContent className="mt-4 space-y-4 p-0">
          <div className="relative">
            <label className="block text-xs font-semibold text-[#475569] mb-1.5">
              Select or type any target role
            </label>
            <div className="relative">
              <input
                type="text"
                value={cfg.role}
                onChange={(e) => {
                  setCfg((c) => ({ ...c, role: e.target.value }));
                  setRoleSearch(e.target.value);
                  setIsDropdownOpen(true);
                }}
                onFocus={() => setIsDropdownOpen(true)}
                placeholder="e.g. Full Stack Developer, Cloud Architect…"
                className="w-full max-w-full min-w-0 box-border px-4 py-2.5 pl-10 rounded-xl border border-indigo-100 bg-white/90 text-sm text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-[#2563EB] transition-all"
              />
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3.5" />
            </div>

            {/* Dropdown for role search */}
            {isDropdownOpen && filteredRoles.length > 0 && (
              <div
                className="absolute z-20 mt-1.5 w-full rounded-2xl border border-indigo-100 bg-white/95 backdrop-blur-md shadow-[0_12px_32px_rgba(99,102,241,0.12)] overflow-hidden py-1.5 max-h-56 overflow-y-auto"
                onMouseLeave={() => setIsDropdownOpen(false)}
              >
                {filteredRoles.map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => selectRole(role)}
                    className={cn(
                      'w-full text-left px-4 py-2 text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer',
                      cfg.role === role
                        ? 'bg-indigo-50 text-[#2563EB]'
                        : 'text-[#475569] hover:bg-indigo-50/50 hover:text-[#0F172A]',
                    )}
                  >
                    <span>{role}</span>
                    {cfg.role === role && <Check className="w-3.5 h-3.5 text-[#2563EB]" />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Quick role pills */}
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-2 block">Popular Roles</span>
            <div className="flex flex-wrap gap-2">
              {POPULAR_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => selectRole(role)}
                  className={cn(
                    'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer',
                    cfg.role === role
                      ? 'bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm shadow-indigo-500/20'
                      : 'bg-indigo-50/70 text-[#475569] border border-indigo-100 hover:bg-indigo-100/70 hover:text-[#0F172A]',
                  )}
                >
                  {role}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Experience Category Selector - Strictly 3 Categories */}
      <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-5 sm:p-6 min-w-0">
        <CardTitle className="flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[#0F172A] pb-3 border-b border-indigo-100/70">
          <div className="flex items-center gap-2.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-100/80 text-[#6D28D9]">
              <Briefcase className="w-4 h-4" />
            </span>
            <span>Experience Category</span>
          </div>
          <span className="rounded-full bg-indigo-50 px-3 py-0.5 text-[11px] font-semibold text-indigo-600">
            Select your career stage
          </span>
        </CardTitle>
        <CardContent className="mt-4 p-0">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {EXPERIENCE_CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = cfg.experienceCategory === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCfg((c) => ({ ...c, experienceCategory: cat.value }))}
                  className={cn(
                    'p-4 rounded-2xl border text-left transition-all relative flex flex-col justify-between cursor-pointer',
                    isSelected
                      ? 'border-indigo-400 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white shadow-[0_8px_24px_rgba(99,102,241,0.12)] ring-2 ring-indigo-500/20'
                      : 'border-indigo-100/80 bg-white/75 hover:border-indigo-200 hover:bg-indigo-50/30',
                  )}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2.5">
                      <div
                        className={cn(
                          'w-10 h-10 rounded-full flex items-center justify-center',
                          isSelected
                            ? 'bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm'
                            : 'bg-indigo-50 text-indigo-600',
                        )}
                      >
                        <Icon className="w-[18px] h-[18px]" />
                      </div>
                      {isSelected && (
                        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white shadow-xs">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-[#0F172A]">{cat.title}</h3>
                    <p className="text-[11px] font-semibold text-[#64748B] mt-0.5">{cat.summary}</p>
                  </div>
                  <p className="text-xs text-[#475569] mt-3 pt-2.5 border-t border-indigo-100/70 leading-relaxed">
                    {cat.focus}
                  </p>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Interview Format & Tone (Dropdown-First) */}
      <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)] p-5 sm:p-6 min-w-0">
        <CardTitle className="text-sm font-bold text-[#0F172A] pb-3 border-b border-indigo-100/70">
          Interview Format &amp; Interviewer Persona
        </CardTitle>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Dropdown
              label="Interview Type"
              fullWidth
              value={cfg.interviewType}
              onChange={(val) => setCfg((c) => ({ ...c, interviewType: val as InterviewType }))}
              options={TYPES.map((t) => ({
                value: t.value,
                label: t.label,
                description: t.desc,
              }))}
            />
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              {TYPES.find((t) => t.value === cfg.interviewType)?.desc}
            </p>
          </div>

          <div>
            <Dropdown
              label="Interviewer Persona & Tone"
              fullWidth
              value={cfg.tone}
              onChange={(val) => setCfg((c) => ({ ...c, tone: val as Tone }))}
              options={TONES.map((t) => ({
                value: t.value,
                label: t.label,
                description: t.desc,
              }))}
            />
            <p className="mt-1.5 text-[11px] text-[#64748B]">
              {TONES.find((t) => t.value === cfg.tone)?.desc}
            </p>
          </div>
        </div>
      </Card>

      {/* Session Focus Card */}
      <div className="rounded-2xl border border-indigo-100/80 bg-gradient-to-r from-indigo-50/85 via-purple-50/75 to-white/90 p-4 text-xs text-[#475569] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-[#2563EB] shrink-0">
            <Mic className="w-4 h-4 shrink-0" />
          </div>
          <span className="break-words min-w-0 leading-relaxed">
            Targeting <strong className="text-[#0F172A]">{cfg.role}</strong> at{' '}
            <strong className="text-[#0F172A]">{selectedCategoryMeta.title}</strong> depth. Voice-enabled with
            live speech recognition and instant AI evaluation.
          </span>
        </div>
        <span className="text-[11px] font-bold text-[#6D28D9] bg-white/90 px-3.5 py-1.5 rounded-full shrink-0 border border-indigo-100 self-start sm:self-auto">
          10 Sequential Questions · 15 Min Limit
        </span>
      </div>

      {/* Start Button */}
      <Button
        size="lg"
        variant="gradient"
        pill
        fullWidth
        isLoading={submitting}
        disabled={!cfg.role.trim() || submitting}
        icon={Video}
        onClick={handleStart}
        className="whitespace-normal break-words leading-snug"
      >
        Start {cfg.experienceCategory} {cfg.interviewType} Interview · {cfg.role.trim() || 'Role'} · {cfg.tone}
      </Button>
    </div>
  );
}