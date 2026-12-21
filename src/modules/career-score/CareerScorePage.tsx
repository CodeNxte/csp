"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Brain,
  CheckCircle2,
  FileCheck2,
  Gauge,
  Layers,
  Mic,
  RefreshCw,
  Share2,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { CircularProgress, LinearProgress } from "@/components/ui/Progress";
import { IconContainer, type IconTone } from "@/components/ui/IconContainer";
import { ShareCardModal } from "@/components/ui/ShareCardModal";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { StaggerGrid, StaggerItem, FadeInUp } from "@/components/ui/MotionPrimitives";
import { useAuthStore } from "@/stores/auth-store";
import { performanceService } from "@/services/api";

interface PillarDiagnostic {
  key: string;
  label: string;
  weight?: number;
  weightLabel?: string;
  score: number;
  gap?: number;
  status: string;
  recommendation?: string;
  detail?: string;
  href: string;
  actionLabel: string;
}

interface CareerScoreData {
  careerScore: number;
  overallScore: number;
  skillScore: number;
  atsScore: number;
  communicationScore: number;
  aptitudeScore: number;
  consistencyScore: number;
  status: string | { label: string; tone?: string; summary?: string };
  pillars?: PillarDiagnostic[];
  highestLeverage?: PillarDiagnostic | null;
  strengths?: PillarDiagnostic[];
  focusAreas?: PillarDiagnostic[];
  history: Array<{
    date: string;
    overallScore: number;
    skillScore: number;
    atsScore: number;
    communicationScore: number;
    aptitudeScore: number;
  }>;
}

const PILLAR_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  skill: Layers,
  ats: FileCheck2,
  communication: Mic,
  aptitude: Brain,
};

const PILLAR_TONES: Record<string, IconTone> = {
  skill: "blue",
  ats: "purple",
  communication: "pink",
  aptitude: "success",
};

