"use client";

import { useState, useEffect, useCallback, type FormEvent } from "react";
import {
  Gift,
  Users,
  Trophy,
  Crown,
  Star,
  Zap,
  Copy,
  Check,
  Mail,
  MessageCircle,
  CheckCircle2,
  Clock,
  Link2,
  Flag,
  Rocket,
  Gem,
  ArrowRight,
  UserPlus,
} from "lucide-react";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/cn";
import toast from "react-hot-toast";
import gamifyService from "@/services/gamify.service";
import { ApiError } from "@/lib/http";
import { copyToClipboard } from "@/lib/clipboard";

interface ReferredUser {
  id: number | string;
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

interface ReferralInfo {
  code: string;
  claimed: number;
  totalInvites?: number;
  totalXpEarned?: number;
  conversionRate?: number;
  hasClaimedCode?: boolean;
  claimedCodeInfo?: {
    referrerName: string;
    claimedAt: string;
  } | null;
  referredUsers?: ReferredUser[];
  milestones?: Milestone[];
  referralCode?: string;
  referralLink?: string;
  referralHistory?: ReferredUser[];
  refereeReward?: number;
  xpPerReferral?: number;
}

interface ClaimReferralResult {
  message?: string;
  xpEarned?: number;
}

function ReferGiftIllustration() {
  return (
    <svg
      viewBox="0 0 210 110"
      className="pointer-events-none select-none h-24 w-44 sm:h-28 sm:w-52 shrink-0"
      fill="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="referGiftBox" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E0E7FF" />
        </linearGradient>
        <linearGradient id="referRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id="referCoin" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      {/* Sparkles */}
      <path d="M26 24 L29 31 L36 34 L29 37 L26 44 L23 37 L16 34 L23 31 Z" fill="#FBBF24" opacity="0.85" />
      <path d="M188 18 L190 23 L195 25 L190 27 L188 32 L186 27 L181 25 L186 23 Z" fill="#C084FC" />
      <circle cx="46" cy="18" r="3" fill="#D946EF" opacity="0.55" />
      <circle cx="176" cy="50" r="3.5" fill="#F59E0B" opacity="0.6" />
      {/* Floating coins */}
      <circle cx="52" cy="54" r="11" fill="url(#referCoin)" />
      <circle cx="52" cy="54" r="7.5" stroke="#FEF3C7" strokeWidth="1.5" />
      <circle cx="32" cy="78" r="8" fill="url(#referCoin)" opacity="0.9" />
      <circle cx="164" cy="76" r="10" fill="url(#referCoin)" />
      <circle cx="164" cy="76" r="6.8" stroke="#FEF3C7" strokeWidth="1.5" />
      {/* Soft shadow */}
      <ellipse cx="108" cy="100" rx="44" ry="7" fill="#6D28D9" opacity="0.12" />
      {/* Gift box body */}
      <rect x="74" y="46" width="68" height="50" rx="8" fill="url(#referGiftBox)" stroke="#DDD0FF" strokeWidth="1.5" />
      <rect x="70" y="36" width="76" height="16" rx="5" fill="#FFFFFF" stroke="#C7D9FF" strokeWidth="1.5" />
      {/* Ribbons */}
      <rect x="101" y="36" width="14" height="60" rx="2" fill="url(#referRibbon)" />
      <rect x="74" y="59" width="68" height="10" fill="url(#referRibbon)" opacity="0.88" />
      {/* Bow */}
      <path
        d="M108 36 C96 20 80 24 88 36 Z"
        fill="#8B5CF6"
        stroke="#6D28D9"
        strokeWidth="1.2"
      />
      <path
        d="M108 36 C120 20 136 24 128 36 Z"
        fill="#A855F7"
        stroke="#6D28D9"
        strokeWidth="1.2"
      />
      <circle cx="108" cy="35" r="6" fill="#6D28D9" />
    </svg>
  );
}

function ReferMegaphoneIllustration() {
  return (
    <svg
      viewBox="0 0 180 150"
      className="h-32 w-36 sm:h-36 sm:w-44 shrink-0 select-none"
      fill="none"
      aria-hidden
    >
      <defs>
        <linearGradient id="megaBody" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#8B5CF6" />
          <stop offset="100%" stopColor="#4F46E5" />
        </linearGradient>
        <linearGradient id="megaBell" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#A78BFA" />
        </linearGradient>
      </defs>
      {/* Sound rings */}
      <circle cx="72" cy="84" r="52" stroke="#C4B5FD" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.7" />
      <circle cx="72" cy="84" r="36" stroke="#A5B4FC" strokeWidth="1.5" opacity="0.65" />
      {/* Floating network nodes */}
      <line x1="100" y1="62" x2="132" y2="38" stroke="#A78BFA" strokeWidth="1.5" strokeDasharray="3 3" />
      <line x1="104" y1="78" x2="144" y2="74" stroke="#93C5FD" strokeWidth="1.5" strokeDasharray="3 3" />
      <line x1="98" y1="92" x2="128" y2="112" stroke="#C4B5FD" strokeWidth="1.5" strokeDasharray="3 3" />
      <circle cx="136" cy="36" r="13" fill="#FFFFFF" stroke="#C7D9FF" strokeWidth="2" />
      <circle cx="136" cy="33" r="4" fill="#2563EB" />
      <path d="M129 44 C131 39 141 39 143 44" stroke="#2563EB" strokeWidth="2" strokeLinecap="round" />
      <circle cx="150" cy="74" r="12" fill="#FFFFFF" stroke="#DDD0FF" strokeWidth="2" />
      <circle cx="150" cy="71" r="3.8" fill="#6D28D9" />
      <path d="M144 81 C146 77 154 77 156 81" stroke="#6D28D9" strokeWidth="2" strokeLinecap="round" />
      <circle cx="132" cy="114" r="11" fill="#FFFFFF" stroke="#C7D9FF" strokeWidth="2" />
      <circle cx="132" cy="111" r="3.5" fill="#8B5CF6" />
      <path d="M126 120 C128 117 136 117 138 120" stroke="#8B5CF6" strokeWidth="2" strokeLinecap="round" />
      {/* Megaphone */}
      <g transform="rotate(-18 68 82)">
        <rect x="40" y="96" width="12" height="24" rx="5" fill="#4338CA" />
        <path d="M36 72 L66 64 L66 94 L36 86 Z" fill="url(#megaBody)" />
        <path d="M66 64 L106 46 L106 112 L66 94 Z" fill="url(#megaBell)" />
        <ellipse cx="106" cy="79" rx="7" ry="33" fill="#FFFFFF" stroke="#8B5CF6" strokeWidth="2.5" />
        <rect x="26" y="74" width="12" height="10" rx="4" fill="#312E81" />
      </g>
    </svg>
  );
}

function EmptyLedgerIllustration() {
  return (
    <svg viewBox="0 0 84 64" className="h-14 w-20 shrink-0 select-none" fill="none" aria-hidden>
      <rect x="14" y="8" width="42" height="48" rx="7" fill="#FFFFFF" stroke="#C7D9FF" strokeWidth="1.5" />
      <rect x="22" y="18" width="24" height="4" rx="2" fill="#C7D9FF" />
      <rect x="22" y="26" width="18" height="4" rx="2" fill="#DDD0FF" />
      <rect x="22" y="34" width="22" height="4" rx="2" fill="#E2E8F0" />
      <circle cx="52" cy="40" r="12" fill="#EFF6FF" stroke="#6D28D9" strokeWidth="2.5" />
      <line x1="61" y1="49" x2="70" y2="57" stroke="#6D28D9" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export default function ReferralPage() {
  const [referralData, setReferralData] = useState<ReferralInfo | null>(null);
  const [loadingCode, setLoadingCode] = useState(true);
  const [codeError, setCodeError] = useState(false);
  const [copiedField, setCopiedField] = useState<"code" | "link" | "">("");
  const [claimCode, setClaimCode] = useState("");
  const [claiming, setClaiming] = useState(false);

  const loadReferral = useCallback(async () => {
    setLoadingCode(true);
    setCodeError(false);
    try {
      const data = await gamifyService.getReferralInfo();
      setReferralData((data as ReferralInfo | null) || null);
    } catch (err) {
      console.error("Failed to load referral data:", err);
      setCodeError(true);
    } finally {
      setLoadingCode(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      await loadReferral();
    })();
    return () => {
      cancelled = true;
    };
  }, [loadReferral]);

  const handleClaim = async (e: FormEvent<HTMLFormElement>) => {
    e?.preventDefault?.();
    const code = claimCode.trim().toUpperCase();
    if (!code || claiming) return;
    setClaiming(true);
    try {
      const data = (await gamifyService.claimReferral(code)) as ClaimReferralResult | undefined;
      toast.success(data?.message || `Referral applied! You earned ${data?.xpEarned ?? 100} XP.`);
      setClaimCode("");
      await loadReferral();
    } catch (err: unknown) {
      toast.error(
        err instanceof ApiError
          ? err.message
          : (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
              "Could not apply this referral code.",
      );
    } finally {
      setClaiming(false);
    }
  };

  const referralCode = referralData?.referralCode || referralData?.code || "";
  const referralLink =
    typeof window !== "undefined" && referralCode
      ? `${window.location.origin}/register?ref=${referralCode}`
      : referralData?.referralLink || "";

  const completed = referralData?.claimed ?? 0;
  const totalInvited = referralData?.totalInvites ?? Math.max(completed, 0);
  const pendingClaims = Math.max(0, totalInvited - completed);
  const xpPerReferral = referralData?.xpPerReferral ?? 200;
  const refereeReward = referralData?.refereeReward ?? 100;
  const totalXp = referralData?.totalXpEarned ?? completed * xpPerReferral;

  const referredUsers: ReferredUser[] =
    referralData?.referredUsers || referralData?.referralHistory || [];

  const TIER_MILESTONES = [
    {
      count: 1,
      reward: "7-Day Pro Trial",
      icon: Zap,
      iconClass: "bg-[#F3EFFF] text-[#6D28D9] border-[#DDD0FF]",
      desc: "Instant feature trial unlock",
    },
    {
      count: 3,
      reward: "1-Month Pro",
      icon: Crown,
      iconClass: "bg-[#FFFBEB] text-[#F59E0B] border-[#FDE68A]",
      desc: "Full studio & mock access",
    },
    {
      count: 10,
      reward: "6-Month Pro",
      icon: Rocket,
      iconClass: "bg-[#EFF6FF] text-[#2563EB] border-[#C7D9FF]",
      desc: "Accelerated career sprint",
    },
    {
      count: 25,
      reward: "Lifetime Pro Access",
      icon: Gem,
      iconClass: "bg-[#EEF2FF] text-[#4F46E5] border-[#C7D9FF]",
      desc: "Permanent platform unlocked",
    },
  ];

  const currentTier = TIER_MILESTONES.filter((t) => completed >= t.count).pop();
  const nextTier = TIER_MILESTONES.find((t) => completed < t.count);
  const currentCount = currentTier ? currentTier.count : 0;
  const nextCount = nextTier ? nextTier.count : currentTier ? currentTier.count : 1;
  const progress =
    nextCount > currentCount
      ? Math.min(100, Math.round(((completed - currentCount) / (nextCount - currentCount)) * 100))
      : 100;
  const nextRemaining = Math.max(0, nextCount - completed);

  const handleCopy = async (field: "code" | "link", text: string) => {
    if (!text) return;
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedField(field);
      toast.success(field === "code" ? "Referral code copied!" : "Referral link copied!");
      setTimeout(() => setCopiedField(""), 2500);
    } else {
      toast.error("Could not copy to clipboard");
    }
  };

  const handleShare = (channel: "whatsapp" | "linkedin" | "twitter" | "email") => {
    const shareMessage = `Join me on CareerSphereAI to accelerate your career preparation with AI Mock Interviews, ATS Optimization, and Skill Tests! Use my invite code: ${referralCode}`;
    const encodedMsg = encodeURIComponent(shareMessage);
    const encodedLink = encodeURIComponent(referralLink);

    let url = "";
    switch (channel) {
      case "whatsapp":
        url = `https://api.whatsapp.com/send?text=${encodedMsg}%20${encodedLink}`;
        break;
      case "linkedin":
        url = `https://www.linkedin.com/sharing/share-offsite/?url=${encodedLink}`;
        break;
      case "twitter":
        url = `https://twitter.com/intent/tweet?text=${encodedMsg}&url=${encodedLink}`;
        break;
      case "email":
        url = `mailto:?subject=${encodeURIComponent("Join me on CareerSphereAI")}&body=${encodedMsg}%0A%0A${encodedLink}`;
        break;
    }

    if (url && typeof window !== "undefined") {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#DDD0FF] bg-[#F3EFFF] text-[#6D28D9]">
            <Gift className="h-[18px] w-[18px]" aria-hidden />
          </span>
          <span>Refer &amp; Earn</span>
        </span>
      }
      subtitle="Invite peers to CareerSphereAI and unlock premium pro memberships and cumulative career XP."
      breadcrumbs={[{ label: "Progress", href: "/achievements" }, { label: "Refer & Earn" }]}
      showBreadcrumbHome
      actions={
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-2 rounded-full bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] px-4 py-2 text-xs sm:text-sm font-bold text-white shadow-[0_6px_18px_rgba(109,40,217,0.28)]">
            <Star className="h-4 w-4 fill-[#FBBF24] text-[#FBBF24]" aria-hidden />
            +{xpPerReferral} XP Per Referral
          </span>
          <div className="hidden lg:block -my-4 -mr-1">
            <ReferGiftIllustration />
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        {/* ── 1. Hero Referral Invite Panel ── */}
        <section className="rounded-[20px] border border-[#C7D9FF]/90 bg-[linear-gradient(135deg,#EFF6FF_0%,#EEF2FF_55%,#F3EFFF_100%)] p-4 sm:p-5 lg:p-6 shadow-[0_6px_24px_rgba(37,99,235,0.08)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-center">
            {/* Left 7 Cols: Megaphone Illustration + Rewards Breakdown */}
            <div className="lg:col-span-7 flex flex-col sm:flex-row items-center sm:items-start gap-4 sm:gap-5 min-w-0">
              <div className="shrink-0">
                <ReferMegaphoneIllustration />
              </div>

              <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#11183F]">
                    Invite Peers &amp; Earn Elite Rewards
                  </h2>
                  <p className="mt-1 text-xs sm:text-sm text-[#475569] leading-relaxed">
                    Share your unique invitation code. When peers join, both of you earn verified career XP.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="rounded-[14px] border border-[#C7D9FF]/80 bg-white/85 px-4 py-3 text-center shadow-2xs">
                    <span className="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#1E293B]">
                      <UserPlus className="h-3.5 w-3.5 text-[#2563EB]" aria-hidden />
                      You Earn (Referrer)
                    </span>
                    <p className="mt-0.5 text-lg sm:text-xl font-extrabold text-[#1D4ED8] tabular-nums">
                      +{xpPerReferral} XP
                    </p>
                    <span className="text-[11px] font-medium text-[#64748B]">per accepted invite</span>
                  </div>

                  <div className="rounded-[14px] border border-[#DDD0FF]/80 bg-white/85 px-4 py-3 text-center shadow-2xs">
                    <span className="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold text-[#1E293B]">
                      <Users className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden />
                      Friend Earns (Referee)
                    </span>
                    <p className="mt-0.5 text-lg sm:text-xl font-extrabold text-[#6D28D9] tabular-nums">
                      +{refereeReward} XP
                    </p>
                    <span className="text-[11px] font-medium text-[#64748B]">welcome bonus</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right 5 Cols: White Code, Link & Share Controls Box */}
            <div className="lg:col-span-5 rounded-[16px] border border-[#E2E8F0] bg-white p-4 sm:p-5 shadow-[0_4px_16px_rgba(30,64,175,0.06)] space-y-3.5 min-w-0">
              {/* Referral Code Row */}
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#475569]">
                  Referral Code
                  <Copy className="h-3 w-3 text-[#64748B]" aria-hidden />
                </span>
                <div className="mt-1.5 flex items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    {loadingCode ? (
                      <div className="h-7 w-32 animate-pulse rounded bg-[#EEF2FF]" />
                    ) : codeError ? (
                      <button
                        type="button"
                        onClick={() => void loadReferral()}
                        className="text-xs font-bold text-[#2563EB] hover:underline cursor-pointer"
                      >
                        Retry loading
                      </button>
                    ) : (
                      <span className="block truncate font-mono text-lg sm:text-xl font-extrabold tracking-wide text-[#11183F]">
                        {referralCode || "CS-XXXXXXXX"}
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    pill
                    variant="gradient"
                    size="sm"
                    onClick={() => handleCopy("code", referralCode)}
                    disabled={loadingCode || !referralCode}
                    className="shrink-0"
                  >
                    {copiedField === "code" ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden /> Copied
                      </>
                    ) : (
                      "Copy Code"
                    )}
                  </Button>
                </div>
              </div>

              {/* Direct Invite Link Row */}
              <div className="pt-2.5 border-t border-[#F1F5F9]">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#475569]">
                  <Link2 className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden />
                  Direct Invite Link
                </span>
                <div className="mt-1.5 flex items-center gap-2">
                  <div className="min-w-0 flex-1 rounded-full border border-[#E2E8F0] bg-[#FAFBFF] px-3.5 py-1.5">
                    {loadingCode ? (
                      <div className="h-4 w-36 animate-pulse rounded bg-[#EEF2FF]" />
                    ) : (
                      <span className="block truncate font-mono text-[11px] sm:text-xs text-[#1E293B]">
                        {referralLink || "https://careersphereai.codenxte.com/register?ref=..."}
                      </span>
                    )}
                  </div>
                  <Button
                    type="button"
                    pill
                    variant="gradient"
                    size="sm"
                    onClick={() => handleCopy("link", referralLink)}
                    disabled={loadingCode || !referralLink}
                    className="shrink-0"
                  >
                    {copiedField === "link" ? (
                      <>
                        <Check className="h-3.5 w-3.5" aria-hidden /> Copied
                      </>
                    ) : (
                      "Copy Link"
                    )}
                  </Button>
                </div>
              </div>

              {/* Share via Row */}
              <div className="pt-1 flex flex-wrap items-center gap-2.5">
                <span className="text-xs font-bold text-[#475569] mr-0.5">Share via:</span>
                <button
                  type="button"
                  onClick={() => handleShare("whatsapp")}
                  aria-label="Share via WhatsApp"
                  title="WhatsApp"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#16A34A] text-white shadow-sm transition-transform hover:scale-105 cursor-pointer"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => handleShare("linkedin")}
                  aria-label="Share via LinkedIn"
                  title="LinkedIn"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0A66C2] text-white text-xs font-extrabold tracking-tight shadow-sm transition-transform hover:scale-105 cursor-pointer"
                >
                  in
                </button>
                <button
                  type="button"
                  onClick={() => handleShare("twitter")}
                  aria-label="Share via Twitter / X"
                  title="Twitter / X"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0F172A] text-white text-xs font-bold shadow-sm transition-transform hover:scale-105 cursor-pointer"
                >
                  𝕏
                </button>
                <button
                  type="button"
                  onClick={() => handleShare("email")}
                  aria-label="Share via Email"
                  title="Email"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#6D28D9] text-white shadow-sm transition-transform hover:scale-105 cursor-pointer"
                >
                  <Mail className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* ── 2. 4-Card Rewards & KPI Strip ── */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
          {/* Card 1: Vibrant Gradient Total Rewards Earned */}
          <div className="md:col-span-3 relative overflow-hidden rounded-[16px] bg-[linear-gradient(115deg,#2563EB_0%,#4F46E5_48%,#8B5CF6_78%,#D946EF_100%)] p-4 sm:p-5 text-white shadow-[0_8px_22px_rgba(37,99,235,0.22)] flex flex-col justify-between min-w-0">
            <svg
              aria-hidden
              viewBox="0 0 110 70"
              className="pointer-events-none absolute right-2 bottom-0 h-16 w-24 text-white/20"
              fill="none"
            >
              <rect x="20" y="42" width="12" height="28" rx="3" fill="currentColor" />
              <rect x="38" y="30" width="12" height="40" rx="3" fill="currentColor" />
              <rect x="56" y="18" width="12" height="52" rx="3" fill="currentColor" />
              <path d="M16 32 Q42 18 68 6" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
            </svg>
            <div className="relative z-10 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-[#FBBF24] shrink-0" aria-hidden />
              <span className="text-xs font-bold text-white/95 truncate">Total Rewards Earned</span>
            </div>
            <p className="relative z-10 mt-3 text-2xl sm:text-[28px] font-extrabold leading-none tabular-nums">
              +{totalXp} XP
            </p>
          </div>

