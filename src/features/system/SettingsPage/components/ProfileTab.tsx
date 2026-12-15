"use client";
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';
import { CheckCircle2, Circle, User as UserIcon, Briefcase, GraduationCap, Link2, Upload, Sparkles, FileCheck2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/Progress';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/stores/auth-store';
import { useGamifyStore } from '@/stores/gamify-store';
import { authService, type AuthUser } from '@/services/auth.service';
import { apiErrorMessage } from '@/lib/http';
import { computeProfileCompletion, type CompletionItemResult } from '@/features/system/SettingsPage/components/profileCompletion';
import PrefillReview, { type ExtractedProfile, type PrefillKey, type PrefillPatch } from '@/features/system/SettingsPage/components/PrefillReview';
import {
  PersonalSection, TargetRoleAndSkillsSection,
  EducationSection, LinksSection,
  type ProfileUser,
} from '@/features/system/SettingsPage/components/ProfileSections';

/** One pending resume-parse review (until applied or dismissed). */
interface ReviewState {
  fileName: string;
  source: string;
  extracted: ExtractedProfile;
  confidence?: Partial<Record<PrefillKey, number>>;
}

const MOBILE_TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'personal', label: 'Basics' },
  { id: 'roleAndSkills', label: 'Target Role & Skills' },
  { id: 'education', label: 'Education' },
  { id: 'links', label: 'Links' },
];

const SECTION_META = [
  { id: 'personal', label: 'Basics', icon: UserIcon },
  { id: 'roleAndSkills', label: 'Target Role & Skills', icon: Briefcase },
  { id: 'education', label: 'Education', icon: GraduationCap },
  { id: 'links', label: 'Links', icon: Link2 },
];

