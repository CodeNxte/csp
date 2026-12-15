"use client";

import { useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Flag,
  Gem,
  Gift,
  History,
  Link2,
  Mail,
  Rocket,
  Search,
  Star,
  Trophy,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import {
  GiftCoinsArtwork,
  MegaphoneNetworkArtwork,
  RisingBarsWatermark,
} from "@/components/ui/ReferenceIllustrations";
import { computeReferralProgress } from "@/lib/career-metrics";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

export default function ReferralPage() {
  const referralCode = useWorkspaceStore((s) => s.referralCode);
  const totalInvited = useWorkspaceStore((s) => s.totalInvited);
  const pendingClaims = useWorkspaceStore((s) => s.pendingClaims);
  const completedReferrals = useWorkspaceStore((s) => s.completedReferrals);
  const referralXpEarned = useWorkspaceStore((s) => s.referralXpEarned);
  const referredPeers = useWorkspaceStore((s) => s.referredPeers);
  const claimReferralCode = useWorkspaceStore((s) => s.claimReferralCode);

  const [peerCodeInput, setPeerCodeInput] = useState("");
  const [copiedKey, setCopiedKey] = useState<"code" | "link" | null>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://careersphereai.codenxte.com";
  const inviteLink = `${origin}/register?ref=${referralCode}`;

  const { milestones, nextMilestone, progressPct } = computeReferralProgress(completedReferrals);

  const copyText = async (value: string, key: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard fallback in headless browser
    }
    setCopiedKey(key);
    toast.success(key === "code" ? "Referral code copied!" : "Direct invite link copied!");
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleApplyCode = (e: React.FormEvent) => {
    e.preventDefault();
    const res = claimReferralCode(peerCodeInput);
    if (res.ok) {
      toast.success(res.message);
      setPeerCodeInput("");
    } else {
      toast.error(res.message);
    }
  };

  const milestoneIcons = [Zap, Crown, Rocket, Gem];

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Progress", href: "/achievements" },
        { label: "Refer & Earn" },
      ]}
      title={
        <span className="inline-flex items-center gap-2.5">
          <Gift className="h-7 w-7 text-[#7C3AED]" />
          <span>Refer &amp; Earn</span>
        </span>
      }
      subtitle="Invite peers to CareerSphereAI and unlock premium pro memberships and cumulative career XP."
      actions={
        <div className="inline-flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-[#3B82F6] via-[#6366F1] to-[#C026D3] px-5 text-xs font-extrabold text-white shadow-[0_8px_22px_rgba(99,102,241,0.28)] xl:mr-52">
          <Star className="h-4 w-4 fill-[#FDE047] text-[#FDE047]" />
          <span>+200 XP Per Referral</span>
        </div>
      }
      headerArtwork={<GiftCoinsArtwork className="h-32 w-56" />}
    >
      {/* Row 1: Combined Hero Invite Card */}
      <section className="cs-hero-card p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-center">
          {/* Left: Megaphone illustration + Earn XP Tiles */}
          <div className="lg:col-span-7 flex flex-col sm:flex-row items-center gap-5">
            <MegaphoneNetworkArtwork className="h-36 w-40 shrink-0" />
            <div className="min-w-0 flex-1">
              <h2 className="text-[20px] font-extrabold tracking-tight text-[#11183F]">
                Invite Peers &amp; Earn Elite Rewards
              </h2>
              <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-[#4B5578]">
                Share your unique invitation code. When peers join, both of you earn verified career
                XP.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white bg-white/95 p-3.5 text-center shadow-[0_4px_16px_rgba(99,102,241,0.06)]">
                  <p className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#374166]">
                    <UserPlus className="h-3.5 w-3.5 text-[#3B82F6]" />
                    <span>You Earn (Referrer)</span>
                  </p>
                  <p className="cs-tabular mt-1 text-[20px] font-extrabold text-[#4F46E5]">
                    +200 XP
                  </p>
                  <p className="text-[11px] font-semibold text-[#6B7599]">per accepted invite</p>
                </div>

                <div className="rounded-2xl border border-white bg-white/95 p-3.5 text-center shadow-[0_4px_16px_rgba(99,102,241,0.06)]">
                  <p className="inline-flex items-center gap-1.5 text-[11.5px] font-bold text-[#374166]">
                    <Users className="h-3.5 w-3.5 text-[#7C3AED]" />
                    <span>Friend Earns (Referee)</span>
                  </p>
                  <p className="cs-tabular mt-1 text-[20px] font-extrabold text-[#7C3AED]">
                    +100 XP
                  </p>
                  <p className="text-[11px] font-semibold text-[#6B7599]">welcome bonus</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Crisp White Referral Code & Direct Link Box */}
          <div className="lg:col-span-5 rounded-[20px] border border-white bg-white/95 p-5 shadow-[0_8px_24px_rgba(99,102,241,0.08)] space-y-4">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#11183F] mb-2">
                <span>Referral Code</span>
                <Copy className="h-3.5 w-3.5 text-[#6366F1]" />
              </p>
              <div className="flex items-center gap-2.5">
                <div className="flex-1 rounded-xl border border-[#E4E9F7] bg-[#F8FAFF] px-3.5 py-2.5 font-mono text-[16px] font-extrabold tracking-wider text-[#11183F]">
                  {referralCode}
                </div>
                <Button variant="gradient" size="sm" onClick={() => copyText(referralCode, "code")}>
                  {copiedKey === "code" ? <Check className="h-3.5 w-3.5" /> : null}
                  <span>{copiedKey === "code" ? "Copied" : "Copy Code"}</span>
                </Button>
              </div>
            </div>

            <div>
              <p className="flex items-center gap-1.5 text-xs font-bold text-[#11183F] mb-2">
                <Link2 className="h-3.5 w-3.5 text-[#6366F1]" />
                <span>Direct Invite Link</span>
              </p>
              <div className="flex items-center gap-2">
                <input
                  readOnly
                  value={inviteLink}
                  aria-label="Direct invite link"
                  className="min-w-0 flex-1 rounded-xl border border-[#E4E9F7] bg-[#F8FAFF] px-3 py-2 text-xs font-medium text-[#374166] focus:outline-none"
                />
                <Button variant="gradient" size="sm" onClick={() => copyText(inviteLink, "link")}>
                  {copiedKey === "link" ? <Check className="h-3.5 w-3.5" /> : null}
                  <span>{copiedKey === "link" ? "Copied" : "Copy Link"}</span>
                </Button>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <span className="text-xs font-bold text-[#4B5578]">Share via:</span>
              {[
                { label: "WhatsApp", bg: "bg-[#22C55E]", text: "WA" },
                { label: "LinkedIn", bg: "bg-[#0A66C2]", text: "in" },
                { label: "X", bg: "bg-[#111827]", text: "𝕏" },
                { label: "Email", bg: "bg-[#7C3AED]", icon: Mail },
              ].map((ch) => (
                <button
                  key={ch.label}
                  type="button"
                  aria-label={`Share via ${ch.label}`}
                  onClick={() => {
                    copyText(inviteLink, "link");
                    toast.success(`Invite link ready to share via ${ch.label}!`);
                  }}
                  className={cn(
                    "inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold text-white shadow-xs transition hover:scale-105",
                    ch.bg,
                  )}
                >
                  {ch.icon ? <ch.icon className="h-3.5 w-3.5" /> : ch.text}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Row 2: 4-Block KPI & Milestone Strip */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-12 items-stretch">
        {/* Gradient Spotlight Tile */}
        <div className="cs-spotlight-card relative overflow-hidden md:col-span-3 flex flex-col justify-between p-5 text-white">
          <RisingBarsWatermark light className="absolute right-2 bottom-1 h-20 w-28" />
          <div className="relative z-10 flex items-center gap-2 text-xs font-bold text-white/95">
            <Trophy className="h-5 w-5 text-[#FDE047]" />
            <span>Total Rewards Earned</span>
          </div>
          <p className="cs-tabular relative z-10 mt-3 text-[30px] font-extrabold leading-none">
            +{referralXpEarned} XP
          </p>
        </div>

        {/* Completed Referrals */}
        <div className="cs-frosted-card md:col-span-2 flex flex-col justify-between p-5">
          <Users className="h-6 w-6 text-[#6366F1]" />
          <div className="mt-2">
            <p className="cs-tabular text-[26px] font-extrabold text-[#11183F] leading-none">
              {completedReferrals}
            </p>
            <p className="mt-1 text-xs font-semibold text-[#5B6488]">Completed Referrals</p>
          </div>
        </div>

        {/* Next Milestone */}
        <div className="cs-frosted-card md:col-span-3 flex flex-col justify-between p-5">
          <div>
            <p className="flex items-center gap-1.5 text-xs font-bold text-[#7C3AED]">
              <Flag className="h-3.5 w-3.5" />
              <span>Next Milestone:</span>
            </p>
            <p className="mt-0.5 text-[16px] font-extrabold text-[#11183F]">
              {nextMilestone.title}
            </p>
          </div>
          <div className="mt-3 space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF1FA]">
              <div
                className="cs-progress-bar h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="inline-flex w-full items-center justify-center rounded-full bg-[#F3EEFF] px-3 py-1 text-[11px] font-bold text-[#6D28D9]">
              {nextMilestone.achieved
                ? "All milestones unlocked!"
                : `${nextMilestone.remaining} more referral${nextMilestone.remaining === 1 ? "" : "s"} required`}
            </span>
          </div>
        </div>

        {/* 4-Metric Horizontal Summary */}
        <div className="cs-frosted-card md:col-span-4 grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EEF1FA] p-4">
          {[
            { label: "Total Invited", value: totalInvited, icon: UserPlus, color: "text-[#3B82F6]" },
            { label: "Pending Claims", value: pendingClaims, icon: Clock, color: "text-[#6366F1]" },
            {
              label: "Completed Referrals",
              value: completedReferrals,
              icon: CheckCircle2,
              color: "text-[#10B981]",
            },
            {
              label: "Total XP Earned",
              value: `+${referralXpEarned}`,
              icon: Star,
              color: "text-[#F59E0B]",
            },
          ].map((stat) => (
            <div key={stat.label} className="flex flex-col items-center justify-center px-2 py-2 text-center">
              <stat.icon className={cn("h-4 w-4 mb-1.5", stat.color)} />
              <span className="text-[10.5px] font-semibold text-[#5B6488] leading-tight">
                {stat.label}
              </span>
              <span className="cs-tabular mt-1 text-[18px] font-extrabold text-[#11183F]">
                {stat.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Row 3: Pro Access Milestones */}
      <section className="cs-frosted-card p-5 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#11183F]">
              <Star className="h-4 w-4 fill-[#A855F7] text-[#A855F7]" />
              <span>Pro Access Milestones</span>
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#5B6488]">
              Unlock platform subscriptions automatically as your referral milestones are achieved.
            </p>
          </div>
          <div className="w-full sm:w-56">
            <div className="flex items-center justify-between text-xs font-bold text-[#11183F] mb-1.5">
              <span>Progress to next milestone</span>
              <span className="cs-tabular text-[#4F46E5]">{progressPct}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF1FA]">
              <div
                className="cs-progress-bar h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {milestones.map((m, idx) => {
            const Icon = milestoneIcons[idx % milestoneIcons.length];
            const iconColors = [
              "text-[#7C3AED] bg-[#F3EAFF]",
              "text-[#F59E0B] bg-[#FFF7E6]",
              "text-[#3B82F6] bg-[#EFF6FF]",
              "text-[#6366F1] bg-[#EEF2FF]",
            ];
            return (
              <div key={m.id} className="relative flex items-center">
                <div
                  className={cn(
                    "w-full rounded-2xl border p-4 transition",
                    m.achieved
                      ? "border-[#BBF7D0] bg-[#ECFDF5]/60"
                      : "border-[#E8ECFA] bg-white/95 hover:border-[#D4CCFF]",
                  )}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                        iconColors[idx % iconColors.length],
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13.5px] font-extrabold text-[#11183F] truncate">
                        {m.title}
                      </p>
                      <p className="text-[11px] font-medium text-[#6B7599]">{m.subtitle}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#11183F]">
                      <Users className="h-3.5 w-3.5 text-[#6366F1]" />
                      <span>
                        {m.target} {m.target === 1 ? "Friend" : "Friends"}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                        m.achieved
                          ? "bg-[#E6F9F0] text-[#059669]"
                          : "bg-[#EEF4FF] text-[#3B82F6]",
                      )}
                    >
                      {m.achieved ? "Unlocked" : `${m.remaining} remaining`}
                    </span>
                  </div>
                </div>

                {idx < milestones.length - 1 && (
                  <ArrowRight
                    className="hidden lg:block h-4 w-4 shrink-0 text-[#8B5CF6] -mr-2 ml-1 z-10"
                    aria-hidden
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Row 4: Claim Peer Referral Code + Referred Peers History */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
        <section className="cs-frosted-card lg:col-span-5 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F3EAFF] text-[#7C3AED]">
              <Gift className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[16px] font-extrabold text-[#11183F]">
                Have a Peer&apos;s Referral Code?
              </h2>
              <p className="mt-0.5 text-xs font-medium text-[#5B6488]">
                Enter their referral code below to claim your instant +100 XP welcome bonus.
              </p>
            </div>
          </div>

          <form onSubmit={handleApplyCode} className="mt-4 flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={peerCodeInput}
              onChange={(e) => setPeerCodeInput(e.target.value)}
              placeholder="Enter referral code..."
              aria-label="Enter peer referral code"
              className="h-10 flex-1 rounded-full border border-[#E4E9F7] bg-white px-4 text-xs font-semibold text-[#11183F] placeholder:text-[#7C86A8] focus:border-[#6366F1] focus:outline-none focus:ring-2 focus:ring-[#6366F1]/20"
            />
            <Button type="submit" variant="gradient" size="md">
              Apply Code
            </Button>
          </form>
        </section>

        <section className="cs-frosted-card lg:col-span-7 p-5 sm:p-6">
          <div className="flex items-start gap-3 mb-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#6366F1]">
              <History className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-[16px] font-extrabold text-[#11183F]">Referred Peers History</h2>
              <p className="mt-0.5 text-xs font-medium text-[#5B6488]">
                Complete audit ledger of candidates who joined through your invitation code.
              </p>
            </div>
          </div>

          {referredPeers.length === 0 ? (
            <div className="flex items-center justify-center gap-4 rounded-2xl border border-[#EEF1FA] bg-[#F7F8FF] py-5 px-4">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#E0E7FF] to-[#EDE9FE] text-[#6366F1]">
                <Search className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-extrabold text-[#11183F]">0 Records</p>
                <p className="text-xs font-medium text-[#6B7599]">No peers registered yet</p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-[#EEF1FA] rounded-2xl border border-[#EEF1FA] bg-white">
              {referredPeers.map((peer) => (
                <div key={peer.id} className="flex items-center justify-between px-4 py-3 text-xs">
                  <div>
                    <p className="font-bold text-[#11183F]">{peer.friendName}</p>
                    <p className="text-[11px] text-[#6B7599]">
                      {peer.email} · {peer.joinedAt}
                    </p>
                  </div>
                  <span className="rounded-full bg-[#E6F9F0] px-3 py-1 font-extrabold text-[#059669] cs-tabular">
                    +{peer.xpAwarded} XP
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </PageWrapper>
  );
}
