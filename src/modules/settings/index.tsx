"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Bell,
  Check,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileUp,
  Lock,
  LogOut,
  MailCheck,
  Mic,
  Plus,
  Save,
  Settings,
  Shield,
  Sparkles,
  User,
  Volume2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { Dropdown } from "@/components/ui/Dropdown";
import { Modal } from "@/components/ui/Modal";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { speakText, stopSpeaking } from "@/components/ui/SpeechControls";
import { useAuthStore, type AuthUser } from "@/stores/auth-store";
import { SPHERE_VOICES, useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import { apiFetch, apiUpload } from "@/lib/http";
import { BillingTab } from "@/modules/settings/BillingTab";

interface SkillTag {
  name: string;
  level?: string | null;
}

interface ProfilePayload {
  name: string;
  username?: string | null;
  email: string;
  verified?: boolean;
  target_role?: string | null;
  phone?: string | null;
  location?: string | null;
  bio?: string | null;
  linkedin_url?: string | null;
  github_url?: string | null;
  college?: string | null;
  degree?: string | null;
  graduation_year?: string | number | null;
  skills?: Array<string | SkillTag>;
  profileCompletion?: number;
  planId?: string;
}

interface ExtractedResumeProfile {
  status?: string;
  jobId?: string;
  name?: string;
  phone?: string;
  location?: string;
  college?: string;
  degree?: string;
  graduation_year?: string;
  targetRole?: string;
  bio?: string;
  linkedin_url?: string;
  github_url?: string;
  skills?: string[];
  fileName?: string | null;
}

interface NotificationPrefs {
  dailyChallengeReminder: boolean;
  weeklyProgressDigest: boolean;
  mentorUpdates: boolean;
  browserAlerts: boolean;
}

const NOTIF_STORAGE_KEY = "careersphere.notification.prefs.v1";

export function SettingsPage({ initialTab: propInitialTab }: { initialTab?: string } = {}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryTab = searchParams.get("tab");
  const resolvedInitialTab = propInitialTab || queryTab || "profile";
  const [tab, setTab] = useState(resolvedInitialTab);
  const { user, setUser, logout } = useAuthStore();
  const { voice, setVoice, speechRate, setSpeechRate, routingMode, setRoutingMode } = useVoiceSettings();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [verified, setVerified] = useState(true);
  const [resendingVerify, setResendingVerify] = useState(false);
  const [phone, setPhone] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("");
  const [graduationYear, setGraduationYear] = useState("");
  const [skills, setSkills] = useState<SkillTag[]>([]);
  const [newSkill, setNewSkill] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState("Intermediate");
  const [completionPct, setCompletionPct] = useState(0);
  const [copiedPublicUrl, setCopiedPublicUrl] = useState(false);

  // Resume Auto-Fill
  const resumeInputRef = useRef<HTMLInputElement | null>(null);
  const [parsingResume, setParsingResume] = useState(false);
  const [extractedPreview, setExtractedPreview] = useState<ExtractedResumeProfile | null>(null);

  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  // Notifications & Data Export
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>({
    dailyChallengeReminder: true,
    weeklyProgressDigest: true,
    mentorUpdates: true,
    browserAlerts: false,
  });
  const [exportingData, setExportingData] = useState(false);

  // Voice preview state
  const [previewingVoice, setPreviewingVoice] = useState(false);

  useEffect(() => {
    const qTab = searchParams.get("tab");
    if (qTab) {
      queueMicrotask(() => setTab(qTab));
    }
  }, [searchParams]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(NOTIF_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<NotificationPrefs>;
        queueMicrotask(() => setNotifPrefs((prev) => ({ ...prev, ...parsed })));
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    apiFetch<ProfilePayload>("/api/auth/profile")
      .then((prof) => {
        setName(prof.name || "");
        setUsername(prof.username || "");
        setEmail(prof.email || "");
        setVerified(prof.verified ?? true);
        setPhone(prof.phone || "");
        setTargetRole(prof.target_role || "Full Stack Developer");
        setLocation(prof.location || "");
        setBio(prof.bio || "");
        setLinkedinUrl(prof.linkedin_url || "");
        setGithubUrl(prof.github_url || "");
        setCollege(prof.college || "");
        setDegree(prof.degree || "");
        setGraduationYear(prof.graduation_year ? String(prof.graduation_year) : "");
        const parsedSkills: SkillTag[] = (prof.skills || [])
          .map((s) =>
            typeof s === "string"
              ? { name: s, level: "Intermediate" }
              : { name: s.name, level: s.level || "Intermediate" },
          )
          .filter((s) => s.name);
        setSkills(parsedSkills);
        setCompletionPct(prof.profileCompletion ?? 85);
      })
      .catch(() => null)
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    try {
      const updated = await apiFetch<AuthUser & ProfilePayload>("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim() || undefined,
          phone: phone.trim() || undefined,
          targetRole: targetRole.trim(),
          location: location.trim(),
          bio: bio.trim(),
          linkedin_url: linkedinUrl.trim(),
          github_url: githubUrl.trim(),
          college: college.trim(),
          degree: degree.trim(),
          graduation_year: graduationYear.trim() || undefined,
          skills,
        }),
      });
      setUser(updated);
      if (typeof updated.profileCompletion === "number") {
        setCompletionPct(updated.profileCompletion);
      }
      toast.success("Profile & skills updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = () => {
    const clean = newSkill.trim();
    if (!clean) return;
    if (skills.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      toast.error("Skill already added.");
      return;
    }
    setSkills((prev) => [...prev, { name: clean, level: newSkillLevel }]);
    setNewSkill("");
  };

  const handleRemoveSkill = (skillName: string) => {
    setSkills((prev) => prev.filter((s) => s.name !== skillName));
  };

  const handleResumeAutoFill = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    setParsingResume(true);
    try {
      const fd = new FormData();
      fd.append("resume", file);
      let res = await apiUpload<ExtractedResumeProfile>("/api/auth/profile/parse-resume", fd);
      if (res.status === "processing" && res.jobId) {
        for (let attempt = 0; attempt < 15; attempt++) {
          await new Promise((r) => setTimeout(r, 2000));
          const poll = await apiFetch<ExtractedResumeProfile>(
            `/api/auth/profile/parse-resume?jobId=${encodeURIComponent(res.jobId)}`,
          );
          if (poll.status !== "processing") {
            res = poll;
            break;
          }
        }
      }
      setExtractedPreview(res);
      toast.success("Resume details extracted — review before applying.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not parse resume for auto-fill.");
    } finally {
      setParsingResume(false);
    }
  };

  const applyExtractedFields = () => {
    if (!extractedPreview) return;
    if (extractedPreview.name) setName(extractedPreview.name);
    if (extractedPreview.phone) setPhone(extractedPreview.phone);
    if (extractedPreview.location) setLocation(extractedPreview.location);
    if (extractedPreview.college) setCollege(extractedPreview.college);
    if (extractedPreview.degree) setDegree(extractedPreview.degree);
    if (extractedPreview.graduation_year) setGraduationYear(String(extractedPreview.graduation_year));
    if (extractedPreview.targetRole) setTargetRole(extractedPreview.targetRole);
    if (extractedPreview.bio) setBio(extractedPreview.bio);
    if (extractedPreview.linkedin_url) setLinkedinUrl(extractedPreview.linkedin_url);
    if (extractedPreview.github_url) setGithubUrl(extractedPreview.github_url);
    if (Array.isArray(extractedPreview.skills) && extractedPreview.skills.length > 0) {
      setSkills((prev) => {
        const existing = new Set(prev.map((s) => s.name.toLowerCase()));
        const additions = extractedPreview.skills!
          .filter((s) => !existing.has(s.toLowerCase()))
          .map((s) => ({ name: s, level: "Intermediate" }));
        return [...prev, ...additions];
      });
    }
    setExtractedPreview(null);
    toast.success("Extracted fields applied! Click Save Profile to persist.");
  };

  const handleResendVerification = async () => {
    if (!email) return;
    setResendingVerify(true);
    try {
      await apiFetch("/api/auth/resend-verification", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      toast.success("Verification email dispatched.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not resend verification email.");
    } finally {
      setResendingVerify(false);
    }
  };

  const handleCopyPublicUrl = async () => {
    const slug = username || "demo";
    const fullUrl =
      typeof window !== "undefined" ? `${window.location.origin}/u/${slug}` : `/u/${slug}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedPublicUrl(true);
      toast.success("Public profile URL copied!");
      setTimeout(() => setCopiedPublicUrl(false), 1800);
    } catch {
      toast.error("Could not copy link.");
    }
  };

  const handlePreviewVoice = () => {
    if (previewingVoice) {
      stopSpeaking();
      setPreviewingVoice(false);
      return;
    }
    setPreviewingVoice(true);
    speakText(
      `Hi ${name || "there"}, I am ${voice}, your CareerSphereAI interview coach. Let us practice with clarity and confidence.`,
      {
        rate: speechRate,
        voice,
        onEnd: () => setPreviewingVoice(false),
      },
    );
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      await apiFetch("/api/auth/password/change", {
        method: "POST",
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      toast.success("Password updated!");
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not change password.");
    } finally {
      setChangingPw(false);
    }
  };

  const handleToggleNotif = (key: keyof NotificationPrefs) => {
    setNotifPrefs((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem(NOTIF_STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
    toast.success("Notification preference saved.");
  };

  const handleExportAccountJson = async () => {
    setExportingData(true);
    try {
      const [profile, billing, history] = await Promise.all([
        apiFetch("/api/auth/profile").catch(() => null),
        apiFetch("/api/billing").catch(() => null),
        apiFetch("/api/history?limit=100").catch(() => null),
      ]);
      const payload = {
        exportedAt: new Date().toISOString(),
        profile,
        billing,
        activityHistory: history,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `CareerSphereAI-Account-Export-${username || "candidate"}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      toast.success("Account JSON exported!");
    } catch {
      toast.error("Could not export account data.");
    } finally {
      setExportingData(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper title="Settings" subtitle="Loading account, voice, and billing preferences...">
        <LoadingSkeleton className="h-80" />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title="Settings & Profile"
      subtitle="Manage your candidate profile, resume auto-fill, 8 Sphere voice personas, security, and subscription."
      icon={<Settings className="h-5 w-5" />}
      actions={
        <Tabs
          tabs={[
            { id: "profile", label: "Profile", icon: <User className="h-3.5 w-3.5" /> },
            { id: "voice", label: "Voice", icon: <Mic className="h-3.5 w-3.5" /> },
            { id: "security", label: "Security", icon: <Lock className="h-3.5 w-3.5" /> },
            { id: "notifications", label: "Alerts & Data", icon: <Bell className="h-3.5 w-3.5" /> },
            { id: "billing", label: "Billing", icon: <CreditCard className="h-3.5 w-3.5" /> },
          ]}
          activeId={tab}
          onChange={setTab}
        />
      }
    >
      {tab === "profile" && (
        <div className="space-y-6">
          {/* Top Utility Bar: Resume Auto-Fill + Public Profile Link */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-4 items-stretch">
            <Card tint="lavender" className="lg:col-span-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4" padding="md">
              <div className="space-y-1">
                <p className="text-xs font-bold uppercase tracking-wider text-[#7138E8] flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" /> AI Resume Auto-Fill
                </p>
                <p className="text-sm font-bold text-[#111B55]">Extract skills &amp; education from your PDF/DOCX</p>
                <p className="text-xs text-[#68739B]">Review extracted fields before saving to your profile.</p>
              </div>
              <input
                ref={resumeInputRef}
                type="file"
                accept=".pdf,.docx,.txt"
                onChange={handleResumeAutoFill}
                className="hidden"
              />
              <Button
                size="sm"
                loading={parsingResume}
                onClick={() => resumeInputRef.current?.click()}
                className="shrink-0"
              >
                <FileUp className="h-3.5 w-3.5" />
                <span>Upload Resume</span>
              </Button>
            </Card>

            <Card tint="blue" className="lg:col-span-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4" padding="md">
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#3185F6]">Public Candidate Card</p>
                <p className="text-sm font-bold text-[#111B55] truncate">
                  /u/{username || "set-username"}
                </p>
                <p className="text-xs text-[#68739B]">Share CareerScore &amp; earned badges with recruiters.</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button size="sm" variant="secondary" onClick={handleCopyPublicUrl} disabled={!username}>
                  {copiedPublicUrl ? <Check className="h-3.5 w-3.5 text-[#16B981]" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copiedPublicUrl ? "Copied" : "Copy URL"}</span>
                </Button>
                {username && (
                  <Link
                    href={`/u/${encodeURIComponent(username)}`}
                    className="inline-flex h-9 items-center gap-1 rounded-full bg-white border border-[#E1E5F5] px-3.5 text-xs font-semibold text-[#111B55] hover:border-[#3185F6]"
                  >
                    <span>View</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
              </div>
            </Card>
          </div>

          <Card padding="lg">
            <CardHeader
              title="Candidate Profile & Technical Skills"
              subtitle="Calibrates your Skill Engine roadmap, ATS audits, Mock Interviews, and public profile card."
              action={
                <div className="flex items-center gap-2">
                  <Badge tone={verified ? "success" : "warning"}>
                    {verified ? "Email Verified" : "Unverified"}
                  </Badge>
                  {!verified && (
                    <Button size="sm" variant="secondary" loading={resendingVerify} onClick={handleResendVerification}>
                      <MailCheck className="h-3.5 w-3.5" />
                      <span>Resend</span>
                    </Button>
                  )}
                  <Badge tone="success">{completionPct}% Complete</Badge>
                </div>
              }
            />
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
                <Input label="Username (Public URL slug)" value={username} onChange={(e) => setUsername(e.target.value)} />
                <Input label="Email Address" value={email} disabled />
                <Input label="Target Role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
                <Input label="Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" />
                <Input label="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
                <Input label="College / University" value={college} onChange={(e) => setCollege(e.target.value)} />
                <Input label="Degree" value={degree} onChange={(e) => setDegree(e.target.value)} />
                <Input label="Graduation Year" value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} placeholder="2026" />
                <Input label="LinkedIn URL" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
                <Input label="GitHub URL" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} />
              </div>

              {/* Technical Skills Tag Manager */}
              <div className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#111B55]">Technical Skills ({skills.length})</p>
                    <p className="text-[11px] text-[#68739B]">Synced directly with Track 1 of your Skill Engine roadmap.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {skills.map((sk) => (
                    <span
                      key={sk.name}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#E1E5F5] bg-white px-3 py-1 text-xs font-semibold text-[#111B55]"
                    >
                      <span>{sk.name}</span>
                      {sk.level && <span className="text-[10px] text-[#7138E8]">· {sk.level}</span>}
                      <button
                        type="button"
                        onClick={() => handleRemoveSkill(sk.name)}
                        aria-label={`Remove ${sk.name}`}
                        className="text-[#68739B] hover:text-[#EF476F] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                  {skills.length === 0 && (
                    <span className="text-xs text-[#68739B]">No skills added yet. Add skills below or use Resume Auto-Fill.</span>
                  )}
                </div>
                <div className="flex flex-wrap items-end gap-2">
                  <div className="flex-1 min-w-[180px]">
                    <Input
                      placeholder="Add a skill (e.g., TypeScript, React, SQL)..."
                      value={newSkill}
                      onChange={(e) => setNewSkill(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleAddSkill();
                        }
                      }}
                    />
                  </div>
                  <div className="w-40">
                    <Dropdown
                      value={newSkillLevel}
                      onChange={setNewSkillLevel}
                      options={[
                        { value: "Beginner", label: "Beginner" },
                        { value: "Intermediate", label: "Intermediate" },
                        { value: "Advanced", label: "Advanced" },
                      ]}
                    />
                  </div>
                  <Button type="button" size="sm" variant="secondary" onClick={handleAddSkill}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Skill</span>
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-[#111B55]">Candidate Bio</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-xl border border-[#E1E5F5] bg-white p-3 text-sm text-[#111B55]"
                />
              </div>

              <Button type="submit" loading={saving}>
                <Save className="h-4 w-4" />
                <span>Save Profile</span>
              </Button>
            </form>
          </Card>
        </div>
      )}

      {tab === "voice" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
          <Card padding="lg" className="lg:col-span-7 flex flex-col justify-between space-y-5">
            <CardHeader
              title="Sphere Voice Personas (8 Available)"
              subtitle="Select the interviewer and speaking coach voice applied across Voice Practice, Question Bank, and AI Mentor."
              action={
                <Button size="sm" variant="secondary" onClick={handlePreviewVoice}>
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>{previewingVoice ? "Stop Preview" : `Preview ${voice}`}</span>
                </Button>
              }
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {SPHERE_VOICES.map((v) => {
                const selected = voice === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVoice(v.id)}
                    className={`rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                      selected
                        ? "border-[#7138E8] bg-[#F0EBFF]/70 shadow-soft"
                        : "border-[#E1E5F5] bg-white hover:border-[#3185F6]/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-extrabold text-[#111B55]">{v.id}</span>
                      <Badge tone={selected ? "purple" : "neutral"}>{v.tone}</Badge>
                    </div>
                    <p className="text-xs text-[#68739B] mt-1">{v.desc}</p>
                  </button>
                );
              })}
            </div>
          </Card>

          <Card padding="lg" className="lg:col-span-5 space-y-5">
            <CardHeader title="Pace & Speech Engine" subtitle="Fine-tune playback cadence and audio transport." />
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-[#111B55]">
                <span>Speaking Rate</span>
                <Badge tone="blue">{speechRate.toFixed(2)}x</Badge>
              </div>
              <input
                type="range"
                min={0.75}
                max={1.35}
                step={0.05}
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                className="w-full accent-[#7138E8]"
              />
              <div className="flex gap-2">
                {[0.9, 1.0, 1.15].map((preset) => (
                  <Button
                    key={preset}
                    size="sm"
                    variant={Math.abs(speechRate - preset) < 0.02 ? "primary" : "secondary"}
                    onClick={() => setSpeechRate(preset)}
                  >
                    {preset}x
                  </Button>
                ))}
              </div>
            </div>

            <Dropdown
              label="Speech Audio Engine"
              value={routingMode}
              onChange={(v) => setRoutingMode(v as typeof routingMode)}
              options={[
                { value: "auto", label: "Automatic (Recommended)" },
                { value: "browser", label: "Browser Speech Synthesis" },
                { value: "live", label: "Live Gemini Audio Stream" },
              ]}
            />
            {user && (
              <p className="text-xs text-[#68739B] rounded-xl bg-[#F5F6FF] p-3">
                Preferences sync automatically across Voice Practice, Interview Studio, and AI Mentor for{" "}
                <span className="font-bold text-[#111B55]">{user.name}</span>.
              </p>
            )}
          </Card>
        </div>
      )}

      {tab === "security" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
          <Card padding="lg" className="lg:col-span-7 flex flex-col justify-between">
            <CardHeader title="Change Password" subtitle="Update your workspace login credentials." icon={<Shield className="h-4 w-4" />} />
            <form onSubmit={handleChangePassword} className="space-y-4">
              <Input
                label="Current Password"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
              <Input
                label="New Password"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                hint="Minimum 8 characters"
                required
              />
              <Button type="submit" loading={changingPw}>
                Update Password
              </Button>
            </form>
          </Card>

          <Card tint="blue" padding="lg" className="lg:col-span-5 space-y-4">
            <CardHeader title="Active Session" subtitle="Manage your authenticated browser session." />
            <p className="text-xs text-[#68739B] leading-relaxed">
              Signed in as <span className="font-bold text-[#111B55]">{email || user?.email}</span> ({user?.role || "user"}).
            </p>
            <Button
              variant="danger"
              onClick={async () => {
                await logout();
                router.push("/login");
              }}
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out Current Session</span>
            </Button>
          </Card>
        </div>
      )}

      {tab === "notifications" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
          <Card padding="lg" className="lg:col-span-7 flex flex-col justify-between space-y-4">
            <CardHeader
              title="Practice Reminders & Alerts"
              subtitle="Control study nudges, streak reminders, and mentor alerts."
              icon={<Bell className="h-4 w-4" />}
            />
            {[
              { key: "dailyChallengeReminder" as const, title: "Daily Challenge Streak Reminder", desc: "Highlight uncompleted daily sprints when your streak is active." },
              { key: "weeklyProgressDigest" as const, title: "Weekly CareerScore Digest", desc: "Summary of aptitude accuracy, skill gains, and XP rank." },
              { key: "mentorUpdates" as const, title: "AI Mentor & Escalation Replies", desc: "Notify inside workspace when human advisors respond." },
              { key: "browserAlerts" as const, title: "In-Workspace Toast Alerts", desc: "Show instant confirmation notifications after test submissions." },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 rounded-2xl border border-[#E1E5F5] px-4 py-3"
              >
                <div>
                  <p className="text-sm font-bold text-[#111B55]">{item.title}</p>
                  <p className="text-xs text-[#68739B]">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notifPrefs[item.key]}
                  onClick={() => handleToggleNotif(item.key)}
                  className={`relative h-6 w-11 shrink-0 rounded-full transition-colors cursor-pointer ${
                    notifPrefs[item.key] ? "bg-[#7138E8]" : "bg-[#E1E5F5]"
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-white shadow-soft transition-transform ${
                      notifPrefs[item.key] ? "translate-x-5.5" : "translate-x-0.5"
                    }`}
                  />
                </button>
              </div>
            ))}
          </Card>

          <Card tint="lavender" padding="lg" className="lg:col-span-5 space-y-4">
            <CardHeader
              title="Data Portability"
              subtitle="Download a complete JSON snapshot of your profile, skills, plan, and activity history."
            />
            <Button onClick={handleExportAccountJson} loading={exportingData}>
              <Download className="h-4 w-4" />
              <span>Export Account JSON</span>
            </Button>
          </Card>
        </div>
      )}

      {tab === "billing" && <BillingTab />}

      {/* Resume Auto-Fill Review Modal */}
      <Modal
        open={Boolean(extractedPreview)}
        onClose={() => setExtractedPreview(null)}
        title="Review Extracted Resume Details"
        maxWidth="max-w-xl"
      >
        {extractedPreview && (
          <div className="space-y-4">
            <p className="text-xs text-[#68739B]">
              Nothing has been saved yet. Click Apply Fields below to populate your profile form, then click Save Profile.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF] p-4">
              {extractedPreview.name && (
                <div><span className="font-bold text-[#111B55]">Name:</span> {extractedPreview.name}</div>
              )}
              {extractedPreview.targetRole && (
                <div><span className="font-bold text-[#111B55]">Role:</span> {extractedPreview.targetRole}</div>
              )}
              {extractedPreview.location && (
                <div><span className="font-bold text-[#111B55]">Location:</span> {extractedPreview.location}</div>
              )}
              {extractedPreview.college && (
                <div><span className="font-bold text-[#111B55]">College:</span> {extractedPreview.college}</div>
              )}
              {extractedPreview.degree && (
                <div><span className="font-bold text-[#111B55]">Degree:</span> {extractedPreview.degree}</div>
              )}
              {extractedPreview.phone && (
                <div><span className="font-bold text-[#111B55]">Phone:</span> {extractedPreview.phone}</div>
              )}
            </div>
            {Array.isArray(extractedPreview.skills) && extractedPreview.skills.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-xs font-bold text-[#111B55]">Extracted Skills ({extractedPreview.skills.length})</p>
                <div className="flex flex-wrap gap-1.5">
                  {extractedPreview.skills.slice(0, 20).map((s) => (
                    <Badge key={s} tone="blue">{s}</Badge>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setExtractedPreview(null)}>
                Discard
              </Button>
              <Button onClick={applyExtractedFields}>
                Apply Extracted Fields
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </PageWrapper>
  );
}

export default SettingsPage;
