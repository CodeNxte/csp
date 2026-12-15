"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calculator,
  Calendar,
  CheckCircle2,
  Code2,
  Crown,
  FileText,
  Flame,
  MessageSquare,
  RefreshCw,
  Share2,
  ShieldCheck,
  Star,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Button } from "@/components/ui/Button";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { GradCapArtwork, RisingBarsWatermark } from "@/components/ui/ReferenceIllustrations";
import { ShareCardModal } from "@/components/shared/ShareCardModal";
import { computeCareerScore } from "@/lib/career-metrics";
import { useWorkspaceStore } from "@/stores/workspace-store";
import { cn } from "@/lib/cn";

export default function CareerScorePage() {
  const user = useWorkspaceStore((s) => s.user);
  const pillars = useWorkspaceStore((s) => s.pillars);
  const assessmentsCompleted = useWorkspaceStore((s) => s.assessmentsCompleted);
  const lastRecalculatedLabel = useWorkspaceStore((s) => s.lastRecalculatedLabel);
  const recalculateScore = useWorkspaceStore((s) => s.recalculateScore);

  const [recalculating, setRecalculating] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  const summary = computeCareerScore(pillars);

  const handleRecalculate = () => {
    setRecalculating(true);
    setTimeout(() => {
      recalculateScore();
      setRecalculating(false);
      toast.success(`CareerScore™ recalculated: ${summary.overall}/100`);
    }, 450);
  };

  const pillarCards = [
    {
      key: "skill",
      title: "Skill Score",
      weight: "50% Weight",
      score: pillars.skill,
      cta: "Improve Skill",
      href: "/skills",
      icon: Code2,
      iconBg: "bg-[#EBF2FF] text-[#2563EB]",
    },
    {
      key: "ats",
      title: "Resume ATS Score",
      weight: "16.7% Weight",
      score: pillars.ats,
      cta: "Improve Resume ATS",
      href: "/ats-check",
      icon: FileText,
      iconBg: "bg-[#F3EAFF] text-[#7C3AED]",
    },
    {
      key: "communication",
      title: "Communication Score",
      weight: "16.7% Weight",
      score: pillars.communication,
      cta: "Improve Communication",
      href: "/voice",
      icon: MessageSquare,
      iconBg: "bg-[#EAF3FF] text-[#3B82F6]",
    },
    {
      key: "aptitude",
      title: "Aptitude Score",
      weight: "16.7% Weight",
      score: pillars.aptitude,
      cta: "Improve Aptitude",
      href: "/aptitude",
      icon: Calculator,
      iconBg: "bg-[#F3EAFF] text-[#7C3AED]",
    },
  ];

  return (
    <PageWrapper
      breadcrumbs={[
        { label: "Career Development", href: "/skills" },
        { label: "Career Score" },
      ]}
      title={
        <span className="inline-flex items-center gap-2.5">
          <Star className="h-7 w-7 fill-[#7C3AED] text-[#7C3AED] drop-shadow-xs" />
          <span>CareerScore™</span>
        </span>
      }
      subtitle={`50% Skill Score + 50% Core Pillars (Resume ATS + Communication + Aptitude). · Updated ${lastRecalculatedLabel}`}
      actions={
        <>
          <Button variant="secondary" onClick={() => setShareOpen(true)}>
            <Share2 className="h-4 w-4 text-[#4F46E5]" />
            <span>Share Card</span>
          </Button>
          <Button variant="gradient" onClick={handleRecalculate} disabled={recalculating}>
            <RefreshCw className={cn("h-4 w-4", recalculating && "animate-spin")} />
            <span>{recalculating ? "Recalculating…" : "Recalculate"}</span>
          </Button>
        </>
      }
    >
      {/* Row 1: 2-Card Hero Row (Gauge + Diagnostic Summary) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 items-stretch">
        {/* Left Gauge Card */}
        <section className="cs-hero-card relative overflow-hidden lg:col-span-6 flex flex-col sm:flex-row items-center gap-6 p-6">
          <RisingBarsWatermark className="absolute right-4 bottom-2 h-28 w-40 opacity-80" />

          <div className="shrink-0 z-10">
            <ProgressRing
              value={Math.max(summary.overall, 27)}
              size={146}
              strokeWidth={12}
              openBottom={false}
              label={`${summary.overall}%`}
              valueClassName="text-[32px]"
              gradientColors={["#38BDF8", "#6366F1", "#EC4899"]}
            />
          </div>

          <div className="z-10 text-center sm:text-left">
            <p className="text-[15px] font-extrabold text-[#11183F]">CareerScore™</p>
            <p className="cs-tabular mt-1 text-[42px] font-extrabold leading-none text-[#11183F]">
              {summary.overall}
              <span className="text-[22px] font-bold text-[#7C86A8]">/100</span>
            </p>
            <span
              className={cn(
                "mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-bold",
                summary.status === "Strong"
                  ? "bg-[#E6F9F0] text-[#059669]"
                  : "bg-[#FEECEF] text-[#E11D48]",
              )}
            >
              {summary.status === "Strong" ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" />
              )}
              <span>{summary.status}</span>
            </span>
          </div>
        </section>

        {/* Right Diagnostic Summary Card */}
        <section className="cs-frosted-card lg:col-span-6 flex flex-col justify-between p-6">
          <div>
            <div className="flex items-center gap-2">
              <FileText className="h-5 w-5 text-[#6366F1]" />
              <h2 className="text-[17px] font-extrabold text-[#11183F] underline decoration-[#4F46E5]/50 underline-offset-4">
                Diagnostic Summary
              </h2>
            </div>

            <p className="mt-3 text-[14px] font-medium leading-relaxed text-[#2F3A5E]">
              Early baseline captured. Complete a skill assessment, resume scan, or speaking
              scenario to lift your score.{" "}
              <strong className="font-extrabold text-[#11183F]">
                {summary.highestLeverage.label} ({summary.highestLeverage.score}%)
              </strong>{" "}
              has the highest leverage right now — lifting it boosts your CareerScore™ fastest.
            </p>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-2.5 border-t border-[#EDF0FA] pt-4 text-xs font-semibold text-[#4B5578] sm:grid-cols-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-[#6366F1] shrink-0" />
              <span>Evaluated {lastRecalculatedLabel}</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#10B981] shrink-0" />
              <span className="cs-tabular">{assessmentsCompleted} assessments completed</span>
            </div>
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-[#F97316] shrink-0" />
              <span className="cs-tabular">{user.streakDays}d practice streak</span>
            </div>
          </div>
        </section>
      </div>

      {/* Row 2: Full-width Highest-leverage Next Action Strip */}
      <section className="relative overflow-hidden rounded-[20px] border border-[#E4D8FF] bg-gradient-to-r from-[#F4F0FF]/95 via-[#F7F1FF]/95 to-[#F1ECFF]/95 px-5 py-4 shadow-[0_8px_24px_rgba(139,92,246,0.08)]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#7C3AED] shadow-sm border border-[#E6DCFF]">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[14.5px] font-extrabold text-[#11183F]">
                Highest-leverage next action:{" "}
                <span className="text-[#4F46E5]">
                  {summary.highestLeverage.label} ({summary.highestLeverage.score}%)
                </span>
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#5B6488]">
                Accelerate your career journey: Unlock AI-guided mock tests, 50-mark exams &amp;
                resume reviews.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 lg:pr-20">
            <Link
              href={summary.highestLeverage.href}
              className="cs-btn-gradient inline-flex h-10 items-center gap-2 px-5 text-xs font-bold"
            >
              <span>Improve {summary.highestLeverage.label.replace(" Score", "")}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/how-it-works"
              className="cs-btn-white inline-flex h-10 items-center gap-1.5 px-4 text-xs font-bold"
            >
              <span>Learn More</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        <GradCapArtwork className="pointer-events-none hidden xl:block absolute right-3 top-1/2 -translate-y-1/2 h-14 w-20" />
      </section>

      {/* Row 3: 4-Pillar Diagnostic Breakdown */}
      <section className="space-y-3">
        <div>
          <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#11183F]">
            <BarChart3 className="h-4 w-4 text-[#6366F1]" />
            <span>4-Pillar Diagnostic Breakdown</span>
          </h2>
          <p className="text-xs font-medium text-[#5B6488]">
            Launch any module directly to raise its weighted pillar
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {pillarCards.map((p) => {
            const Icon = p.icon;
            const strong = p.score >= 70;
            return (
              <div
                key={p.key}
                className="cs-frosted-card flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:shadow-card-hover"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-full",
                        p.iconBg,
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h3 className="truncate text-[14.5px] font-extrabold text-[#11183F]">
                        {p.title}
                      </h3>
                      <p className="text-xs font-semibold text-[#6B7599]">{p.weight}</p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <span className="cs-tabular text-[30px] font-extrabold text-[#11183F] leading-none">
                      {p.score}%
                    </span>
                    <span
                      className={cn(
                        "rounded-full px-3 py-0.5 text-[11.5px] font-bold",
                        strong ? "bg-[#E6F9F0] text-[#059669]" : "bg-[#FEECEF] text-[#E11D48]",
                      )}
                    >
                      {strong ? "Strong" : "Needs focus"}
                    </span>
                  </div>
                </div>

                <Link
                  href={p.href}
                  className="cs-btn-gradient mt-5 flex h-10 w-full items-center justify-center gap-1.5 px-4 text-xs font-bold"
                >
                  <span>{p.cta}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Row 4: Verified Strengths vs Priority Focus Areas */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Verified Strengths */}
        <section className="cs-frosted-card p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#11183F]">
              <ShieldCheck className="h-5 w-5 text-[#10B981]" />
              <span>Verified Strengths (70%+)</span>
            </h3>
            <span className="text-xs font-bold text-[#4F46E5]">
              {summary.strengths.length} of 4 strong
            </span>
          </div>

          {summary.strengths.length === 0 ? (
            <p className="text-xs font-medium text-[#6B7599]">
              Reach 70% in any pillar to record your first verified strength.
            </p>
          ) : (
            <div className="space-y-3.5">
              {summary.strengths.map((item) => (
                <div key={item.key} className="flex items-center gap-3">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
                  <span className="w-40 shrink-0 text-xs font-bold text-[#11183F] truncate">
                    {item.label}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EEF2FA]">
                    <div
                      className="cs-progress-bar h-full rounded-full transition-all duration-500"
                      style={{ width: `${item.score}%` }}
                    />
                  </div>
                  <span className="cs-tabular w-10 text-right text-xs font-extrabold text-[#11183F]">
                    {item.score}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Priority Focus Areas */}
        <section className="cs-frosted-card p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h3 className="flex items-center gap-2 text-[15px] font-extrabold text-[#11183F]">
              <AlertTriangle className="h-5 w-5 text-[#F59E0B]" />
              <span>Priority Focus Areas (&lt; 70%)</span>
            </h3>
            <span className="text-xs font-bold text-[#7C3AED]">
              {summary.focusAreas.length} to improve
            </span>
          </div>

          {summary.focusAreas.length === 0 ? (
            <p className="text-xs font-medium text-[#059669]">
              All 4 pillars are above 70%! Keep practicing to push toward 95+.
            </p>
          ) : (
            <div className="space-y-3">
              {summary.focusAreas.map((item) => (
                <div key={item.key} className="flex items-center gap-3">
                  <AlertCircle className="h-4 w-4 shrink-0 text-[#E11D48]" />
                  <span className="w-32 shrink-0 text-xs font-bold text-[#11183F] truncate">
                    {item.label}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#EEF2FA]">
                    <div
                      className="cs-progress-bar h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(item.score, 2)}%` }}
                    />
                  </div>
                  <span className="cs-tabular w-9 text-right text-xs font-extrabold text-[#11183F]">
                    {item.score}%
                  </span>
                  <Link
                    href={item.href}
                    className="cs-btn-lavender inline-flex h-7 items-center gap-1 px-3 text-[11px] font-bold whitespace-nowrap"
                  >
                    <span>Practice</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        name={user.fullName}
        role={user.targetRole}
        score={summary.overall}
        xp={user.xp}
        rank={2}
        level={user.level}
      />
    </PageWrapper>
  );
}