          {/* Card 2: Completed Referrals */}
          <div className="md:col-span-2 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_10px_rgba(30,64,175,0.04)] flex flex-col justify-between min-w-0">
            <div className="flex items-center gap-2">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
                <Users className="h-4 w-4" aria-hidden />
              </span>
            </div>
            <div className="mt-2">
              <p className="text-2xl font-extrabold text-[#11183F] tabular-nums leading-tight">{completed}</p>
              <p className="text-xs font-medium text-[#64748B] truncate">Completed Referrals</p>
            </div>
          </div>

          {/* Card 3: Next Milestone */}
          <div className="md:col-span-3 rounded-[16px] border border-[#DDD0FF] bg-[linear-gradient(135deg,#FFFFFF_0%,#F5F0FF_100%)] p-4 shadow-[0_2px_10px_rgba(109,40,217,0.05)] flex flex-col justify-between min-w-0">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#64748B]">
                <Flag className="h-3.5 w-3.5 text-[#6D28D9]" aria-hidden />
                Next Milestone:
              </span>
              <p className="mt-0.5 truncate text-sm sm:text-base font-extrabold text-[#11183F]">
                {nextTier ? nextTier.reward : "All Tiers Unlocked"}
              </p>
            </div>
            <div className="mt-2.5 space-y-2">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E9D5FF]">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#2563EB_0%,#8B5CF6_100%)] transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="rounded-lg border border-[#DDD0FF] bg-[#F3EFFF] px-2.5 py-1 text-center text-[11px] font-bold text-[#6D28D9]">
                {nextTier
                  ? `${nextRemaining} more referral${nextRemaining === 1 ? "" : "s"} required`
                  : "Maximum Pro tier achieved"}
              </div>
            </div>
          </div>

          {/* Card 4: Combined 4-Column Metrics Tile */}
          <div className="md:col-span-4 rounded-[16px] border border-[#E2E8F0] bg-white p-3.5 sm:p-4 shadow-[0_2px_10px_rgba(30,64,175,0.04)] grid grid-cols-2 sm:grid-cols-4 gap-2 sm:divide-x sm:divide-[#F1F5F9] items-center min-w-0">
            <div className="flex flex-col items-center text-center px-1">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
                <Users className="h-3.5 w-3.5" aria-hidden />
              </span>
              <span className="mt-1 text-[10px] font-semibold text-[#64748B] truncate w-full">
                Total Invited
              </span>
              <span className="text-lg font-extrabold text-[#11183F] tabular-nums">{totalInvited}</span>
            </div>

            <div className="flex flex-col items-center text-center px-1">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#F1F5F9] text-[#475569]">
                <Clock className="h-3.5 w-3.5" aria-hidden />
              </span>
              <span className="mt-1 text-[10px] font-semibold text-[#64748B] truncate w-full">
                Pending Claims
              </span>
              <span className="text-lg font-extrabold text-[#11183F] tabular-nums">{pendingClaims}</span>
            </div>

            <div className="flex flex-col items-center text-center px-1">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ECFDF5] text-[#16A34A]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden />
              </span>
              <span className="mt-1 text-[10px] font-semibold text-[#64748B] truncate w-full">
                Completed
              </span>
              <span className="text-lg font-extrabold text-[#11183F] tabular-nums">{completed}</span>
            </div>

            <div className="flex flex-col items-center text-center px-1">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FFFBEB] text-[#F59E0B]">
                <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
              </span>
              <span className="mt-1 text-[10px] font-semibold text-[#64748B] truncate w-full">
                Total XP
              </span>
              <span className="text-lg font-extrabold text-[#11183F] tabular-nums">+{totalXp}</span>
            </div>
          </div>
        </section>

        {/* ── 3. Pro Access Milestones ── */}
        <section className="rounded-[20px] border border-[#E2E8F0] bg-white p-5 sm:p-6 shadow-[0_2px_12px_rgba(30,64,175,0.05)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-lg border border-[#DDD0FF] bg-[#F3EFFF] text-[#6D28D9]">
                  <Star className="h-3.5 w-3.5 fill-current" aria-hidden />
                </span>
                <h2 className="text-base font-extrabold text-[#11183F]">Pro Access Milestones</h2>
                {currentTier && (
                  <Badge color="purple" size="xs" className="ml-1 font-bold">
                    Current: {currentTier.reward}
                  </Badge>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Unlock platform subscriptions automatically as your referral milestones are achieved.
              </p>
            </div>

            <div className="w-full md:w-72 shrink-0 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#64748B]">Progress to next milestone</span>
                <span className="font-extrabold text-[#11183F] tabular-nums">{progress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF2FF]">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#2563EB_0%,#6D28D9_60%,#D946EF_100%)] transition-all duration-700"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 lg:gap-4 items-stretch">
            {TIER_MILESTONES.map((m, idx) => {
              const Icon = m.icon;
              const achieved = completed >= m.count;
              const remaining = Math.max(0, m.count - completed);

              return (
                <div key={m.count} className="relative flex flex-col">
                  <div
                    className={cn(
                      "flex h-full flex-col justify-between rounded-[16px] border p-4 transition-all duration-200",
                      achieved
                        ? "border-[#C7D9FF] bg-[linear-gradient(135deg,#EFF6FF_0%,#F3EFFF_100%)] shadow-xs"
                        : "border-[#E2E8F0] bg-[#FAFBFF] hover:border-[#C7D9FF] hover:bg-white hover:shadow-card",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={cn(
                          "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                          achieved ? "border-[#C7D9FF] bg-white text-[#2563EB]" : m.iconClass,
                        )}
                      >
                        <Icon className="h-5 w-5" aria-hidden />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <h3 className="truncate text-sm font-extrabold text-[#11183F]">{m.reward}</h3>
                          {achieved && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" aria-hidden />
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-[#64748B]">{m.desc}</p>
                      </div>
                    </div>

                    <div className="mt-3.5 pt-3 border-t border-[#E2E8F0]/80 flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 font-bold text-[#1E293B]">
                        <Users className="h-3.5 w-3.5 text-[#64748B]" aria-hidden />
                        {m.count} Friend{m.count === 1 ? "" : "s"}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold border",
                          achieved
                            ? "border-[#BBF7D0] bg-[#ECFDF5] text-[#16A34A]"
                            : "border-[#C7D9FF] bg-[#EFF6FF] text-[#2563EB]",
                        )}
                      >
                        {achieved ? "Unlocked" : `${remaining} remaining`}
                      </span>
                    </div>
                  </div>

                  {idx < TIER_MILESTONES.length - 1 && (
                    <ArrowRight
                      aria-hidden
                      className="pointer-events-none hidden lg:block absolute -right-[14px] top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#94A3B8]"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* ── 4. Bottom 2-Column Row: Apply Code + Referred Peers History ── */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left: Have a Peer's Referral Code? */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-[20px] border border-[#DDD0FF]/90 bg-[linear-gradient(135deg,#F3EFFF_0%,#EEF4FF_100%)] p-5 shadow-[0_2px_12px_rgba(109,40,217,0.06)] min-w-0">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#DDD0FF] bg-white text-[#6D28D9] shadow-2xs">
                <Gift className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-[#11183F]">
                  Have a Peer&apos;s Referral Code?
                </h2>
                <p className="mt-0.5 text-xs text-[#475569] leading-relaxed">
                  Enter their referral code below to claim your instant +{refereeReward} XP welcome bonus.
                </p>
              </div>
            </div>

            {!referralData?.hasClaimedCode ? (
              <form onSubmit={handleClaim} className="mt-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <input
                  type="text"
                  placeholder="Enter referral code..."
                  value={claimCode}
                  onChange={(e) => setClaimCode(e.target.value.toUpperCase())}
                  disabled={claiming}
                  maxLength={16}
                  aria-label="Peer referral code"
                  className="h-10 flex-1 rounded-full border border-[#E2E8F0] bg-white px-4 text-xs sm:text-sm font-mono uppercase text-[#11183F] placeholder:normal-case placeholder:font-sans placeholder:text-[#94A3B8] shadow-2xs focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
                />
                <Button
                  type="submit"
                  pill
                  variant="gradient"
                  size="md"
                  disabled={claiming || !claimCode.trim()}
                  className="shrink-0"
                >
                  {claiming ? "Claiming…" : "Apply Code"}
                </Button>
              </form>
            ) : (
              <div className="mt-4 flex items-center gap-2.5 rounded-full border border-[#BBF7D0] bg-white px-4 py-2.5 text-xs font-bold text-[#16A34A]">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
                <span className="truncate">
                  Welcome bonus (+{refereeReward} XP) claimed
                  {referralData.claimedCodeInfo?.referrerName
                    ? ` via ${referralData.claimedCodeInfo.referrerName}`
                    : ""}
                  .
                </span>
              </div>
            )}
          </div>

          {/* Right: Referred Peers History */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-[20px] border border-[#E2E8F0] bg-white p-5 shadow-[0_2px_12px_rgba(30,64,175,0.05)] min-w-0">
            <div className="flex items-start justify-between gap-3 mb-3.5">
              <div className="flex items-start gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#DDD0FF] bg-[#F3EFFF] text-[#6D28D9]">
                  <Clock className="h-[18px] w-[18px]" aria-hidden />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm sm:text-base font-extrabold text-[#11183F]">
                    Referred Peers History
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Complete audit ledger of candidates who joined through your invitation code.
                  </p>
                </div>
              </div>
              {referredUsers.length > 0 && (
                <span className="shrink-0 rounded-full border border-[#C7D9FF] bg-[#EFF6FF] px-3 py-1 text-xs font-bold text-[#2563EB]">
                  {referredUsers.length} Record{referredUsers.length === 1 ? "" : "s"}
                </span>
              )}
            </div>

            {referredUsers.length === 0 ? (
              <div className="flex items-center justify-center gap-4 rounded-[16px] border border-[#E2E8F0] bg-[#F8FAFF] px-4 py-3.5">
                <EmptyLedgerIllustration />
                <div>
                  <p className="text-sm font-extrabold text-[#11183F]">0 Records</p>
                  <p className="text-xs text-[#64748B]">No peers registered yet</p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-[14px] border border-[#E2E8F0]">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-[#F8FAFF] border-b border-[#E2E8F0] text-[#64748B] uppercase tracking-wider font-bold">
                      <th className="py-2.5 px-4">Candidate / Peer</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4">Reward</th>
                      <th className="py-2.5 px-4 text-right">Date Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {referredUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-[#FAFBFF] transition-colors">
                        <td className="py-2.5 px-4">
                          <div className="font-bold text-[#11183F]">{u.friendName}</div>
                          <div className="text-[11px] text-[#64748B] font-mono">{u.email}</div>
                        </td>
                        <td className="py-2.5 px-4">
                          <Badge color="green" size="xs" className="font-semibold">
                            Completed
                          </Badge>
                        </td>
                        <td className="py-2.5 px-4">
                          <span className="font-extrabold text-[#2563EB]">+{u.xpAwarded} XP</span>
                        </td>
                        <td className="py-2.5 px-4 text-right text-[#64748B]">
                          {new Date(u.joinedAt).toLocaleDateString(undefined, {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </div>
    </PageWrapper>
  );
}
