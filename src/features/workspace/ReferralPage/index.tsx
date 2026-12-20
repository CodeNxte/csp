"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Gift,
  Mail,
  MessageCircle,
  Share2,
  Sparkles,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { LinearProgress } from "@/components/ui/Progress";
import { IconContainer } from "@/components/ui/IconContainer";
import { GradientBanner } from "@/components/ui/GradientBanner";
import { DataTable, type ColumnDef } from "@/components/ui/DataTable";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { gamifyService } from "@/services/api";

interface ReferralRow {
  id: number;
  friendName: string;
  email: string;
  status: string;
  xpAwarded: number;
  joinedAt: string;
}

interface Milestone {
  count: number;
  reward: string;
  desc: string;
  achieved: boolean;
}

interface ReferralData {
  code: string;
  claimed: number;
  totalInvites: number;
  totalXpEarned: number;
  conversionRate: number;
  hasClaimedCode: boolean;
  claimedCodeInfo?: { referrerName: string; claimedAt: string } | null;
  referredUsers: ReferralRow[];
  milestones: Milestone[];
  xpPerReferral: number;
  refereeReward: number;
}

export function ReferralPage() {
  const [data, setData] = useState<ReferralData | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [claimCode, setClaimCode] = useState("");
  const [claiming, setClaiming] = useState(false);

  const loadData = async () => {
    try {
      const res = (await gamifyService.getReferrals()) as unknown as ReferralData;
      setData(res);
    } catch {
      toast.error("Could not load referral details.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadData();
    });
  }, []);

  if (loading || !data) {
    return (
      <PageWrapper title="Refer & Earn" subtitle="Loading your invite code and Pro milestone progress...">
        <div className="space-y-6">
          <LoadingSkeleton className="h-56 rounded-[24px]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <LoadingSkeleton className="h-28 rounded-[20px]" />
            <LoadingSkeleton className="h-28 rounded-[20px]" />
            <LoadingSkeleton className="h-28 rounded-[20px]" />
            <LoadingSkeleton className="h-28 rounded-[20px]" />
          </div>
        </div>
      </PageWrapper>
    );
  }

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://careersphereai.codenxte.com";
  const inviteUrl = `${origin}/register?ref=${encodeURIComponent(data.code)}`;

  const handleCopy = async (text: string, mode: "code" | "link") => {
    try {
      await navigator.clipboard.writeText(text);
      if (mode === "code") {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      }
      toast.success(mode === "code" ? "Referral code copied!" : "Invite link copied!");
    } catch {
      toast.error("Copy failed. Please select and copy manually.");
    }
  };

  const handleClaim = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimCode.trim()) return;
    setClaiming(true);
    try {
      const res = await gamifyService.claimReferral(claimCode.trim());
      toast.success(res.message || "Referral claimed!");
      setClaimCode("");
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not claim code.");
    } finally {
      setClaiming(false);
    }
  };

  const shareMessage = encodeURIComponent(
    `Join me on CareerSphereAI to benchmark your CareerScore, ATS resume fit, and AI mock interviews! Use code ${data.code} for +${data.refereeReward} XP: ${inviteUrl}`,
  );

  const columns: ColumnDef<ReferralRow>[] = [
    {
      key: "friendName",
      header: "Peer",
      render: (r) => (
        <div>
          <p className="font-bold text-[#111B55]">{r.friendName}</p>
          <p className="text-xs text-[#68739B]">{r.email}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => (
        <Badge tone={r.status === "completed" ? "success" : "warning"}>
          {r.status === "completed" ? "Joined" : "Pending"}
        </Badge>
      ),
    },
    {
      key: "xpAwarded",
      header: "Reward",
      align: "right",
      render: (r) => <span className="font-bold text-[#7138E8] tabular-nums">+{r.xpAwarded} XP</span>,
    },
    {
      key: "joinedAt",
      header: "Date",
      align: "right",
      render: (r) => (
        <span className="text-xs text-[#68739B]">
          {new Date(r.joinedAt).toLocaleDateString()}
        </span>
      ),
    },
  ];

  const maxTarget = 25;
  const milestonePercent = Math.min(100, Math.round((data.claimed / maxTarget) * 100));

  return (
    <PageWrapper
      title="Refer & Earn"
      subtitle="Invite friends to CareerSphereAI and unlock bonus XP plus Pro Career Accelerator access."
      icon={<Gift className="h-5 w-5" />}
    >
      {/* Reference 3 Promotional Hero Banner w/ 3D Pastel Gift Artwork */}
      <GradientBanner
        imageSrc="/illustrations/referral-gift-banner.jpg"
        imageAlt="Referral gift box, megaphone, and reward coins"
        eyebrow={
          <Badge tone="purple">
            <Sparkles className="h-3 w-3" />
            <span>Double-Sided Rewards Program</span>
          </Badge>
        }
        title={`Invite peers, earn +${data.xpPerReferral} XP each & unlock Pro`}
        description={`Every friend who signs up with your link receives +${data.refereeReward} starter XP, and you earn +${data.xpPerReferral} XP while advancing toward complimentary Pro months.`}
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 max-w-lg">
          <div className="rounded-2xl border border-white bg-white/90 backdrop-blur-xs p-3.5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase text-[#68739B]">Your Reward</p>
              <p className="text-xl font-extrabold text-[#111B55] tabular-nums">+{data.xpPerReferral} XP</p>
            </div>
            <IconContainer tone="blue" size="md">
              <Zap className="h-5 w-5" />
            </IconContainer>
          </div>
          <div className="rounded-2xl border border-white bg-white/90 backdrop-blur-xs p-3.5 shadow-xs flex items-center justify-between">
            <div>
              <p className="text-[11px] font-bold uppercase text-[#68739B]">Friend Bonus</p>
              <p className="text-xl font-extrabold text-[#111B55] tabular-nums">+{data.refereeReward} XP</p>
            </div>
            <IconContainer tone="purple" size="md">
              <Gift className="h-5 w-5" />
            </IconContainer>
          </div>
        </div>
      </GradientBanner>

      {/* Share & Invite Controls Card */}
      <Card tint="glass" padding="md">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-4 space-y-1.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#68739B]">
              Your Referral Code
            </p>
            <div className="flex items-center gap-2 rounded-full border border-[#E1E5F5] bg-white pl-4 pr-1.5 py-1.5 shadow-xs">
              <span className="font-sans tabular-nums text-sm sm:text-base font-extrabold text-[#111B55] tracking-wider flex-1">
                {data.code}
              </span>
              <Button size="sm" variant="primary" onClick={() => handleCopy(data.code, "code")}>
                {copiedCode ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCode ? "Copied" : "Copy"}</span>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-1.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#68739B]">
              Direct Invite Link
            </p>
            <div className="flex items-center gap-2 rounded-full border border-[#E1E5F5] bg-white pl-4 pr-1.5 py-1.5 shadow-xs">
              <span className="text-xs text-[#68739B] truncate flex-1">{inviteUrl}</span>
              <Button size="sm" variant="soft" onClick={() => handleCopy(inviteUrl, "link")}>
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? "Copied" : "Copy Link"}</span>
              </Button>
            </div>
          </div>

          <div className="lg:col-span-3 space-y-1.5">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#68739B]">
              Share Quickly
            </p>
            <div className="flex items-center gap-2.5">
              <a
                href={`https://wa.me/?text=${shareMessage}`}
                target="_blank"
                rel="noreferrer"
                title="Share on WhatsApp"
                className="h-10 w-10 rounded-full bg-[#E6FAF3] border border-[#16B981]/25 text-[#0F8C61] hover:scale-105 transition-transform flex items-center justify-center shadow-xs"
              >
                <MessageCircle className="h-4.5 w-4.5" />
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(inviteUrl)}`}
                target="_blank"
                rel="noreferrer"
                title="Share on LinkedIn"
                className="h-10 w-10 rounded-full bg-[#EAF3FF] border border-[#3185F6]/25 text-[#3185F6] hover:scale-105 transition-transform flex items-center justify-center shadow-xs"
              >
                <Share2 className="h-4.5 w-4.5" />
              </a>
              <a
                href={`mailto:?subject=${encodeURIComponent("Join me on CareerSphereAI")}&body=${shareMessage}`}
                title="Share via Email"
                className="h-10 w-10 rounded-full bg-[#F0EBFF] border border-[#7138E8]/25 text-[#7138E8] hover:scale-105 transition-transform flex items-center justify-center shadow-xs"
              >
                <Mail className="h-4.5 w-4.5" />
              </a>
            </div>
          </div>
        </div>
      </Card>

      {/* 4 KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatisticCard label="Successful Joins" value={data.claimed} subtext="Verified signups" icon={<Users className="h-5 w-5" />} tone="blue" />
        <StatisticCard label="Referral XP Earned" value={`${data.totalXpEarned.toLocaleString()} XP`} subtext="Credited to profile" icon={<Zap className="h-5 w-5" />} tone="purple" />
        <StatisticCard label="Total Invites Tracked" value={data.totalInvites} subtext="Active & completed" icon={<Gift className="h-5 w-5" />} tone="pink" />
        <StatisticCard label="Conversion Rate" value={`${data.conversionRate}%`} subtext="Join efficiency" icon={<TrendingUp className="h-5 w-5" />} tone="success" />
      </div>

      {/* Pro Access Milestones */}
      <Card tint="glass" padding="md">
        <CardHeader
          title="Pro Access Milestones"
          subtitle="Unlock complimentary Pro upgrades automatically as your referrals join."
          icon={<Crown className="h-4 w-4 text-[#F59E0B]" />}
          action={<Badge tone="purple">{data.claimed} / 25 Joins</Badge>}
        />
        <LinearProgress value={milestonePercent} className="mb-5" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {data.milestones.map((m) => (
            <div
              key={m.count}
              className={`rounded-2xl border p-4 transition-all hover:-translate-y-0.5 ${
                m.achieved
                  ? "border-[#16B981]/35 bg-gradient-to-br from-[#E6FAF3] to-white shadow-xs"
                  : "border-[#E1E5F5] bg-white/95"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#475280]">
                  {m.count} Referral{m.count > 1 ? "s" : ""}
                </span>
                {m.achieved ? (
                  <CheckCircle2 className="h-4.5 w-4.5 text-[#16B981]" />
                ) : (
                  <Badge tone="neutral">Locked</Badge>
                )}
              </div>
              <p className="text-base font-extrabold text-[#111B55] mt-2">{m.reward}</p>
              <p className="text-xs text-[#68739B] mt-0.5">{m.desc}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* Claim Code + History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card tint="glass" className="lg:col-span-4" padding="md">
          <CardHeader title="Claim a Peer Code" subtitle="Received an invite code from a friend? Enter it here once." />
          {data.hasClaimedCode ? (
            <div className="rounded-2xl border border-[#16B981]/25 bg-[#E6FAF3]/85 p-4 space-y-1">
              <p className="text-sm font-extrabold text-[#0F8C61] flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" />
                <span>Invite Code Claimed</span>
              </p>
              <p className="text-xs text-[#475280]">
                Referred by {data.claimedCodeInfo?.referrerName || "a peer"}.
              </p>
            </div>
          ) : (
            <form onSubmit={handleClaim} className="space-y-3">
              <Input
                label="Friend's Referral Code"
                placeholder="e.g. CS-AARAV26"
                value={claimCode}
                onChange={(e) => setClaimCode(e.target.value.toUpperCase())}
                required
              />
              <Button type="submit" fullWidth loading={claiming}>
                <span>Claim +{data.refereeReward} XP Bonus</span>
              </Button>
            </form>
          )}
        </Card>

        <Card tint="glass" className="lg:col-span-8" padding="md">
          <CardHeader title="Referral History" subtitle="Peers who joined using your personal link" />
          <DataTable
            columns={columns}
            rows={data.referredUsers}
            keyExtractor={(r) => r.id}
            emptyMessage="No completed referrals yet — share your code above to earn your first +200 XP!"
          />
        </Card>
      </div>
    </PageWrapper>
  );
}

export default ReferralPage;
