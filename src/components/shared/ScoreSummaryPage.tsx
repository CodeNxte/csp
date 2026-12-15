"use client";

import type { ReactNode } from "react";
import { ArrowLeft, ArrowRight, Award, Clock, Gauge, Lightbulb, Sparkles, Trophy, Zap } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card, CardContent } from "@/components/ui/Card";
import { CircularProgress } from "@/components/ui/Progress";
import { cn } from "@/lib/cn";

export interface ScoreMetric {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: string;
  subtext?: string;
}

export interface LevelProgressionInfo {
  currentLevel: number | string;
  nextLevel?: number | string | null;
  statusText?: string;
  masteryPercentage?: number;
}

export interface ScoreSummaryPageProps {
  moduleTitle: string;
  moduleIcon?: LucideIcon;
  title: string;
  subtitle: string;
  score: number;
  accuracy?: number;
  xpEarned?: number;
  speedMetric?: { label: string; value: string };
  levelProgression?: LevelProgressionInfo;
  metrics?: ScoreMetric[];
  actionableInsights: string[];
  itemsSection?: {
    title: string;
    subtitle?: string;
    children: ReactNode;
  };
  primaryActionLabel?: string;
  primaryActionIcon?: LucideIcon;
  onPrimaryAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  onDashboardNav?: () => void;
}

export function ScoreSummaryPage({
  moduleTitle,
  moduleIcon: ModuleIcon = Award,
  title,
  subtitle,
  score,
  accuracy,
  xpEarned = 0,
  speedMetric,
  levelProgression,
  metrics,
  actionableInsights,
  itemsSection,
  primaryActionLabel = "Next Level",
  primaryActionIcon: PrimaryIcon = ArrowRight,
  onPrimaryAction,
  secondaryActionLabel = "Back to Roadmap",
  onSecondaryAction,
  onDashboardNav,
}: ScoreSummaryPageProps) {
  const grade =
    score >= 80 ? "Mastery Achieved!" : score >= 60 ? "Proficient!" : score >= 40 ? "Promising Start" : "Needs Practice";
  const gradeColor =
    score >= 80 ? "text-[#16A34A]" : score >= 60 ? "text-[#2563EB]" : score >= 40 ? "text-[#F59E0B]" : "text-[#DC2626]";

  return (
    <div className="space-y-6 fade-in max-w-4xl mx-auto py-2">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        {onSecondaryAction ? (
          <Button size="sm" variant="secondary" onClick={onSecondaryAction} className="gap-1.5">
            <ArrowLeft className="w-3.5 h-3.5" /> {secondaryActionLabel}
          </Button>
        ) : <div />}

        {onDashboardNav && (
          <Button size="sm" variant="ghost" onClick={onDashboardNav} className="text-[#64748B] hover:text-[#11183F] gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-[#2563EB]" /> View Career Score
          </Button>
        )}
      </div>

      {/* Hero Score Card */}
      <Card className="relative overflow-hidden border-[#C7D9FF] bg-gradient-to-br from-[#EFF6FF] via-[#FFFFFF] to-[#F5F0FF] shadow-card">
        <div className="relative flex flex-col sm:flex-row items-center gap-6 py-7 px-6">
          <div className="shrink-0 flex flex-col items-center">
            <CircularProgress value={score} size={128} strokeWidth={11} label="Score" />
          </div>

          <div className="min-w-0 text-center sm:text-left flex-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5F0FF] border border-[#DDD0FF] text-[11px] font-semibold text-[#6D28D9] mb-2">
              <ModuleIcon className="w-3.5 h-3.5" />
              <span>{moduleTitle}</span>
            </div>

            <h2 className={cn("text-2xl font-bold leading-tight", gradeColor)}>{title || grade}</h2>
            <p className="text-xs text-[#64748B] mt-1 leading-relaxed max-w-xl">{subtitle}</p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mt-3.5">
              {xpEarned > 0 && (
                <Badge color="yellow" className="gap-1 font-semibold">
                  <Zap className="w-3 h-3 text-[#F59E0B]" /> +{xpEarned} XP Earned
                </Badge>
              )}
              {accuracy !== undefined && (
                <Badge color="green" className="gap-1">
                  <Gauge className="w-3 h-3 text-[#16A34A]" /> {accuracy}% Accuracy
                </Badge>
              )}
              {speedMetric && (
                <Badge color="gray" className="gap-1">
                  <Clock className="w-3 h-3" /> {speedMetric.label}: {speedMetric.value}
                </Badge>
              )}
              {levelProgression?.statusText && (
                <Badge color="accent" className="gap-1">
                  <Sparkles className="w-3 h-3" /> {levelProgression.statusText}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Level Progression Banner (if next level unlocked) */}
      {levelProgression?.nextLevel && (
        <Card className="border-emerald-200 bg-emerald-50/50">
          <CardContent className="p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center text-[#16A34A]">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-[#11183F] uppercase tracking-wider">Level Progression Unlocked</p>
                <p className="text-sm font-bold text-[#16A34A] mt-0.5">
                  Level {levelProgression.currentLevel} Mastered → Level {levelProgression.nextLevel} is Ready!
                </p>
              </div>
            </div>
            {onPrimaryAction && (
              <Button size="sm" gradient onClick={onPrimaryAction} className="gap-1.5 shrink-0">
                Continue to Level {levelProgression.nextLevel} <PrimaryIcon className="w-3.5 h-3.5" />
              </Button>
            )}
          </CardContent>
        </Card>
      )}

      {/* Metric Tiles */}
      {metrics && metrics.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {metrics.map(({ label, value, icon: Icon, tone, subtext }) => (
            <Card key={label} className="border-[#E2E8F0] bg-[#FFFFFF]">
              <CardContent className="p-4 flex items-center gap-3">
                <div className={cn("p-2 rounded-lg bg-[#FAFBFF] border border-[#E2E8F0]", tone)}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xl font-bold text-[#11183F] tabular-nums leading-none">{value}</p>
                  <p className="text-[11px] text-[#64748B] mt-1 leading-tight">{label}</p>
                  {subtext && <p className="text-[10px] text-[#2563EB] font-medium mt-0.5">{subtext}</p>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Actionable Insights */}
      {actionableInsights.length > 0 && (
        <Card className="border-[#DDD0FF] bg-[#F5F0FF]/50">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#F5F0FF] border border-[#DDD0FF] text-[#6D28D9] flex items-center justify-center">
                <Lightbulb className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-bold text-[#11183F]">Actionable Insights & Growth Areas</h3>
            </div>
            <ul className="space-y-2 pt-1">
              {actionableInsights.map((insight, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-xs text-[#1E293B] leading-relaxed">
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#8B5CF6]" />
                  <span>{insight}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* Detailed Items Section (Question review, words, or phases) */}
      {itemsSection && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#11183F]">{itemsSection.title}</h3>
            {itemsSection.subtitle && (
              <span className="text-xs text-[#64748B]">{itemsSection.subtitle}</span>
            )}
          </div>
          {itemsSection.children}
        </div>
      )}

      {/* Bottom Action Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        {onSecondaryAction && (
          <Button variant="secondary" onClick={onSecondaryAction} className="gap-2">
            <ArrowLeft className="w-4 h-4" /> {secondaryActionLabel}
          </Button>
        )}

        <div className="flex items-center gap-2 ml-auto">
          {onPrimaryAction && (
            <Button gradient onClick={onPrimaryAction} className="gap-2 px-6 font-semibold">
              <PrimaryIcon className="w-4 h-4" /> {primaryActionLabel}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
export default ScoreSummaryPage;
