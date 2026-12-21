"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as htmlToImage from "html-to-image";
import toast from "react-hot-toast";
import {
  Download,
  Share2,
  X,
  CheckCircle,
  Copy,
  Briefcase,
  Phone,
  Link as LinkIcon,
  Camera,
  Sparkles,
  ArrowUpRight,
  ArrowRight,
  Trophy,
  Target,
  Rocket,
  MapPin,
  Check,
  Activity,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { copyToClipboard } from "@/lib/clipboard";

export interface ShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  score: number;
  /** Skill Score (0–100) used by the career-score variant's metric card. */
  skillScore?: number;
  userName?: string;
  userAvatar?: string | null;
  targetRole?: string | null;
  percentile?: string;
  /** Rank from the existing leaderboard (same scope/filters as the leaderboard page). null/undefined = unranked. */
  leaderboardRank?: number | null;
  /** True while the leaderboard data is still loading. */
  rankLoading?: boolean;
  /** Match the leaderboard scope, e.g. "Global Rank", "College Rank". */
  rankLabel?: string;
  /** Live Career Score (0–100) from the composite ranking engine. */
  careerScore?: number;
  /** Career Score percentage (0–100); falls back to careerScore, then score. */
  careerScorePercentage?: number;
  /** Consistency percentage (0–100) from the leaderboard `me` payload. */
  consistencyPercentage?: number;
  /** Variant to control which metrics are shown in the rank slot and metric cards. */
  variant?: "leaderboard" | "career-score";
}

// Card design size (2:3). 512 x 768 * 2 = 1024 x 1536 export.
const CARD_W = 512;
const CARD_H = 768;
const EXPORT_RATIO = 1024 / CARD_W;

const NAVY = "text-[#0B1B4D]";

function getGradeLabel(score: number): string {
  if (score >= 80) return "Elite Performer";
  if (score >= 65) return "Career Ready";
  if (score >= 50) return "Rising Talent";
  return "Foundation Tier";
}

function getGradeMessage(score: number): string {
  if (score >= 80) return "Outstanding work! You are among the most career-ready candidates.";
  if (score >= 65) return "Great progress! Keep building your skills and stay consistent.";
  if (score >= 50) return "You are growing steadily. Consistent practice will lift your score.";
  return "Every expert started here. Practice daily and watch your score climb.";
}

function getPercentile(score: number): string {
  if (score >= 80) return "Top 5%";
  if (score >= 65) return "Top 20%";
  if (score >= 50) return "Top 40%";
  return "Top 70%";
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n || 0)));