export function CareerScorePage() {
  const { user } = useAuthStore();
  const [data, setData] = useState<CareerScoreData | null>(null);
  const [loading, setLoading] = useState(true);
  const [recalculating, setRecalculating] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    let active = true;
    performanceService
      .getSummary()
      .then((res) => {
        if (active) setData(res as unknown as CareerScoreData);
      })
      .catch(() => {
        toast.error("Failed to load CareerScore diagnostics.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRecalculate = async () => {
    setRecalculating(true);
    try {
      const updated = (await performanceService.recalculate()) as unknown as CareerScoreData;
      setData(updated);
      toast.success("CareerScore recalculated from your latest attempts.");
    } catch {
      toast.error("Could not recalculate score right now.");
    } finally {
      setRecalculating(false);
    }
  };

  if (loading || !data) {
    return (
      <PageWrapper title="CareerScore™ Analytics" subtitle="Loading pillar weights and diagnostics...">
        <div className="space-y-6">
          <LoadingSkeleton className="h-60 rounded-[24px]" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <LoadingSkeleton className="h-44 rounded-[20px]" />
            <LoadingSkeleton className="h-44 rounded-[20px]" />
            <LoadingSkeleton className="h-44 rounded-[20px]" />
            <LoadingSkeleton className="h-44 rounded-[20px]" />
          </div>
        </div>
      </PageWrapper>
    );
  }

  const pillars = Array.isArray(data.pillars) ? data.pillars : [];
  const strengths = Array.isArray(data.strengths) ? data.strengths : [];
  const focusAreas = Array.isArray(data.focusAreas) ? data.focusAreas : [];
  const history = Array.isArray(data.history) ? data.history : [];
  const statusLabel =
    typeof data.status === "string" ? data.status : data.status?.label || "Progressing";

  const chartData = pillars.map((p) => ({
    name: p.label.split(" ")[0],
    score: p.score,
    target: 85,
  }));

  return (
    <PageWrapper
      title="CareerScore™ Diagnostics"
      subtitle="Analytics-only hub: transparent 0–100 career readiness index powered by verified assessments and ATS signals."
      icon={<Gauge className="h-5 w-5" />}
      actions={
        <div className="flex flex-wrap items-center gap-2.5">
          <Button variant="outline" size="sm" loading={recalculating} onClick={handleRecalculate}>
            <RefreshCw className="h-3.5 w-3.5 text-[#3185F6]" />
            <span>Recalculate</span>
          </Button>
          <Button variant="primary" size="sm" onClick={() => setShareOpen(true)}>
            <Share2 className="h-3.5 w-3.5" />
            <span>Share Card</span>
          </Button>
        </div>
      }
    >
      {/* Reference 2 Hero Analytics Card */}
      <FadeInUp>
        <Card tint="glass" padding="lg" className="relative overflow-hidden">
          <div
            aria-hidden
            className="pointer-events-none select-none absolute -top-28 -right-28 h-72 w-72 rounded-full bg-gradient-to-br from-[#3185F6]/[0.05] via-[#7138E8]/[0.05] to-[#D94FEA]/[0.04] blur-[90px]"
          />
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-x-6 gap-y-5 items-center">
            <div className="lg:col-span-4 flex flex-col items-center justify-center border-b lg:border-b-0 lg:border-r border-[#E1E5F5] pb-6 lg:pb-0 lg:pr-6">
              <CircularProgress
                value={data.careerScore}
                size={188}
                strokeWidth={14}
                label={`${data.careerScore}`}
                sublabel="out of 100"
                variant="gradient"
              />
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <Badge tone={data.careerScore >= 75 ? "success" : data.careerScore >= 55 ? "blue" : "warning"}>
                  {statusLabel}
                </Badge>
                <span className="rounded-full bg-[#EAF3FF] px-3 py-0.5 text-xs font-bold text-[#3185F6] tabular-nums">
                  Consistency {data.consistencyScore}%
                </span>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-5">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#3185F6]">
                  Diagnostic Summary
                </p>
                <h2 className="text-xl sm:text-2xl lg:text-[28px] font-extrabold text-[#111B55] mt-1 leading-tight">
                  {data.careerScore >= 80
                    ? "Interview-ready momentum across your core pillars"
                    : data.careerScore >= 60
                      ? "Strong base — close one focused gap to cross 80+"
                      : "Foundation stage — complete key drills to build momentum"}
                </h2>
                <p className="text-sm text-[#475280] mt-2 leading-relaxed">
                  CareerScore blends Skill Mastery, Resume &amp; ATS Fit, Communication &amp; Voice, and Aptitude Speed into one live placement readiness metric.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[
                    { label: "Skill Mastery", wt: "50%", cls: "bg-[#EAF3FF] text-[#3185F6]" },
                    { label: "Resume & ATS", wt: "16.7%", cls: "bg-[#F0EBFF] text-[#7138E8]" },
                    { label: "Communication", wt: "16.7%", cls: "bg-[#FBEAFF] text-[#B832C9]" },
                    { label: "Aptitude", wt: "16.7%", cls: "bg-[#E6FAF3] text-[#0F8C61]" },
                  ].map((w) => (
                    <span key={w.label} className={`rounded-full px-3 py-1 text-[11px] font-bold ${w.cls}`}>
                      {w.label} · {w.wt}
                    </span>
                  ))}
                </div>
              </div>

              {data.highestLeverage && (
                <div className="rounded-[20px] border border-[#7138E8]/20 bg-gradient-to-r from-[#EAF3FF]/80 via-[#F0EBFF]/85 to-[#FBEAFF]/75 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#7138E8]">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Highest-Leverage Next Action</span>
                    </div>
                    <p className="text-sm font-extrabold text-[#111B55]">
                      Improve {data.highestLeverage.label} ({data.highestLeverage.score}% → 85%+)
                    </p>
                    <p className="text-xs text-[#475280]">
                      {data.highestLeverage.recommendation || data.highestLeverage.detail}
                    </p>
                  </div>
                  <Link
                    href={data.highestLeverage.href}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-brand-gradient px-5 h-10 text-xs font-bold text-white shadow-soft whitespace-nowrap shrink-0 hover:brightness-105 transition-all"
                  >
                    <span>{data.highestLeverage.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </div>
          </div>
        </Card>
      </FadeInUp>

      {/* 4-Pillar Diagnostic Grid */}
      <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-3.5 gap-y-4" stagger={0.06}>
        {pillars.map((pillar) => {
          const Icon = PILLAR_ICONS[pillar.key] || Gauge;
          const iconTone = PILLAR_TONES[pillar.key] || "blue";
          const tone =
            pillar.score >= 75 ? "success" : pillar.score >= 55 ? "blue" : "warning";
          const gap = pillar.gap ?? Math.max(0, 85 - pillar.score);
          const weightText =
            pillar.weightLabel || (pillar.weight != null ? `${pillar.weight}% wt` : "");
          const desc = pillar.recommendation || pillar.detail || "";
          return (
            <StaggerItem key={pillar.key}>
              <Card tint="glass" interactive className="h-full flex flex-col justify-between" padding="md">
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <IconContainer tone={iconTone} size="md">
                      <Icon className="h-5 w-5" />
                    </IconContainer>
                    <Badge tone={tone}>{pillar.status}</Badge>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-sm font-extrabold text-[#111B55]">{pillar.label}</h3>
                      {weightText && (
                        <span className="text-[11px] font-bold text-[#68739B]">{weightText}</span>
                      )}
                    </div>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-3xl font-extrabold text-[#111B55] tabular-nums">
                        {pillar.score}%
                      </span>
                      {gap > 0 && (
                        <span className="text-xs font-semibold text-[#68739B] tabular-nums">
                          ({gap} pts to 85)
                        </span>
                      )}
                    </div>
                  </div>

                  <LinearProgress
                    value={pillar.score}
                    color={pillar.score >= 75 ? "success" : pillar.score >= 55 ? "gradient" : "warning"}
                  />

                  <p className="text-xs text-[#68739B] leading-relaxed">{desc}</p>
                </div>

                <Link
                  href={pillar.href}
                  className="mt-5 inline-flex items-center justify-between gap-2 rounded-full bg-[#F5F6FF] hover:bg-[#EAF3FF] text-[#3185F6] px-4 h-9 text-xs font-bold transition-colors whitespace-nowrap"
                >
                  <span>{pillar.actionLabel}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>
            </StaggerItem>
          );
        })}
      </StaggerGrid>

      {/* Bottom: Charts + Strengths vs Focus Areas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
        <Card tint="glass" className="lg:col-span-7 h-full flex flex-col justify-between" padding="md">
          <CardHeader
            title="Pillar Benchmark Comparison"
            subtitle="Current score vs. 85% target placement readiness threshold"
            icon={<TrendingUp className="h-4 w-4" />}
          />
          <div className="flex-1 min-h-[256px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E5F5" />
                <XAxis dataKey="name" tick={{ fill: "#68739B", fontSize: 12 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#68739B", fontSize: 12 }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 14,
                    border: "1px solid #E1E5F5",
                    backgroundColor: "#FFFFFF",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="score" name="Your Score" fill="#3185F6" radius={[8, 8, 0, 0]} />
                <Bar dataKey="target" name="Target (85%)" fill="#E1E5F5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card tint="glass" className="lg:col-span-5 h-full flex flex-col justify-between space-y-4" padding="md">
          <div>
            <h3 className="text-base font-extrabold text-[#111B55]">Strengths (70%+)</h3>
            <div className="mt-2.5 space-y-2">
              {strengths.length === 0 ? (
                <p className="text-xs text-[#68739B]">
                  Cross 70% in any pillar to lock in verified strengths.
                </p>
              ) : (
                strengths.map((s) => (
                  <div
                    key={s.key}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[#16B981]/10 border border-[#16B981]/20 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <CheckCircle2 className="h-4 w-4 text-[#16B981] shrink-0" />
                      <span className="text-xs font-bold text-[#111B55] truncate">{s.label}</span>
                    </div>
                    <span className="text-xs font-extrabold text-[#0F8C61] tabular-nums">{s.score}%</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="pt-3 border-t border-[#E1E5F5]">
            <h3 className="text-base font-extrabold text-[#111B55]">Priority Focus Areas</h3>
            <div className="mt-2.5 space-y-2">
              {focusAreas.length === 0 ? (
                <p className="text-xs text-[#0F8C61] font-bold">
                  All pillars are currently at 70% or higher!
                </p>
              ) : (
                focusAreas.map((f) => (
                  <Link
                    key={f.key}
                    href={f.href}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[#F5F6FF] border border-[#E1E5F5] px-3.5 py-2.5 hover:border-[#3185F6]/45 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#111B55] truncate">{f.label}</p>
                      <p className="text-[11px] text-[#68739B] truncate">{f.actionLabel}</p>
                    </div>
                    <Badge tone="warning">{f.score}%</Badge>
                  </Link>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Historical Trajectory Chart */}
      {history.length > 1 && (
        <Card tint="glass" padding="md">
          <CardHeader
            title="Historical CareerScore Trajectory"
            subtitle="Readiness evolution across your recorded checkpoints"
            icon={<Gauge className="h-4 w-4 text-[#7138E8]" />}
          />
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={history.map((h) => ({
                  date: new Date(h.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
                  overall: h.overallScore,
                  skill: h.skillScore,
                  ats: h.atsScore,
                }))}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#E1E5F5" />
                <XAxis dataKey="date" tick={{ fill: "#68739B", fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#68739B", fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="overall" name="CareerScore" stroke="#7138E8" fill="#F0EBFF" strokeWidth={2.5} />
                <Area type="monotone" dataKey="skill" name="Skill" stroke="#3185F6" fill="transparent" strokeWidth={1.8} />
                <Area type="monotone" dataKey="ats" name="ATS" stroke="#16B981" fill="transparent" strokeWidth={1.8} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
      )}

      <ShareCardModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        name={user?.name || "Aarav Sharma"}
        username={user?.username}
        careerScore={data.careerScore}
        xp={user?.xp ?? 0}
        streak={user?.streak ?? 0}
        targetRole={typeof user?.target_role === "string" ? user.target_role : undefined}
      />
    </PageWrapper>
  );
}

export default CareerScorePage;
