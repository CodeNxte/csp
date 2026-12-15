"use client";
import { useState } from 'react';
import { FileCheck, Check, X, Sparkles, AlertCircle } from 'lucide-react';
import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ProgressBar } from '@/components/ui/Progress';
import { cn } from '@/lib/cn';

/** The profile fields a resume parse can fill in. */
export type PrefillKey =
  | 'name'
  | 'phone'
  | 'location'
  | 'target_role'
  | 'degree'
  | 'college'
  | 'graduation_year'
  | 'skills';

/** What the parser extracted, plus per-field confidence. */
export interface ExtractedProfile {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  location?: string | null;
  target_role?: string | null;
  bio?: string | null;
  degree?: string | null;
  college?: string | null;
  graduation_year?: string | number | null;
  skills?: string[] | null;
}

/** The patch handed to the parent on apply. */
export interface PrefillPatch {
  personal: {
    name?: string | null;
    phone?: string | null;
    location?: string | null;
  };
  professional: {
    target_role?: string | null;
  };
  education: {
    degree?: string | null;
    college?: string | null;
    graduation_year?: string | number | null;
  };
  skills: {
    current: Array<{ name: string; level: string }>;
    target: string[];
  };
}

export interface PrefillReviewProps {
  fileName: string;
  /** 'ai' for the model path, anything else for the rule-based parser. */
  source: string;
  extracted: ExtractedProfile;
  /** Per-field confidence, 0-100. */
  confidence?: Partial<Record<PrefillKey, number>>;
  onApply: (patch: PrefillPatch) => void;
  onCancel: () => void;
}

const FIELD_LABELS: Record<PrefillKey, string> = {
  name: 'Full Name',
  phone: 'Phone Number',
  location: 'Location',
  target_role: 'Target Role',
  degree: 'Degree',
  college: 'College / University',
  graduation_year: 'Graduation Year',
  skills: 'Skills',
};

function displayValue(key: PrefillKey, extracted: ExtractedProfile): string {
  if (key === 'skills') return (extracted.skills || []).join(', ');
  const v = extracted[key];
  return v === null || v === undefined ? '' : String(v);
}

/**
 * Explicit review step for resume auto-fill. Nothing applies until the user
 * accepts fields here AND confirms each section - parse results never
 * write silently.
 */
export default function PrefillReview({
  fileName,
  source,
  extracted,
  confidence,
  onApply,
  onCancel,
}: PrefillReviewProps) {
  const PREFILL_KEYS: PrefillKey[] = [
    'name',
    'phone',
    'location',
    'target_role',
    'degree',
    'college',
    'graduation_year',
    'skills',
  ];
  const keys = PREFILL_KEYS.filter((k) => displayValue(k, extracted));
  const [accepted, setAccepted] = useState<Record<string, boolean>>(
    () => Object.fromEntries(keys.map((k) => [k, true])) as Record<string, boolean>,
  );
  const acceptedKeys = keys.filter((k) => accepted[k]);

  const apply = (): void => {
    const x = extracted;
    const skills = x.skills ?? [];
    const has = (k: PrefillKey): boolean => Boolean(accepted[k]) && Boolean(displayValue(k, extracted));
    onApply({
      personal: {
        ...(has('name') ? { name: x.name } : {}),
        ...(has('phone') ? { phone: x.phone } : {}),
        ...(has('location') ? { location: x.location } : {}),
      },
      professional: {
        ...(has('target_role') ? { target_role: x.target_role } : {}),
      },
      education: {
        ...(has('degree') ? { degree: x.degree } : {}),
        ...(has('college') ? { college: x.college } : {}),
        ...(has('graduation_year') ? { graduation_year: x.graduation_year } : {}),
      },
      skills: {
        current: has('skills')
          ? skills.slice(0, 30).map((s: string) => ({ name: s, level: 'Beginner' }))
          : [],
        target: has('skills') ? skills.slice(0, 30) : [],
      },
    });
  };

  return (
    <Card className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] p-4 sm:p-6 shadow-xs animate-fade-in">
      <CardTitle className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-[#EFF6FF] border border-[#EFF6FF]/80 text-[#2563EB] flex items-center justify-center shadow-xs">
            <FileCheck className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-900 break-words">Review Extracted Profile Details</h3>
            <p className="text-xs text-slate-500 break-words">Extracted from {fileName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge color={source === 'ai' ? 'purple' : 'gray'} size="xs" className="font-semibold">
            {source === 'ai' ? <Sparkles className="w-3 h-3 mr-1 text-[#2563EB]" /> : null}
            {source === 'ai' ? 'CareerSphereAI Parsed' : 'Rule-Based Parser'}
          </Badge>
        </div>
      </CardTitle>

      <CardContent className="mt-4 space-y-3.5">
        <div className="flex items-center gap-2 p-3 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] text-xs text-slate-600">
          <AlertCircle className="w-4 h-4 text-[#2563EB] shrink-0" />
          <span>
            Select the fields you wish to accept. Accepted fields will immediately auto-populate into your profile forms so you can review and save them. Missing fields remain blank for manual entry.
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          {keys.map((k: PrefillKey) => {
            const conf: number = confidence?.[k] ?? 0;
            const on = !!accepted[k];
            const isFullWidth = k === 'skills';
            return (
              <div
                key={k}
                className={cn(
                  'rounded-xl border p-3 transition-all',
                  isFullWidth ? 'sm:col-span-2' : '',
                  on
                    ? 'border-[#2563EB]/40 bg-[#2563EB]/[0.02] shadow-xs'
                    : 'border-slate-200/60 bg-[#F8FAFC]/50 opacity-60'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {FIELD_LABELS[k]}
                    </p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-900 line-clamp-3">
                      {displayValue(k, extracted)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setAccepted((a: Record<string, boolean>) => ({ ...a, [k]: !a[k] }))
                    }
                    aria-pressed={on}
                    aria-label={`${on ? 'Reject' : 'Accept'} ${FIELD_LABELS[k]}`}
                    className={cn(
                      'flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer',
                      on
                        ? 'border-emerald-500/30 bg-[#EFF6FF] text-[#1D4ED8]'
                        : 'border-slate-300 text-slate-500 hover:text-slate-800'
                    )}
                  >
                    {on ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
                    {on ? 'Accepted' : 'Excluded'}
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <ProgressBar
                    value={conf}
                    size="xs"
                    className="w-20"
                    color={conf >= 80 ? 'success' : conf >= 60 ? 'accent' : 'warning'}
                  />
                  <span className="text-[10px] text-slate-400">
                    {conf}% confidence
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 border-t border-slate-100 pt-3">
          <Button size="sm" variant="ghost" onClick={onCancel} className="text-slate-500 hover:text-slate-700 w-full sm:w-auto">
            Cancel
          </Button>
          <Button
            size="sm"
            disabled={!acceptedKeys.length}
            onClick={apply}
            className="w-full sm:w-auto bg-[#2563EB] hover:bg-[#2563EB] text-[#FFFFFF] font-semibold rounded-xl px-5 shadow-xs transition-all cursor-pointer"
          >
            Apply Extracted Details ({acceptedKeys.length})
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