export function ProfileTab() {
  const router = useRouter();
  const { user, fetchProfile } = useAuthStore();
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [prefill, setPrefill] = useState<PrefillPatch | null>(null);
  const [review, setReview] = useState<ReviewState | null>(null);
  const [parsing, setParsing] = useState(false);
  const [mobileTab, setMobileTab] = useState('overview');
  const [dragActive, setDragActive] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const completion = useMemo(() => computeProfileCompletion(user || {}), [user]);
  const missingBySection = useMemo(() => {
    const map: Record<string, CompletionItemResult[]> = {};
    for (const m of completion.missing) {
      if (!map[m.section]) map[m.section] = [];
      map[m.section].push(m);
    }
    return map;
  }, [completion]);

  const startEdit = (id: string) => setEditing(id);
  const cancelEdit = () => {
    setEditing(null);
    setPrefill(null);
  };

  const saveSection = async (payload?: Record<string, unknown>) => {
    setSaving(true);
    try {
      const updated = await authService.updateProfile(payload ?? {});
      if (updated) {
        const userObj = (updated && typeof updated === 'object' && 'user' in updated ? (updated as Record<string, unknown>).user : updated);
        if (userObj) {
          useAuthStore.getState().setUser(userObj as AuthUser);
        }
      }
      await fetchProfile();
      // Refresh XP/streak/level immediately so the chrome reflects any
      // profile_complete or skills_update XP awarded by the PATCH endpoint.
      void useGamifyStore.getState().refreshProgress();
      setPrefill(null);
      setEditing(null);
      router.refresh();
      toast.success('Profile saved successfully');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not save your profile'));
    } finally {
      setSaving(false);
    }
  };

  const processResumeFile = async (picked: File) => {
    if (!picked) return;
    const name = picked.name.toLowerCase();
    if (!name.endsWith('.pdf') && !name.endsWith('.docx') && !name.endsWith('.txt')) {
      toast.error('Please upload a PDF, Word (.docx), or TXT resume file.');
      return;
    }
    setParsing(true);
    try {
      const data = await authService.parseProfileResume(picked);
      const extracted = (data?.extracted ?? {}) as ExtractedProfile;
      const hasAnything =
        (['name', 'phone', 'location', 'target_role', 'bio', 'degree', 'college', 'graduation_year'] as const).some(
          (k) => extracted[k],
        ) || (extracted.skills || []).length > 0;
      if (!hasAnything) {
        toast.error('No usable profile details found in that file. Please try another resume.');
        return;
      }
      setReview({
        fileName: picked.name,
        source: typeof data?.source === 'string' ? data.source : 'heuristic',
        extracted,
        confidence: (data?.confidence ?? {}) as Partial<Record<PrefillKey, number>>,
      });
      toast.success('Resume parsed successfully! Review the extracted fields.');
    } catch (err) {
      toast.error(apiErrorMessage(err, 'Could not extract information from this resume'));
    } finally {
      setParsing(false);
    }
  };

  // Resume → auto-fill: parse, REVIEW explicitly, then seed the edit forms.
  const handleParseFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const picked = e.target.files?.[0];
    e.target.value = '';
    if (picked) await processResumeFile(picked);
  };

  const handleDrag = (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    const droppedFile = e.dataTransfer.files?.[0];
    if (droppedFile) await processResumeFile(droppedFile);
  };

  const applyReview = (accepted: PrefillPatch) => {
    setPrefill(accepted);
    setReview(null);
    if (!editing) {
      setEditing('personal');
    }
    toast.success('Extracted details applied to profile fields! Review and save each section.');
  };

  const goSection = (section: string) => {
    // Education has no dedicated mobile tab - reveal it via Overview.
    const tab = section === 'education' ? 'overview' : section;
    setMobileTab(tab);
    requestAnimationFrame(() => {
      document.getElementById(`profile-section-${section}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const initials = user?.name?.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'CS';
  const profileUser = (user ?? {}) as ProfileUser;

  const suggestedSections = useMemo(() => {
    const s = new Set<string>();
    if (!prefill) return s;
    if (Object.keys(prefill.personal || {}).length) s.add('personal');
    if (Object.keys(prefill.professional || {}).length || (prefill.skills?.current || []).length) {
      s.add('roleAndSkills');
    }
    if (Object.keys(prefill.education || {}).length) s.add('education');
    return s;
  }, [prefill]);

  const withEditing = (id: string) => ({
    editing: editing === id,
    onEdit: () => startEdit(id),
    onCancel: cancelEdit,
    onSave: saveSection,
    saving,
    suggested: suggestedSections.has(id),
  });

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[300px_minmax(0,1fr)]">
      {/* Left: profile summary rail */}
      <div className="space-y-5 lg:sticky lg:top-2 lg:self-start">
        <Card className="rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md p-5 text-center shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-2xl font-extrabold text-white shadow-md shadow-indigo-500/20">
            {initials}
          </div>
          <h3 className="mt-3 text-lg font-extrabold text-[#0F172A] break-words">{user?.name || 'Your Name'}</h3>
          {typeof user?.target_role === 'string' && user.target_role && (
            <p className="text-xs font-semibold text-[#4F46E5] mt-0.5 break-words">{user.target_role}</p>
          )}
          <p className="mt-1 text-xs text-[#64748B] break-all">{user?.email}</p>
          {typeof user?.location === 'string' && user.location && (
            <p className="text-xs text-[#64748B] break-words">{user.location}</p>
          )}
          <div className="mt-4 border-t border-indigo-100/70 pt-4 text-left">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold text-[#0F172A]">Profile Completion</p>
              <Badge color={completion.pct >= 100 ? 'green' : completion.pct >= 60 ? 'blue' : 'yellow'} size="xs">
                {completion.pct}%
              </Badge>
            </div>
            <ProgressBar value={completion.pct} color="accent" size="sm" className="mt-2" />
            {completion.missing.length > 0 ? (
              <div className="mt-3.5 space-y-1.5">
                {completion.missing.slice(0, 5).map((m) => (
                  <button
                    key={`${m.section}-${m.key}`}
                    type="button"
                    onClick={() => goSection(m.section)}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs text-[#475569] hover:bg-indigo-50/70 hover:text-[#0F172A] transition-colors cursor-pointer"
                  >
                    <Circle className="h-3 w-3 shrink-0 text-[#2563EB]" aria-label="Incomplete" />
                    <span className="truncate">{m.label}</span>
                  </button>
                ))}
                <Button
                  variant="gradient"
                  size="sm"
                  pill
                  fullWidth
                  onClick={() => goSection(completion.missing[0].section)}
                  className="mt-2"
                >
                  Complete Profile
                </Button>
              </div>
            ) : (
              <div className="mt-3.5 flex items-center gap-2 rounded-2xl bg-emerald-100/70 p-3 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>Profile 100% complete — all workspace features unlocked!</span>
              </div>
            )}
          </div>
        </Card>

        {/* Desktop anchor nav */}
        <Card className="hidden p-2 lg:block rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          {SECTION_META.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => goSection(id)}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#475569] transition-colors hover:bg-indigo-50/70 hover:text-[#0F172A] cursor-pointer"
            >
              <Icon className="h-4 w-4 text-[#2563EB]" />
              {label}
              {(missingBySection[id]?.length || 0) > 0 && (
                <span className="ml-auto rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-[#4F46E5]">
                  {missingBySection[id].length}
                </span>
              )}
            </button>
          ))}
        </Card>
      </div>

      {/* Right: sections */}
      <div className="min-w-0 space-y-5">
        {/* Smart Resume Auto-Fill Banner */}
        <Card
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={cn(
            'rounded-[20px] border p-5 transition-all backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]',
            dragActive
              ? 'border-[#2563EB] bg-indigo-50/75'
              : 'border-indigo-100/80 bg-gradient-to-br from-indigo-50/90 via-purple-50/75 to-white/95 hover:border-indigo-300'
          )}
        >
          <input
            ref={uploadInputRef}
            type="file"
            accept=".pdf,.docx,.txt"
            onChange={handleParseFile}
            className="hidden"
            aria-label="Upload resume to auto-fill profile"
          />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] to-[#6D28D9] text-white shadow-sm">
                <FileCheck2 className="h-5 w-5" />
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-extrabold text-[#0F172A]">Upload Resume to Auto-Fill Profile</h3>
                  <Badge color="purple" size="xs" className="font-semibold">
                    <Sparkles className="w-3 h-3 mr-1" /> Smart Extraction
                  </Badge>
                </div>
                <p className="text-xs text-[#475569] max-w-xl leading-relaxed">
                  Drop your resume in PDF, DOCX, or TXT format. AI extracts your role, education, and skills to populate your profile.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="gradient"
              pill
              size="sm"
              onClick={() => uploadInputRef.current?.click()}
              disabled={parsing}
              isLoading={parsing}
              className="w-full sm:w-auto shrink-0"
              icon={Upload}
            >
              {parsing ? 'Extracting Resume...' : 'Auto-Fill Resume'}
            </Button>
          </div>
        </Card>

        {review && (
          <PrefillReview
            fileName={review.fileName}
            source={review.source}
            extracted={review.extracted}
            confidence={review.confidence}
            onApply={applyReview}
            onCancel={() => setReview(null)}
          />
        )}
        {/* Mobile section tabs */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar lg:hidden" role="tablist" aria-label="Profile sections">
          {MOBILE_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={mobileTab === t.id}
              onClick={() => setMobileTab(t.id)}
              className={cn(
                'shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer',
                mobileTab === t.id
                  ? 'bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-sm'
                  : 'border border-indigo-100 bg-white/90 text-[#475569] hover:text-[#0F172A]',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        {(mobileTab === 'overview' || mobileTab === 'personal') && (
          <PersonalSection user={profileUser} prefill={prefill} {...withEditing('personal')} />
        )}
        {(mobileTab === 'overview' || mobileTab === 'roleAndSkills') && (
          <TargetRoleAndSkillsSection user={profileUser} prefill={prefill} {...withEditing('roleAndSkills')} />
        )}
        {(mobileTab === 'overview' || mobileTab === 'education') && (
          <EducationSection user={profileUser} prefill={prefill} {...withEditing('education')} />
        )}
        {(mobileTab === 'overview' || mobileTab === 'links') && (
          <LinksSection user={profileUser} {...withEditing('links')} />
        )}
      </div>
    </div>
  );
}
