"use client";

import React, { useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Settings,
  User,
  Volume2,
  Shield,
  CreditCard,
  Bell,
  Plus,
  X,
  CheckCircle2,
  Crown,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

type SettingsTab = "profile" | "voice" | "account" | "notifications" | "billing" | "privacy";

const VOICE_OPTIONS = [
  { id: "Kore (Clear & Balanced)", desc: "Crisp neutral recruiter tone for technical and behavioral mocks." },
  { id: "Puck (Energetic Coach)", desc: "Encouraging pace ideal for speed drills and vocabulary training." },
  { id: "Charon (Executive Panel)", desc: "Deep, analytical senior-panel cadence for system design loops." },
  { id: "Aoede (Warm Mentor)", desc: "Supportive conversational delivery for live speaking practice." },
];

export default function SettingsPage() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as SettingsTab | null) ?? "profile";

  const { user, updateProfile, addSkill, removeSkill } = useWorkspaceStore();

  const [activeTab, setActiveTab] = useState<SettingsTab>(
    ["profile", "voice", "account", "notifications", "billing", "privacy"].includes(initialTab)
      ? initialTab
      : "profile",
  );

  const [fullName, setFullName] = useState(user.fullName);
  const [targetRole, setTargetRole] = useState(user.targetRole);
  const [location, setLocation] = useState(user.location);
  const [bio, setBio] = useState(user.bio);
  const [githubUrl, setGithubUrl] = useState(user.githubUrl);
  const [linkedinUrl, setLinkedinUrl] = useState(user.linkedinUrl);
  const [newSkill, setNewSkill] = useState("");
  const [newSkillLevel, setNewSkillLevel] = useState<"Beginner" | "Intermediate" | "Advanced">("Intermediate");

  const [notifPrefs, setNotifPrefs] = useState({
    dailyChallenge: true,
    careerScoreAlerts: true,
    weeklyDigest: true,
    referralUpdates: true,
  });

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      fullName,
      name: fullName.split(" ")[0] || user.name,
      targetRole,
      location,
      bio,
      githubUrl,
      linkedinUrl,
    });
    toast.success("Profile & career preferences saved!");
  };

  return (
    <PageWrapper
      breadcrumbs={[{ label: "Settings" }]}
      icon={
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#A855F7] text-white shadow-md">
          <Settings className="h-5 w-5" />
        </div>
      }
      title="Account & Workspace Settings"
      subtitle="Manage your candidate profile, verified skills, AI voice persona, billing plan, and privacy preferences."
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Vertical Frosted Tab Rail */}
        <div className="cs-frosted-card h-fit space-y-1 p-3 lg:col-span-3">
          {(
            [
              { id: "profile", label: "Profile & Skills", icon: User },
              { id: "voice", label: "AI Voice Persona", icon: Volume2 },
              { id: "billing", label: "Subscription & Billing", icon: CreditCard },
              { id: "notifications", label: "Notifications", icon: Bell },
              { id: "account", label: "Account & Links", icon: Settings },
              { id: "privacy", label: "Privacy & Security", icon: Shield },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-bold transition",
                  active
                    ? "bg-gradient-to-r from-[#E0E7FF] via-[#EDE9FE] to-[#FCE7F3] text-[#4F46E5]"
                    : "text-[#4B5578] hover:bg-[#F4F6FF] hover:text-[#11183F]",
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Main Content Panel */}
        <div className="cs-frosted-card p-6 lg:col-span-9">
          {activeTab === "profile" && (
            <form onSubmit={handleSaveProfile} className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-extrabold text-[#11183F]">Candidate Profile & Skills</h2>
                  <p className="text-xs text-[#4B5578]">
                    Synced automatically across CareerScore™, Skill Engine, Resume Builder, and AI Mentor.
                  </p>
                </div>
                <Button type="submit" variant="gradient">
                  Save Changes
                </Button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Full Name</label>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-full border border-[#DCE4FF] bg-white px-4 py-2.5 text-sm text-[#11183F] outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Target Role</label>
                  <input
                    value={targetRole}
                    onChange={(e) => setTargetRole(e.target.value)}
                    className="w-full rounded-full border border-[#DCE4FF] bg-white px-4 py-2.5 text-sm text-[#11183F] outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Location</label>
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full rounded-full border border-[#DCE4FF] bg-white px-4 py-2.5 text-sm text-[#11183F] outline-none focus:border-[#6366F1]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Public Username</label>
                  <input
                    value={`@${user.username}`}
                    readOnly
                    className="w-full rounded-full border border-[#E6ECFF] bg-[#F8FAFF] px-4 py-2.5 text-sm text-[#6B7599]"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">Career Summary</label>
                <textarea
                  rows={3}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="w-full rounded-2xl border border-[#DCE4FF] bg-white p-3.5 text-sm text-[#11183F] outline-none focus:border-[#6366F1]"
                />
              </div>

              {/* Skills Inventory */}
              <div className="border-t border-[#E6ECFF] pt-5">
                <h3 className="text-sm font-extrabold text-[#11183F]">Verified Skill Inventory</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {user.skills.map((skill) => (
                    <span
                      key={skill.name}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#DCE4FF] bg-[#F5F7FF] px-3 py-1.5 text-xs font-bold text-[#11183F]"
                    >
                      {skill.name}
                      <span className="text-[10px] font-semibold text-[#5B4CE6]">· {skill.level}</span>
                      <button
                        type="button"
                        onClick={() => removeSkill(skill.name)}
                        className="ml-0.5 text-[#6B7599] hover:text-[#E11D48]"
                        aria-label={`Remove ${skill.name}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    placeholder="Add a skill (e.g., Redis, GraphQL)..."
                    className="min-w-[200px] flex-1 rounded-full border border-[#DCE4FF] bg-white px-4 py-2 text-xs text-[#11183F] outline-none focus:border-[#6366F1]"
                  />
                  <select
                    value={newSkillLevel}
                    onChange={(e) => setNewSkillLevel(e.target.value as "Beginner" | "Intermediate" | "Advanced")}
                    className="rounded-full border border-[#DCE4FF] bg-white px-3.5 py-2 text-xs font-semibold text-[#11183F]"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                  <Button
                    type="button"
                    variant="lavender"
                    size="sm"
                    iconLeft={<Plus className="h-3.5 w-3.5" />}
                    onClick={() => {
                      if (!newSkill.trim()) return;
                      addSkill(newSkill, newSkillLevel);
                      setNewSkill("");
                      toast.success("Skill added to profile.");
                    }}
                  >
                    Add Skill
                  </Button>
                </div>
              </div>
            </form>
          )}

          {activeTab === "voice" && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#11183F]">AI Voice Persona</h2>
              <p className="text-xs text-[#4B5578]">
                Choose the neural voice used across Interview Studio and Voice Practice drills.
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {VOICE_OPTIONS.map((v) => {
                  const selected = user.selectedVoice === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        updateProfile({ selectedVoice: v.id });
                        toast.success(`Voice switched to ${v.id}`);
                      }}
                      className={cn(
                        "rounded-2xl border p-4 text-left transition",
                        selected
                          ? "border-[#6366F1] bg-[#EEF2FF]"
                          : "border-[#E6ECFF] bg-white hover:border-[#A5B4FC]",
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#11183F]">{v.id}</span>
                        {selected && <CheckCircle2 className="h-4 w-4 text-[#4F46E5]" />}
                      </div>
                      <p className="mt-1 text-xs text-[#4B5578]">{v.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "billing" && (
            <div className="space-y-5">
              <div className="rounded-[20px] bg-gradient-to-br from-[#3B82F6] via-[#6366F1] to-[#C026D3] p-6 text-white">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                      <Crown className="h-3.5 w-3.5" />
                      Current Plan: {user.plan}
                    </span>
                    <h2 className="mt-2 text-2xl font-extrabold">Upgrade to Pro Plan</h2>
                    <p className="mt-1 text-xs text-white/85">
                      Unlock unlimited 15-minute AI Mock Interviews, Role-Based ATS scans, and custom Skill Engine tracks.
                    </p>
                  </div>
                  <Button
                    variant="secondary"
                    onClick={() => {
                      updateProfile({ plan: "Pro" });
                      toast.success("Pro Plan activated in your workspace!");
                    }}
                  >
                    {user.plan === "Pro" ? "Pro Active" : "Activate Pro (₹499/mo)"}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {[
                  { name: "Free", price: "₹0", note: "Core baseline + 3 ATS scans/mo" },
                  { name: "Starter", price: "₹199/mo", note: "Expanded Skill & Aptitude packs" },
                  { name: "Pro", price: "₹499/mo", note: "Full Interview Studio + Voice + AI Mentor" },
                ].map((tier) => (
                  <div
                    key={tier.name}
                    className={cn(
                      "rounded-2xl border p-4",
                      user.plan === tier.name ? "border-[#6366F1] bg-[#EEF2FF]" : "border-[#E6ECFF] bg-white",
                    )}
                  >
                    <p className="text-sm font-extrabold text-[#11183F]">{tier.name}</p>
                    <p className="cs-tabular mt-1 text-xl font-extrabold text-[#4F46E5]">{tier.price}</p>
                    <p className="mt-1 text-xs text-[#4B5578]">{tier.note}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === "notifications" && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#11183F]">Notification Preferences</h2>
              <div className="space-y-3">
                {(
                  [
                    { key: "dailyChallenge", label: "Daily Challenge Reminders", desc: "Receive a daily nudge to protect your active streak." },
                    { key: "careerScoreAlerts", label: "CareerScore™ Pillar Alerts", desc: "Notify when a new assessment changes your weighted score." },
                    { key: "weeklyDigest", label: "Weekly Growth Digest", desc: "Summary of XP gained, cohort rank, and next priority focus." },
                    { key: "referralUpdates", label: "Referral Milestone Unlocks", desc: "Alert when a peer accepts your invite or unlocks Pro access." },
                  ] as const
                ).map((item) => {
                  const enabled = notifPrefs[item.key];
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-4 rounded-2xl border border-[#E6ECFF] bg-white p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-[#11183F]">{item.label}</p>
                        <p className="text-xs text-[#4B5578]">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setNotifPrefs((prev) => ({ ...prev, [item.key]: !prev[item.key] }))
                        }
                        className={cn(
                          "h-6 w-11 rounded-full p-0.5 transition",
                          enabled ? "bg-gradient-to-r from-[#3B82F6] to-[#8B5CF6]" : "bg-[#CBD5E1]",
                        )}
                      >
                        <span
                          className={cn(
                            "block h-5 w-5 rounded-full bg-white shadow transition",
                            enabled ? "translate-x-5" : "translate-x-0",
                          )}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === "account" && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#11183F]">Connected Portfolio Links</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">GitHub URL</label>
                  <input
                    value={githubUrl}
                    onChange={(e) => setGithubUrl(e.target.value)}
                    className="w-full rounded-full border border-[#DCE4FF] bg-white px-4 py-2.5 text-sm text-[#11183F]"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#4B5578]">LinkedIn URL</label>
                  <input
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    className="w-full rounded-full border border-[#DCE4FF] bg-white px-4 py-2.5 text-sm text-[#11183F]"
                  />
                </div>
              </div>
              <Button
                variant="gradient"
                onClick={() => {
                  updateProfile({ githubUrl, linkedinUrl });
                  toast.success("Portfolio links updated!");
                }}
              >
                Update Links
              </Button>
            </div>
          )}

          {activeTab === "privacy" && (
            <div className="space-y-4">
              <h2 className="text-lg font-extrabold text-[#11183F]">Privacy & Security</h2>
              <p className="text-xs leading-relaxed text-[#4B5578]">
                Your uploaded resumes, interview transcripts, and CareerScore™ reports are private by default and never shared externally without your explicit Share Card or Public Profile opt-in.
              </p>
              <div className="rounded-2xl border border-[#E6ECFF] bg-[#F8FAFF] p-4 text-xs text-[#4B5578]">
                <p className="font-bold text-[#11183F]">Active Session Protection</p>
                <p className="mt-1">Signed in as {user.email} · Standard security protections enabled.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
}
