"use client";
import { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { ArrowLeft, X } from 'lucide-react';
import { Card, CardContent, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, type BadgeColor } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import { Tabs } from '@/components/ui/Tabs';
import { FilterSelect } from '@/features/admin/AdminDashboard/components/crmShared';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { LazyUserPerformanceTrendChart } from '@/features/admin/AdminDashboard/components/LazyCharts';
import adminService from '@/services/admin.service';

const TABS = [
  { id: 'profile', label: 'Profile' },
  { id: 'skills', label: 'Skills' },
  { id: 'performance', label: 'Performance' },
  { id: 'activity', label: 'Activity Timeline' },
  { id: 'resume', label: 'Resume' },
  { id: 'tests', label: 'Test History' },
];

const ACT_BADGE: Record<string, [BadgeColor, string]> = {
  login: ['blue', 'Login'], logout: ['gray', 'Logout'],
  aptitude_test: ['accent', 'Aptitude Test'], skill_test: ['purple', 'Skill Test'],
  vocab_practice: ['green', 'Vocabulary'], resume_update: ['orange', 'Resume'],
  profile_update: ['gray', 'Profile'], topic_completion: ['pink', 'Topic Complete'],
};

/** One activity-timeline entry. */
type UserActivity = {
  id: number | string;
  type: string;
  detail?: string;
  score?: number | null;
  duration?: string;
  status?: string;
  at: string;
  [key: string]: unknown;
};

/** One test-attempt row in the history table. */
type UserTest = {
  id: number | string;
  name: string;
  type: string;
  score: number;
  accuracy: number;
  questions: number;
  correct: number;
  duration: number;
  status: string;
  date: string;
  [key: string]: unknown;
};

/** The admin "360° user detail" payload. */
type UserDetail = {
  name: string;
  email: string;
  phone?: string | null;
  plan: string;
  status: string;
  targetRole: string;
  registeredAt: string;
  lastActiveAt: string;
  overallScore: number;
  aptitudeScore: number;
  skillScore: number;
  profileCompletion: number;
  streak?: number;
  dailyStreak?: number;
  xp?: number;
  activity?: UserActivity[];
  tests?: UserTest[];
  education?: { degree: string; institution: string; year: string | number }[];
  careerInterests?: string[];
  skills?: { name: string; level?: string | null; verified?: boolean }[];
  performanceTrend?: Record<string, unknown>[];
  strengths?: { label: string; score: number }[];
  weaknesses?: { label: string; score: number }[];
  resume?: { status?: string; title?: string; atsScore?: number; updatedAt?: string } | null;
  [key: string]: unknown;
};

interface UserDetailPanelProps {
  userId: number | string;
  onBack?: () => void;
}

export default function UserDetailPanel({ userId, onBack }: UserDetailPanelProps) {
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState('profile');
  const [actType, setActType] = useState('');
  // Skills editing state
  const [skillsEditing, setSkillsEditing] = useState(false);
  const [savingSkills, setSavingSkills] = useState(false);
  const [skillDraft, setSkillDraft] = useState('');
  const [skillSuggestions, setSkillSuggestions] = useState<{ id: number; name: string }[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function loadUserDetail() {
      try {
        setLoading(true);
        setLoadError(false);
        setUser(null); // clear previous candidate - never show stale data
        const res = await adminService.getUserDetail(userId);
        if (!cancelled) setUser((res.data || res) as UserDetail);
      } catch (err) {
        console.error('Failed to fetch candidate 360 degree detail:', err);
        if (!cancelled) setLoadError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    if (userId) loadUserDetail();
    return () => { cancelled = true; };
  }, [userId]);

  // Skills editing handlers (declared before any early return so hook order is stable)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const debouncedSkillSearch = useCallback((query: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!query.trim()) {
      setSkillSuggestions([]);
      return;
    }
    debounceRef.current = setTimeout(async () => {
      try {
        setSuggestionsLoading(true);
        // Search the common skill catalog via /api/skills
        const res = await fetch(`/api/skills?q=${encodeURIComponent(query)}&limit=10`);
        if (res.ok) {
          const data = await res.json();
          const skills = (data.data || data || []) as { id: number; name: string; normalizedName: string }[];
          setSkillSuggestions(skills);
        } else {
          setSkillSuggestions([]);
        }
      } catch {
        setSkillSuggestions([]);
      } finally {
        setSuggestionsLoading(false);
      }
    }, 200);
  }, []);

  if (loading) {
    return (
      <div className="space-y-5">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="w-4 h-4" /> Back to Users</Button>
        <GlobalLoader variant="section" label="Loading candidate profile…" />
      </div>
    );
  }

  if (loadError || !user) {
    return (
      <div className="space-y-5">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="w-4 h-4" /> Back to Users</Button>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-sm font-semibold text-slate-900">Could not load this profile</p>
            <p className="mt-1 text-xs text-slate-500">Check your connection and try again.</p>
            <Button
              size="sm"
              className="mt-4"
              onClick={() => {
                setLoading(true);
                setLoadError(false);
                adminService.getUserDetail(userId)
                  .then((res) => setUser((res.data || res) as UserDetail))
                  .catch(() => setLoadError(true))
                  .finally(() => setLoading(false));
              }}
            >
              Retry
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const activity = (user.activity || []).filter((a) => !actType || a.type === actType);
  const tests = user.tests || [];
  const testStats = {
    completed: tests.filter((t) => t.status === 'completed').length,
    avg: tests.length > 0 ? Math.round(tests.reduce((s, t) => s + t.score, 0) / tests.length) : 0,
    high: tests.length > 0 ? Math.max(...tests.map((t) => t.score)) : 0,
    low: tests.length > 0 ? Math.min(...tests.map((t) => t.score)) : 0,
    accuracy: tests.length > 0 ? Math.round(tests.reduce((s, t) => s + t.accuracy, 0) / tests.length) : 0,
  };

  const addSkill = (name: string) => {
    if (!user) return;
    const normalized = name.toLowerCase().trim();
    const exists = user.skills?.some((s) => s.name.toLowerCase() === normalized);
    if (exists) return;
    setUser((prev) => prev ? {
      ...prev,
      skills: [...(prev.skills || []), { name, level: 'Beginner', verified: false }]
    } : prev);
  };

  const removeSkill = (name: string) => {
    setUser((prev) => prev ? {
      ...prev,
      skills: (prev.skills || []).filter((s) => s.name.toLowerCase() !== name.toLowerCase())
    } : prev);
  };

  const updateSkillLevel = (name: string, level: string) => {
    setUser((prev) => prev ? {
      ...prev,
      skills: (prev.skills || []).map((s) =>
        s.name.toLowerCase() === name.toLowerCase() ? { ...s, level } : s
      )
    } : prev);
  };

  const saveSkills = async () => {
    if (!user) return;
    setSavingSkills(true);
    try {
      const skills = (user.skills || []).map((s) => ({ name: s.name, level: s.level || 'Beginner' }));
      await adminService.updateUserSkills(userId, skills);
      toast.success('Skills updated successfully');
      setSkillsEditing(false);
    } catch {
      toast.error('Failed to update skills');
    } finally {
      setSavingSkills(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft className="w-4 h-4" /> Back to Users</Button>
      </div>
      <Card>
        <CardContent className="flex flex-col sm:flex-row sm:items-center gap-4">
          <Avatar name={user.name} size="lg" />
          <div className="flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-xl font-bold text-slate-900">{user.name}</h2>
              <Badge color={user.status === 'active' ? 'green' : user.status === 'suspended' ? 'red' : 'yellow'} dot>{user.status}</Badge>
              <Badge color="accent">{user.plan}</Badge>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">{user.email} · {user.phone}</p>
            <p className="text-xs text-slate-500 mt-1">
              Target role: <span className="text-slate-900 font-medium">{user.targetRole}</span> · Joined {new Date(user.registeredAt).toLocaleDateString()} · Last active {new Date(user.lastActiveAt).toLocaleDateString()}
            </p>
          </div>
          <div className="flex gap-6 text-center">
            <div><p className="text-2xl font-bold text-slate-900">{String(user.id ?? "-")}</p><p className="text-[11px] text-slate-500 uppercase">User ID</p></div>
            <div><p className="text-2xl font-bold text-slate-900">{user.overallScore}</p><p className="text-[11px] text-slate-500 uppercase">Overall</p></div>
            <div><p className="text-2xl font-bold text-slate-900">{user.aptitudeScore}</p><p className="text-[11px] text-slate-500 uppercase">Aptitude</p></div>
            <div><p className="text-2xl font-bold text-slate-900">{user.skillScore}</p><p className="text-[11px] text-slate-500 uppercase">Skill</p></div>
            <div><p className="text-2xl font-bold text-slate-900">{user.dailyStreak || 0}</p><p className="text-[11px] text-slate-500 uppercase">Streak</p></div>
            <div><p className="text-2xl font-bold text-slate-900">{user.xp || 0}</p><p className="text-[11px] text-slate-500 uppercase">XP</p></div>
            <div><p className="text-2xl font-bold text-slate-900">{user.profileCompletion}%</p><p className="text-[11px] text-slate-500 uppercase">Profile</p></div>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-1 shadow-card">
        <Tabs tabs={TABS} active={tab} onChange={setTab} variant="underline" />
      </div>

      {/* PROFILE */}
      {tab === 'profile' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <Card>
            <CardTitle>Account Information</CardTitle>
            <CardContent className="space-y-2 text-sm">
              {[
                ['Name', user.name],
                ['Email', user.email],
                ['Phone', user.phone],
                ['Plan', user.plan],
                ['Status', user.status],
                ['Target Role', user.targetRole],
                ['Profile Completion', `${user.profileCompletion}%`],
                ['Current Streak', `${user.streak || 0} days`],
                ['Registered', new Date(user.registeredAt).toLocaleString()],
                ['Last Active', new Date(user.lastActiveAt).toLocaleString()],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between border-b border-[#E2E8F0]/40 pb-1.5">
                  <span className="text-slate-500">{k}</span><span className="text-slate-900 font-medium">{v}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardTitle>Education & Career</CardTitle>
            <CardContent className="space-y-3 text-sm">
              {(user.education || []).map((e) => (
                <div key={e.degree} className="rounded-lg border border-[#E2E8F0] p-3">
                  <p className="font-semibold text-slate-900">{e.degree}</p>
                  <p className="text-xs text-slate-500">{e.institution} · {e.year}</p>
                </div>
              ))}
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500 mb-1">Career Interests</p>
                <div className="flex flex-wrap gap-1.5">{(user.careerInterests || []).map((i) => <Badge key={i} color="accent" size="sm">{i}</Badge>)}</div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500 mb-1">Skills</p>
                <div className="space-y-1.5">
                  {(user.skills || []).map((s) => {
                    // level is Beginner/Intermediate/Advanced (or null when the
                    // skill came from resume extraction with no rated level).
                    const pct = s.level === 'Advanced' ? 100 : s.level === 'Intermediate' ? 66 : s.level === 'Beginner' ? 33 : 0;
                    return (
                      <div key={s.name} className="flex items-center gap-2">
                        <span className="text-xs text-slate-500 w-28 truncate" title={s.verified ? `${s.name} (verified)` : s.name}>
                          {s.name}{s.verified ? ' ✓' : ''}
                        </span>
                        <div className="h-1.5 flex-1 rounded-full bg-slate-50/70 overflow-hidden">
                          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="text-xs text-slate-900 w-20 text-right">{s.level || 'Unrated'}</span>
                      </div>
                    );
                  })}
                  {(user.skills || []).length === 0 && (
                    <p className="text-xs text-slate-500">No skills recorded for this user.</p>
                  )}
                </div>
              </div>
</CardContent>
        </Card>
      </div>
    )}

      {/* SKILLS */}
      {tab === 'skills' && (
        <Card>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <CardTitle>Skills</CardTitle>
              {skillsEditing ? (
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setSkillsEditing(false)}>Cancel</Button>
                  <Button size="sm" isLoading={savingSkills} onClick={saveSkills}>Save Skills</Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" onClick={() => setSkillsEditing(true)}>Edit Skills</Button>
              )}
            </div>

            {!skillsEditing ? (
              <div className="space-y-3">
                <div>
                  <p className="mb-1.5 text-xs text-slate-500">Current Skills</p>
                  <div className="flex flex-wrap gap-2">
                    {(user.skills || []).map((s) => (
                      <span key={s.name} className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-slate-50/70 py-1 pl-3 pr-1.5 text-xs text-slate-900">
                          {s.name}
                          {s.level && <span className="rounded-full bg-[#FFFFFF] border border-[#E2E8F0] px-1 py-0.5 text-[10px] text-slate-500">{s.level}</span>}
                          {s.verified && <span className="text-[10px] text-success">✓</span>}
                        </span>
                    ))}
                    {(user.skills || []).length === 0 && (
                      <p className="text-xs text-slate-500">No skills recorded for this user.</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="mb-1.5 text-xs text-slate-500">Current Skills</p>
                  <div className="flex flex-wrap gap-2 mb-2">
                    {(user.skills || []).map((s) => (
                      <span key={s.name} className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-slate-50/70 py-1 pl-3 pr-1.5 text-xs text-slate-900">
                        {s.name}
                        <select
                          value={s.level || 'Beginner'}
                          onChange={(e) => updateSkillLevel(s.name, e.target.value)}
                          className="rounded-full bg-[#FFFFFF] border border-[#E2E8F0] px-1 py-0.5 text-[10px] text-slate-500 focus:outline-none"
                        >
                          <option>Beginner</option>
                          <option>Intermediate</option>
                          <option>Advanced</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => removeSkill(s.name)}
                          className="rounded-full p-0.5 text-slate-500 hover:bg-danger/10 hover:text-danger"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    {(user.skills || []).length === 0 && (
                      <p className="text-xs text-slate-500">No skills yet - add skills below.</p>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      value={skillDraft}
                      onChange={(e) => {
                        setSkillDraft(e.target.value);
                        debouncedSkillSearch(e.target.value);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ',') {
                          e.preventDefault();
                          if (skillDraft.trim()) {
                            addSkill(skillDraft.trim());
                            setSkillDraft('');
                          }
                        }
                      }}
                      onFocus={() => debouncedSkillSearch(skillDraft)}
                      placeholder="Type a skill and press Enter…"
                      className="w-full rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                    />
                    {(skillSuggestions.length > 0 || suggestionsLoading) && (
                      <div className="absolute z-50 mt-1 w-full max-h-48 overflow-auto rounded-lg border border-[#E2E8F0] bg-[#FFFFFF] shadow-lg">
                        {suggestionsLoading ? (
                          <p className="px-3 py-2 text-xs text-slate-500">Searching…</p>
                        ) : (
                          skillSuggestions.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50/80"
                              onMouseDown={(e) => {
                                e.preventDefault();
                                addSkill(s.name);
                                setSkillDraft('');
                              }}
                            >
                              {s.name}
                            </button>
                          ))
                        )}
                        {skillDraft.trim() && !suggestionsLoading && skillSuggestions.length === 0 && (
                          <button
                            type="button"
                            className="w-full px-3 py-2 text-left text-sm text-[#2563EB] hover:bg-slate-50/80"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              addSkill(skillDraft.trim());
                              setSkillDraft('');
                            }}
                          >
                            Create &quot;{skillDraft.trim()}&quot;
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* PERFORMANCE */}
      {tab === 'performance' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              ['Avg Score', testStats.avg],
              ['Highest', testStats.high],
              ['Lowest', testStats.low],
              ['Avg Accuracy', `${testStats.accuracy}%`],
            ].map(([k, v]) => (
              <Card key={k}><p className="text-[11px] uppercase tracking-wider text-slate-500">{k}</p><p className="mt-1 text-2xl font-bold text-slate-900">{v}</p></Card>
            ))}
          </div>
          <div className="grid lg:grid-cols-2 gap-4">
            <Card>
              <CardTitle>Performance Trend (Daily)</CardTitle>
              <CardContent className="h-60">
                <LazyUserPerformanceTrendChart data={user.performanceTrend || []} />
              </CardContent>
            </Card>
            <Card>
              <CardTitle>Strengths & Weaknesses</CardTitle>
              <CardContent className="space-y-3">
                <div>
                  <p className="text-xs font-semibold uppercase text-success mb-1.5">Strengths</p>
                  {(user.strengths || []).map((s) => (
                    <div key={s.label} className="flex items-center gap-2 mb-1.5">
                      <span className="text-xs text-slate-500 w-40">{s.label}</span>
                      <div className="h-1.5 flex-1 rounded-full bg-slate-50/70 overflow-hidden"><div className="h-full rounded-full bg-success" style={{ width: `${s.score}%` }} /></div>
                      <span className="text-xs text-slate-900 w-8 text-right">{s.score}</span>
                    </div>
                  ))}
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase text-danger mb-1.5">Weaknesses</p>
                  {(user.weaknesses || []).map((s) => (
                    <div key={s.label} className="flex items-center gap-2 mb-1.5">
                      <span className="text-xs text-slate-500 w-40">{s.label}</span>
                      <div className="h-1.5 flex-1 rounded-full bg-slate-50/70 overflow-hidden"><div className="h-full rounded-full bg-danger" style={{ width: `${s.score}%` }} /></div>
                      <span className="text-xs text-slate-900 w-8 text-right">{s.score}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* ACTIVITY TIMELINE */}
      {tab === 'activity' && (
        <Card>
          <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
            <CardTitle>Activity Timeline</CardTitle>
            <FilterSelect label="Type" value={actType} onChange={setActType} options={Object.keys(ACT_BADGE)} />
          </div>
          <ol className="relative border-l border-[#E2E8F0] ml-3 space-y-4">
            {activity.map((a) => {
              const [color, label]: [BadgeColor, string] = ACT_BADGE[a.type] || ['gray', a.type];
              return (
                <li key={a.id} className="ml-5">
                  <span className="absolute -left-[7px] mt-1.5 h-3.5 w-3.5 rounded-full border-2 border-bgSurfaceHi bg-accent" />
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge color={color} size="sm">{label}</Badge>
                    <span className="text-sm text-slate-900">{a.detail}</span>
                    {a.score != null && <Badge color="green" size="sm">Score {a.score}</Badge>}
                    {a.duration && <span className="text-[11px] text-slate-500">⏱ {a.duration}</span>}
                    <Badge color={a.status === 'success' ? 'green' : 'yellow'} size="xs">{a.status}</Badge>
                    <span className="text-[11px] text-slate-500 ml-auto">{new Date(a.at).toLocaleString()}</span>
                  </div>
                </li>
              );
            })}
            {activity.length === 0 && <li className="py-6 text-sm text-slate-500">No activities recorded for this candidate.</li>}
          </ol>
        </Card>
      )}

      {/* RESUME */}
      {tab === 'resume' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <Card>
            <div className="flex items-center justify-between mb-2">
              <CardTitle>Resume - {user.name}</CardTitle>
              <Badge color={user.resume?.status === 'completed' ? 'green' : 'yellow'} size="sm">{user.resume?.status || 'none'}</Badge>
            </div>
            <CardContent className="space-y-4 text-sm">
              <div>
                <p className="text-xs font-semibold uppercase text-slate-500 mb-1">Title & ATS Score</p>
                <p className="text-slate-900 font-semibold">{user.resume?.title || 'No resume uploaded'}</p>
                <p className="text-xs text-[#2563EB]">ATS Score: {user.resume?.atsScore || 0}%</p>
              </div>
              <p className="text-[11px] text-slate-500">Last updated {user.resume?.updatedAt ? new Date(user.resume.updatedAt).toLocaleString() : '-'}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* TEST HISTORY */}
      {tab === 'tests' && (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr className="border-b border-[#E2E8F0]">
                  {['Test', 'Type', 'Score', 'Accuracy', 'Questions', 'Correct', 'Duration', 'Status', 'Date'].map((h) => (
                    <th key={h} className="py-3 px-4 text-xs text-slate-500 uppercase text-left">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tests.map((t) => (
                  <tr key={t.id} className="border-b border-slate-200/60 hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 text-sm text-slate-900 font-medium">{t.name}</td>
                    <td className="py-3 px-4">
                      <Badge color={t.type === 'aptitude' ? 'accent' : t.type === 'vocabulary' ? 'green' : t.type === 'speed_drill' ? 'yellow' : 'purple'} size="sm">
                        {t.type}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-sm font-semibold text-slate-900">{t.score}</td>
                    <td className="py-3 px-4 text-sm text-slate-500">{t.accuracy}%</td>
                    <td className="py-3 px-4 text-sm text-slate-500">{t.questions}</td>
                    <td className="py-3 px-4 text-sm text-success">{t.correct}</td>
                    <td className="py-3 px-4 text-sm text-slate-500">{t.duration}m</td>
                    <td className="py-3 px-4"><Badge color={t.status === 'completed' ? 'green' : 'red'} size="sm">{t.status}</Badge></td>
                    <td className="py-3 px-4 text-sm text-slate-500">{new Date(t.date).toLocaleDateString()}</td>
                  </tr>
                ))}
                {tests.length === 0 && (
                  <tr><td colSpan={9} className="py-6 text-center text-sm text-slate-500">No test attempts recorded for this candidate.</td></tr>
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