export function ShareCardModal({
  isOpen,
  onClose,
  score,
  skillScore,
  userName = "Sphere",
  userAvatar,
  targetRole = "Full-Stack Software Engineer",
  percentile,
  leaderboardRank,
  rankLoading = false,
  rankLabel = "Global Rank",
  careerScore,
  careerScorePercentage,
  consistencyPercentage,
  variant = "leaderboard",
}: ShareCardModalProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyImage, setCopyImage] = useState(false);
  const [logoError, setLogoError] = useState(false);
  const [scale, setScale] = useState(0.8);

  // One source of truth for the score shown everywhere on the card
  const displayScore = clamp(careerScorePercentage ?? careerScore ?? score);
  const gradeLabel = getGradeLabel(displayScore);
  const gradeMessage = getGradeMessage(displayScore);
  const pct = percentile || getPercentile(displayScore);

  // Consistency comes only from the leaderboard payload. Missing = "-", never a guess.
  const consistencyVal =
    typeof consistencyPercentage === "number" ? clamp(consistencyPercentage) : null;

  // Skill score for career-score variant (falls back to the share score when not provided)
  const skillScoreVal = clamp(skillScore ?? score);

  // Rank display only (for leaderboard variant). The value comes from the leaderboard via props; nothing is calculated here.
  const validRank =
    typeof leaderboardRank === "number" && Number.isInteger(leaderboardRank) && leaderboardRank > 0
      ? leaderboardRank
      : null;

  // Rank display - in career-score variant, show Career Score instead of rank
  const showCareerScoreInRankSlot = variant === "career-score";
  const rankDisplayValue = showCareerScoreInRankSlot
    ? `${displayScore}/100`
    : validRank
    ? `#${validRank.toLocaleString("en-US")}`
    : "-";
  const rankDisplayLabel = showCareerScoreInRankSlot ? "Career Score" : rankLabel;
  const rankSizeClass =
    rankDisplayValue.length > 5 ? "text-[20px]" : rankDisplayValue.length > 4 ? "text-[24px]" : "text-[30px]";

  // Lock body scroll + Escape key
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Scale the card to fill the available screen space
  useLayoutEffect(() => {
    if (!isOpen) return;
    const update = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const isDesktop = w >= 1024;
      const availW = isDesktop ? Math.min(w * 0.5, 760) : w - 24;
      const availH = isDesktop ? h - 32 : h - 96;
      setScale(Math.max(0.3, Math.min(availW / CARD_W, availH / CARD_H)));
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [isOpen]);

  if (!isOpen || typeof document === "undefined") return null;

  const baseUrl =
    typeof window !== "undefined"
      ? window.location.origin
      : (process.env.NEXT_PUBLIC_API_URL || "https://careersphereai.codenxte.com");
  const hostDomain = baseUrl.replace(/^https?:\/\//, "");
  const shareUrl = `${baseUrl}/career-score`;

  const contestMessage = `I just achieved a ${displayScore}/100 Career Readiness Score (${pct}) on CareerSphereAI! Check your official Career Score at ${hostDomain} #CareerSphereAI #CareerReadiness #TechCareers`;

  const renderPng = (pixelRatio: number) =>
    htmlToImage.toPng(cardRef.current as HTMLElement, {
      quality: 1,
      pixelRatio,
      cacheBust: true,
      backgroundColor: "#FFFFFF",
      width: CARD_W,
      height: CARD_H,
      style: { transform: "none" },
    });

  const handleDownload = async () => {
    // Don't export while the rank is still loading, so the PNG never captures the skeleton
    if (!cardRef.current || downloading || rankLoading) return;
    setDownloading(true);
    const toastId = toast.loading("Generating HD Share Card…");
    try {
      const dataUrl = await renderPng(EXPORT_RATIO);
      const link = document.createElement("a");
      link.download = `CareerSphereAI-${userName.replace(/\s+/g, "_")}-${displayScore}.png`;
      link.href = dataUrl;
      link.click();
      toast.success("HD Share Card downloaded!", { id: toastId });
    } catch (err) {
      console.error("Failed to generate share image:", err);
      toast.error("Could not generate image. Please try again.", { id: toastId });
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyCardImage = async () => {
    if (!cardRef.current || copyImage || rankLoading) return;
    setCopyImage(true);
    try {
      const dataUrl = await renderPng(EXPORT_RATIO);
      const blob = await (await fetch(dataUrl)).blob();
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      toast.success("Card image copied to clipboard!");
    } catch (err) {
      console.error("Failed to copy image:", err);
      toast.error("Could not copy image. Try downloading instead.");
    } finally {
      setTimeout(() => setCopyImage(false), 2000);
    }
  };

  const handleCopyCaption = async () => {
    const ok = await copyToClipboard(contestMessage);
    if (!ok) {
      toast.error("Could not copy the caption.");
      return;
    }
    setCopied(true);
    toast.success("Viral caption & link copied!");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = (platform: string) => {
    const url = encodeURIComponent(shareUrl);
    const text = encodeURIComponent(contestMessage);
    let shareLink = "";

    switch (platform) {
      case "whatsapp":
        shareLink = `https://wa.me/?text=${text}`;
        break;
      case "linkedin":
        shareLink = `https://www.linkedin.com/sharing/share-offsite/?url=${url}`;
        break;
      case "x":
        shareLink = `https://x.com/intent/post?text=${text}`;
        break;
      case "instagram":
        handleDownload();
        toast("Upload the downloaded card to your Instagram post or Story!", {
          icon: "📸",
        });
        return;
    }

    if (shareLink) {
      window.open(shareLink, "_blank", "noopener,noreferrer");
    }
  };

  // Metric cards - swap Career Score for Skill Score in career-score variant
  const stats = [
    {
      key: showCareerScoreInRankSlot ? "skill" : "career",
      label: showCareerScoreInRankSlot ? "Skill Score" : "Career Score",
      sub: showCareerScoreInRankSlot ? "Technical Assessment Score" : "Composite Ranking Score",
      value: String(showCareerScoreInRankSlot ? skillScoreVal : displayScore),
      suffix: "/ 100",
      pctBar: showCareerScoreInRankSlot ? skillScoreVal : displayScore,
      Icon: showCareerScoreInRankSlot ? Target : Trophy,
      Deco: showCareerScoreInRankSlot ? Zap : Sparkles,
      border: "from-[#2563EB]/30 to-[#6D28D9]/30",
      bg: "from-[#FFFFFF] via-[#FAFBFF] to-[#EEF4FF]",
      tile: "from-[#2563EB] to-[#6D28D9] shadow-[#2563EB]/25",
      deco: "text-[#2563EB]/10",
      glow: "bg-[#2563EB]/15",
      bar: "from-[#2563EB] to-[#8B5CF6]",
      track: "bg-slate-100",
    },
    {
      key: "consistency",
      label: "Consistency",
      sub: "Daily Activity Rate",
      value: consistencyVal === null ? "-" : String(consistencyVal),
      suffix: consistencyVal === null ? "" : "%",
      pctBar: consistencyVal ?? 0,
      Icon: Activity,
      Deco: Activity,
      border: "from-[#6D28D9]/30 to-[#D946EF]/30",
      bg: "from-[#FFFFFF] via-[#FAFBFF] to-[#F5F0FF]",
      tile: "from-[#6D28D9] to-[#D946EF] shadow-[#6D28D9]/25",
      deco: "text-[#6D28D9]/10",
      glow: "bg-[#8B5CF6]/15",
      bar: "from-[#6D28D9] to-[#D946EF]",
      track: "bg-slate-100",
    },
  ];

  const modal = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-card-title"
      className="fixed inset-0 z-[9999] h-[100dvh] w-screen overflow-hidden bg-[#F8FAFC] font-sans text-slate-900 select-none animate-in fade-in duration-200"
    >
      {/* Background wash */}
      <div className="pointer-events-none select-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-[#2563EB]/[0.045] blur-[90px]" />
      <div className="pointer-events-none select-none absolute -bottom-40 -right-40 h-96 w-96 rounded-full bg-[#2563EB]/[0.05] blur-[90px]" />

      {/* Close */}
      <button
        onClick={onClose}
        className="fixed top-3 right-3 z-[10000] flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold uppercase tracking-widest text-slate-700 shadow-sm transition-all hover:border-[#2563EB] hover:text-[#2563EB] lg:top-6 lg:right-6 lg:px-4 lg:py-2.5"
        aria-label="Close share preview"
      >
        <span>Close</span>
        <X className="h-4 w-4" />
      </button>

      {/* Layout */}
      <div className="relative z-10 grid h-full w-full grid-cols-1 items-center lg:grid-cols-2 lg:gap-6 lg:px-10">
        {/* LEFT - Controls (desktop) */}
        <div className="hidden lg:flex flex-col items-end justify-center">
          <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-8 shadow-[0_20px_50px_rgba(15,23,42,0.06)]">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#2563EB]/20 bg-[#F8FAFC] px-3 py-1">
              <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#2563EB]">
                Official Credential
              </span>
            </div>

            <h2
              id="share-card-title"
              className="text-3xl font-bold tracking-tight text-slate-900"
            >
              Share Your Career Readiness
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              Exports as a{" "}
              <span className="font-semibold text-slate-700">1024 × 1536 HD image</span> ready for
              WhatsApp Status, Instagram, LinkedIn, and more.
            </p>

            <div className="mt-6 space-y-3">
              <button
                onClick={handleDownload}
                disabled={downloading || rankLoading}
                className="group flex w-full items-center justify-between rounded-2xl bg-[#2563EB] px-5 py-4 text-left text-sm font-bold text-white shadow-md shadow-[#2563EB]/20 transition-all hover:bg-[#2563EB] disabled:opacity-60"
              >
                <div className="flex items-center gap-3">
                  <Download className="h-4 w-4" />
                  <span>{downloading ? "Rendering HD Card…" : "Download Share Card"}</span>
                </div>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white">
                  HD PNG
                </span>
              </button>

              <button
                onClick={handleCopyCardImage}
                disabled={copyImage || rankLoading}
                className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] px-5 py-3.5 text-left text-sm font-semibold text-slate-800 transition-all hover:border-[#2563EB] hover:bg-white disabled:opacity-60"
              >
                <div className="flex items-center gap-3">
                  <Copy className="h-4 w-4 text-[#2563EB]" />
                  <span>Copy Card Image</span>
                </div>
                <span
                  className={cn(
                    "text-xs font-semibold",
                    copyImage ? "text-[#2563EB]" : "text-slate-400"
                  )}
                >
                  {copyImage ? "Copied!" : "Clipboard"}
                </span>
              </button>

              <button
                onClick={handleCopyCaption}
                className="flex w-full items-center justify-between rounded-2xl border border-slate-200 bg-[#F8FAFC] px-5 py-3.5 text-left text-sm font-semibold text-slate-800 transition-all hover:border-[#2563EB] hover:bg-white"
              >
                <div className="flex items-center gap-3">
                  <Share2 className="h-4 w-4 text-[#2563EB]" />
                  <span>Copy Status Caption &amp; Link</span>
                </div>
                <span
                  className={cn(
                    "text-xs font-semibold",
                    copied ? "text-[#2563EB]" : "text-slate-400"
                  )}
                >
                  {copied ? "Copied!" : "1-Click Copy"}
                </span>
              </button>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                Instant Share
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { platform: "whatsapp", label: "WhatsApp Status", icon: Phone },
                  { platform: "instagram", label: "Instagram Post", icon: Camera },
                  { platform: "linkedin", label: "LinkedIn Post", icon: LinkIcon },
                  { platform: "x", label: "X / Twitter", icon: ArrowUpRight },
                ].map((item) => (
                  <button
                    key={item.platform}
                    onClick={() => handleShare(item.platform)}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 transition-all hover:border-[#2563EB] hover:text-[#2563EB]"
                  >
                    <item.icon className="h-3.5 w-3.5" />
                    <span>{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT - Scaled card */}
        <div className="flex h-full w-full items-center justify-center lg:justify-start">
          <div
            className="relative shrink-0"
            style={{ width: CARD_W * scale, height: CARD_H * scale }}
          >
            <div
              ref={cardRef}
              className="absolute left-0 top-0 isolate flex origin-top-left flex-col overflow-hidden rounded-[34px] border border-[#E2E8F0] bg-[url('/assets/shared-card-bg.png')] bg-cover bg-center bg-no-repeat text-slate-900 shadow-lg shadow-[#2563EB]/10"
              style={{
                width: CARD_W,
                height: CARD_H,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
                backgroundImage: "url('/assets/shared-card-bg.png')",
              }}
            >
              {/* Glassmorphism Readability Overlay */}
              <div className="absolute inset-0 bg-white/50 backdrop-blur-sm pointer-events-none" />

              <div className="relative z-10 flex min-h-0 flex-1 flex-col justify-between gap-1.5 px-5 py-4">
                {/* ================= HEADER ================= */}
                <div className="flex items-center justify-between gap-2 pt-2">
                  <div className="flex min-w-0 items-center gap-3">
                    {!logoError ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src="/logo.png"
                        alt="CareerSphereAI"
                        onError={() => setLogoError(true)}
                        className="h-16 w-16 shrink-0 rounded-2xl object-contain"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[#2563EB] text-lg font-black text-[#FFFFFF] shadow-lg shadow-[#2563EB]/10">
                        CS
                      </div>
                    )}
                    <div className="min-w-0">
                      <p
                        className={cn(
                          "truncate py-1 text-[25px] font-black leading-none tracking-tight",
                          NAVY
                        )}
                      >
                        Career<span className="text-[#2563EB]">Sphere</span><span className="text-[#2563EB]">AI</span>
                      </p>
                      <p className="mt-1 text-[11px] font-semibold tracking-wide text-slate-500">
                        Official Career Readiness Report
                      </p>
                    </div>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#2563EB]/20 bg-[#2563EB]/10 py-1.5 pl-1.5 pr-3 text-[11px] font-bold text-[#2563EB] shadow-xs">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#2563EB] text-[#FFFFFF]">
                      <Check className="h-3 w-3" strokeWidth={3.5} />
                    </span>
                    Verified Candidate
                  </span>
                </div>

                {/* ================= IDENTITY ================= */}
                <div className="relative overflow-hidden rounded-[26px] bg-[#FFFFFF] border border-[#E2E8F0] px-4 py-6 shadow-xs">
                  <div className="flex items-center gap-3.5">
                    <div className="relative shrink-0">
                      <div className="flex h-[74px] w-[74px] items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-[#2563EB] via-[#4F46E5] to-[#2563EB] text-[27px] font-black text-white shadow-lg shadow-[#2563EB]/15 ring-4 ring-white">
                        {userAvatar ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={userAvatar}
                            alt={userName}
                            crossOrigin="anonymous"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          getInitials(userName)
                        )}
                      </div>
                      <span className="absolute bottom-0 right-0 flex h-[22px] w-[22px] items-center justify-center rounded-full bg-[#2563EB] text-white ring-[3px] ring-white">
                        <Check className="h-3 w-3" strokeWidth={3.5} />
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3
                        className={cn(
                          "truncate text-[24px] font-extrabold leading-tight tracking-tight",
                          NAVY
                        )}
                      >
                        {userName}
                      </h3>
                      <p className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium text-slate-600">
                        <Briefcase className="h-4 w-4 shrink-0 text-[#2563EB]" />
                        <span className="truncate">
                          {targetRole || "Software Engineering Candidate"}
                        </span>
                      </p>
                      <p className="mt-1 flex items-center gap-1.5 text-[12px] font-medium text-slate-500">
                        <MapPin className="h-4 w-4 shrink-0 text-[#2563EB]" />
                        <span className="truncate">CareerSphereAI Candidate</span>
                      </p>
                    </div>
                    {/* Handwritten tagline */}
                    <div className="shrink-0">
                      <div className="relative -rotate-6 text-right">
                        <p
                          className="pt-4 text-[15px] font-semibold italic leading-tight text-[#2563EB]"
                          style={{
                            fontFamily:
                              "'Segoe Script','Brush Script MT','Snell Roundhand','Lucida Handwriting',cursive",
                          }}
                        >
                          Your Skills
                          <br />
                          Build Your Future
                        </p>
                        <div className="ml-auto mt-0.5 h-[2px] w-[90%] rounded-full bg-gradient-to-r from-transparent to-[#2563EB]" />
                        <Rocket className="absolute -right-2 -top-4 h-7 w-7 rotate-12 text-[#2563EB]" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* ================= HERO (grade + leaderboard rank) ================= */}
                <div className="relative overflow-hidden rounded-[26px] border border-[#E2E8F0] bg-gradient-to-br from-[#FFFFFF] via-[#F8FAFC] to-[#FFFFFF] px-4 py-3.5 shadow-lg shadow-[#2563EB]/10">
                  {/* Mountain + clouds artwork */}
                  <svg
                    viewBox="0 0 200 140"
                    className="pointer-events-none absolute bottom-0 right-0 h-full w-[200px] opacity-40"
                    aria-hidden="true"
                  >
                    <defs>
                      <linearGradient id="cs-mtn-front" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563EB" />
                        <stop offset="100%" stopColor="#2563EB" />
                      </linearGradient>
                      <linearGradient id="cs-mtn-back" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563EB" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#2563EB" stopOpacity="0.2" />
                      </linearGradient>
                    </defs>
                    <ellipse cx="160" cy="40" rx="34" ry="10" fill="#2563EB" opacity="0.15" />
                    <polygon points="40,140 100,70 130,100 160,60 200,100 200,140" fill="url(#cs-mtn-back)" />
                    <polygon points="95,140 145,40 185,110 200,95 200,140" fill="url(#cs-mtn-front)" />
                    <polygon points="145,40 132,68 142,62 150,74 156,60 166,70" fill="#F8FAFC" opacity="0.75" />
                    <line x1="145" y1="40" x2="145" y2="20" stroke="#2563EB" strokeWidth="1.6" />
                    <polygon points="145,20 164,26 145,32" fill="#2563EB" />
                    <ellipse cx="120" cy="128" rx="38" ry="11" fill="#fff" opacity="0.8" />
                    <ellipse cx="172" cy="124" rx="34" ry="12" fill="#fff" opacity="0.85" />
                  </svg>

                  <div className="relative flex items-center gap-4">
                    {/* Grade text */}
                    <div className="min-w-0 flex-1">
                      <h4
                        className={cn("text-[22px] font-black leading-tight tracking-tight", NAVY)}
                      >
                        {gradeLabel}
                      </h4>
                      <p className="mt-1 text-[12px] leading-snug text-slate-500">{gradeMessage}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#D946EF]"
                            style={{ width: `${displayScore}%` }}
                          />
                        </div>
                        <span className={cn("text-[12px] font-extrabold tabular-nums", NAVY)}>
                          {displayScore}%
                        </span>
                      </div>
                    </div>

                    {/* Leaderboard rank / Career Score (career-score variant) */}
                    <div className="flex w-[108px] shrink-0 flex-col items-center gap-1.5">
                      <div
                        className="rounded-full bg-gradient-to-br from-[#2563EB] via-[#4F46E5] to-[#2563EB] p-1 shadow-lg shadow-[#2563EB]/15"
                        role="img"
                        aria-label={showCareerScoreInRankSlot ? `Career Score ${displayScore}` : validRank ? `${rankLabel} ${validRank}` : "Not ranked yet"}
                      >
                        <div className="flex h-[100px] w-[100px] flex-col items-center justify-center gap-1 rounded-full bg-[#FFFFFF]">
                          {rankLoading ? (
                            <div className="h-16 w-16 animate-pulse rounded-full bg-slate-200" />
                          ) : (
                            <>
                              {showCareerScoreInRankSlot ? (
                                <Trophy className="h-6 w-6 text-[#2563EB]" />
                              ) : (
                                <Trophy className="h-6 w-6 text-[#2563EB]" />
                              )}
                              <span
                                className={cn(
                                  "font-black leading-none tabular-nums ",
                                  NAVY,
                                  rankSizeClass
                                )}
                              >
                                {rankDisplayValue}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <p className="text-center text-[10px] font-extrabold uppercase leading-tight tracking-wider text-slate-500">
                        {rankLoading ? "Loading rank" : showCareerScoreInRankSlot ? rankDisplayLabel : validRank ? rankLabel : "Not ranked yet"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* ================= METRIC CARDS ================= */}
                <div className="grid grid-cols-2 gap-2.5">
                  {stats.map((s) => (
                    <div
                      key={s.key}
                      className={cn(
                        "rounded-[20px] bg-gradient-to-br p-[1px] shadow-[0_10px_24px_-14px_rgba(37,99,235,0.35)]",
                        s.border
                      )}
                    >
                      <div
                        className={cn(
                          "relative overflow-hidden rounded-[19px] bg-gradient-to-br p-3",
                          s.bg
                        )}
                      >
                        {/* Decorative shapes (low opacity, behind text) */}
                        <div
                          className={cn(
                            "pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full blur-xl",
                            s.glow
                          )}
                        />
                        <div className="pointer-events-none absolute -right-2 top-8 h-12 w-12 rounded-full border border-white/70" />
                        <s.Deco
                          className={cn(
                            "pointer-events-none absolute -bottom-5 -right-3 h-24 w-24",
                            s.deco
                          )}
                          strokeWidth={1.5}
                        />

                        <div className="relative z-10">
                          {/* Icon + label row */}
                          <div className="flex items-center gap-2.5">
                            <div
                              className={cn(
                                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-lg ring-1 ring-inset ring-white/30",
                                s.tile
                              )}
                            >
                              <s.Icon className="h-5 w-5" />
                            </div>
                            <div className="min-w-0">
                              <p
                                className={cn(
                                  "truncate text-[13px] font-extrabold leading-tight",
                                  NAVY
                                )}
                              >
                                {s.label}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] leading-tight text-slate-500">
                                {s.sub}
                              </p>
                            </div>
                          </div>

                          {/* Value */}
                          <div className="mt-2.5 flex items-baseline gap-1">
                            <span
                              className={cn(
                                "text-[34px] font-black leading-none tabular-nums",
                                NAVY
                              )}
                            >
                              {s.value}
                            </span>
                            {s.suffix && (
                              <span className="text-[12px] font-semibold text-slate-500">
                                {s.suffix}
                              </span>
                            )}
                          </div>

                          {/* Progress bar */}
                          <div className={cn("mt-2.5 h-2 overflow-hidden rounded-full", s.track)}>
                            <div
                              className={cn("h-full rounded-full bg-gradient-to-r", s.bar)}
                              style={{ width: `${s.pctBar}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* ================= CTA (Editorial Luxury) ================= */}
                <div className="relative overflow-hidden rounded-[22px] border border-[#E2E8F0] bg-[#FFFFFF] px-3.5 py-3 shadow-card-hover">
                  <div className="pointer-events-none select-none absolute -right-6 -top-10 h-28 w-28 rounded-full bg-[#2563EB]/[0.055] blur-[70px]" />
                  <div className="pointer-events-none select-none absolute -bottom-10 left-10 h-24 w-24 rounded-full bg-[#8B5CF6]/[0.055] blur-[70px]" />
                  <div className="relative flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#D946EF] shadow-md shadow-[#6D28D9]/20 ring-4 ring-white">
                        <Target className="h-6 w-6 text-white" />
                      </span>
                      <div className="min-w-0">
                        <p className={cn("text-[18px] font-extrabold leading-tight", NAVY)}>
                          What&apos;s your Career{" "}
                          <span className="text-[#2563EB]">
                            Score?
                          </span>
                        </p>
                        <p className="text-[13px] font-medium text-[#64748B]">
                          Test your skills now
                        </p>
                      </div>
                    </div>
                    <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#D946EF] px-3.5 py-2 text-[13px] font-bold text-white shadow-md shadow-[#2563EB]/20">
                      Take the Test
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </div>
                  <div className="relative mt-2 inline-flex w-full items-center justify-between gap-2 rounded-full border border-slate-200 bg-[#F8FAFC] py-1.5 pl-3 pr-1.5">
                    <span
                      className={cn("flex min-w-0 items-center gap-2 text-[13px] font-semibold", NAVY)}
                    >
                      <span className="truncate">{hostDomain}</span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#2563EB]/10 px-2.5 py-0.5 text-[10px] font-bold text-[#2563EB] border border-[#2563EB]/20">
                      <CheckCircle className="h-3 w-3" />
                      Verified
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile action bar */}
      <div className="fixed inset-x-0 bottom-0 z-[10000] flex gap-2 border-t border-slate-200 bg-white/90 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur lg:hidden">
        <button
          onClick={handleDownload}
          disabled={downloading || rankLoading}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#2563EB] py-3 text-xs font-bold text-white shadow-lg shadow-[#2563EB]/20 transition hover:bg-[#2563EB] disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Download className="h-4 w-4" />
          <span>{downloading ? "Saving…" : "Download HD Card"}</span>
        </button>
        <button
          onClick={handleCopyCaption}
          className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700 transition hover:border-[#2563EB]"
        >
          <Copy className="h-4 w-4 text-[#2563EB]" />
          <span>{copied ? "Copied" : "Caption"}</span>
        </button>
      </div>
    </div>
  );

  return createPortal(modal, document.body);
}