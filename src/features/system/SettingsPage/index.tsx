"use client";

import React, { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CreditCard,
  Lock,
  Mic,
  Save,
  Settings,
  Shield,
  User,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { Tabs } from "@/components/ui/Tabs";
import { Dropdown } from "@/components/ui/Dropdown";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { useAuthStore, type AuthUser } from "@/stores/auth-store";
import { useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import { apiFetch } from "@/lib/http";

interface ProfilePayload {
  name: string;
  username?: string | null;
  email: string;
  target_role?: string | null;
  phone?: string | null;
  location?: string | null;
  bio?: string | null;
  linkedin_url?: string | null;
  github_url?: string | null;
  college?: string | null;
  degree?: string | null;
  profileCompletion?: number;
  planId?: string;
}

export function SettingsPage() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") || "profile";
  const [tab, setTab] = useState(initialTab);
  const { user, setUser } = useAuthStore();
  const { voice, setVoice, speechRate, setSpeechRate, routingMode, setRoutingMode } = useVoiceSettings();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Profile fields
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [targetRole, setTargetRole] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("");
  const [completionPct, setCompletionPct] = useState(0);

  // Password change
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  // Billing
  const [billing, setBilling] = useState<{ plan?: { name?: string; priceInr?: number }; planId?: string; invoices?: Array<{ id: number; amount: number; status: string; created_at: string }> } | null>(null);

  useEffect(() => {
    const qTab = searchParams.get("tab");
    if (qTab) {
      queueMicrotask(() => setTab(qTab));
    }
  }, [searchParams]);

  useEffect(() => {
    Promise.all([
      apiFetch<ProfilePayload>("/api/auth/profile").catch(() => null),
      apiFetch<typeof billing>("/api/billing").catch(() => null),
    ]).then(([prof, bill]) => {
      if (prof) {
        setName(prof.name || "");
        setUsername(prof.username || "");
        setEmail(prof.email || "");
        setTargetRole(prof.target_role || "Full Stack Developer");
        setLocation(prof.location || "");
        setBio(prof.bio || "");
        setLinkedinUrl(prof.linkedin_url || "");
        setGithubUrl(prof.github_url || "");
        setCollege(prof.college || "");
        setDegree(prof.degree || "");
        setCompletionPct(prof.profileCompletion ?? 85);
      }
      if (bill) setBilling(bill);
      setLoading(false);
    });
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await apiFetch<AuthUser & ProfilePayload>("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim() || undefined,
          targetRole: targetRole.trim(),
          location: location.trim(),
          bio: bio.trim(),
          linkedin_url: linkedinUrl.trim(),
          github_url: githubUrl.trim(),
          college: college.trim(),
          degree: degree.trim(),
        }),
      });
      setUser(updated);
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save profile.");
    } finally {
      setSaving(false);
    }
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
      subtitle="Manage your candidate profile, voice practice preferences, security, and subscription."
      icon={<Settings className="h-5 w-5" />}
      actions={
        <Tabs
          tabs={[
            { id: "profile", label: "Profile", icon: <User className="h-3.5 w-3.5" /> },
            { id: "voice", label: "Voice", icon: <Mic className="h-3.5 w-3.5" /> },
            { id: "security", label: "Security", icon: <Lock className="h-3.5 w-3.5" /> },
            { id: "billing", label: "Billing", icon: <CreditCard className="h-3.5 w-3.5" /> },
          ]}
          activeId={tab}
          onChange={setTab}
        />
      }
    >
      {tab === "profile" && (
        <Card padding="lg">
          <CardHeader
            title="Candidate Profile"
            subtitle="Used to calibrate your Skill Engine roadmap, ATS scans, and public profile card."
            action={<Badge tone="success">{completionPct}% Complete</Badge>}
          />
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
              <Input label="Username" value={username} onChange={(e) => setUsername(e.target.value)} />
              <Input label="Email Address" value={email} disabled />
              <Input label="Target Role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
              <Input label="Location" value={location} onChange={(e) => setLocation(e.target.value)} />
              <Input label="College / University" value={college} onChange={(e) => setCollege(e.target.value)} />
              <Input label="Degree" value={degree} onChange={(e) => setDegree(e.target.value)} />
              <Input label="LinkedIn URL" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
              <Input label="GitHub URL" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#111B55]">Bio</label>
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
      )}

      {tab === "voice" && (
        <Card padding="lg" className="max-w-2xl space-y-5">
          <CardHeader title="Voice & Speech Preferences" subtitle="Configure Sphere's speaking pace, voice persona, and routing mode." />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Dropdown
              label="Sphere Voice Persona"
              value={voice}
              onChange={(v) => setVoice(v as typeof voice)}
              options={[
                { value: "Aoede", label: "Aoede (Warm & Clear)" },
                { value: "Kore", label: "Kore (Crisp Interviewer)" },
                { value: "Charon", label: "Charon (Calm Mentor)" },
              ]}
            />
            <Dropdown
              label="Speaking Pace"
              value={String(speechRate)}
              onChange={(v) => setSpeechRate(Number(v))}
              options={[
                { value: "0.9", label: "0.9x (Relaxed)" },
                { value: "1", label: "1.0x (Standard)" },
                { value: "1.15", label: "1.15x (Brisk)" },
              ]}
            />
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
            <p className="text-xs text-[#68739B]">
              Preferences apply immediately across Voice Practice and Interview Studio for {user.name}.
            </p>
          )}
        </Card>
      )}

      {tab === "security" && (
        <Card padding="lg" className="max-w-xl">
          <CardHeader title="Account Security" subtitle="Update your workspace password." icon={<Shield className="h-4 w-4" />} />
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
      )}

      {tab === "billing" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card tint="lavender" className="lg:col-span-5 space-y-4" padding="lg">
            <Badge tone="purple">Current Subscription</Badge>
            <h2 className="text-2xl font-extrabold text-[#111B55]">
              {billing?.plan?.name || "Starter Free"}
            </h2>
            <p className="text-sm text-[#68739B]">
              Earn complimentary Pro months by inviting 3 peers from the Refer &amp; Earn workspace, or upgrade when Razorpay billing is active.
            </p>
            <a
              href="/refer"
              className="inline-flex items-center justify-center rounded-full bg-brand-gradient px-5 h-10 text-xs font-semibold text-white shadow-soft"
            >
              Invite Friends for Free Pro
            </a>
          </Card>

          <Card className="lg:col-span-7" padding="md">
            <CardHeader title="Invoices & Receipts" subtitle="Billing history for your CareerSphereAI account." />
            {!billing?.invoices || billing.invoices.length === 0 ? (
              <p className="text-sm text-[#68739B] py-8 text-center">No paid invoices on file yet.</p>
            ) : (
              <div className="space-y-2">
                {billing.invoices.map((inv) => (
                  <div key={inv.id} className="flex items-center justify-between rounded-xl border border-[#E1E5F5] px-4 py-3 text-sm">
                    <span className="font-bold text-[#111B55]">Invoice #{inv.id}</span>
                    <Badge tone="success">{inv.status}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </PageWrapper>
  );
}

export default SettingsPage;
