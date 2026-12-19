"use client";

import React, { useEffect, useState } from "react";
import { Award, CheckCircle2, Flame, Lock, RefreshCw, Shield, Sparkles, Zap } from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { LinearProgress } from "@/components/ui/Progress";
import { IconContainer } from "@/components/ui/IconContainer";
import { Modal } from "@/components/ui/Modal";
import { LoadingSkeleton } from "@/components/ui/LoadingSkeleton";
import { gamifyService } from "@/services/api";

interface BadgeRow {
  id: string;
  title: string;
  description: string;
  category: string;
  xpReward: number;
  earned: boolean;
  earnedAt: string | null;
}

export function AchievementsPage() {
  const [badges, setBadges] = useState<BadgeRow[]>([]);
  const [progress, setProgress] = useState<{ xp: number; level: number; streak: number; levelProgress?: { percent: number; intoLevel: number; needed: number } } | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [inspecting, setInspecting] = useState<BadgeRow | null>(null);

  const loadAll = async () => {
    try {
      const [bRes, gRes] = await Promise.all([
        gamifyService.getBadges(),
        gamifyService.getProgress(),
      ]);
      setBadges(((bRes as { badges?: BadgeRow[] }).badges || []));
      setProgress(gRes as unknown as typeof progress);
    } catch {
      toast.error("Could not load achievements.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadAll();
    });
  }, []);

  const handleCheck = async () => {
    setChecking(true);
    try {
      await gamifyService.checkAchievements();
      await loadAll();
      toast.success("Achievements synced!");
    } catch {
      toast.error("Could not check achievements.");
    } finally {
      setChecking(false);
    }
  };

  if (loading) {
    return (
      <PageWrapper title="XP & Achievements" subtitle="Loading your badge cabinet and tier progress...">
        <LoadingSkeleton className="h-72" />
      </PageWrapper>
    );
  }

  const earnedCount = badges.filter((b) => b.earned).length;
  const pct = badges.length > 0 ? Math.round((earnedCount / badges.length) * 100) : 0;
  const tierLabel = progress?.level
    ? String(progress.level).match(/^(lv|level)/i)
      ? String(progress.level)
      : `Level ${progress.level}`
    : "Level 1";

  return (
    <PageWrapper
      title="XP & Achievements"
      subtitle="Collect milestone badges across Skill Engine, Aptitude, Resume ATS, and Interview Studio."
      icon={<Award className="h-5 w-5" />}
      actions={
        <Button size="sm" variant="outline" loading={checking} onClick={handleCheck}>
          <RefreshCw className="h-3.5 w-3.5 text-[#3185F6]" />
          <span>Sync Badges</span>
        </Button>
      }
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatisticCard label="Total XP" value={(progress?.xp ?? 0).toLocaleString()} subtext="Lifetime earned" icon={<Zap className="h-5 w-5" />} tone="blue" />
        <StatisticCard label="Current Tier" value={tierLabel} subtext={`${progress?.levelProgress?.percent ?? 0}% to next tier`} icon={<Sparkles className="h-5 w-5" />} tone="purple" />
        <StatisticCard label="Badges Unlocked" value={`${earnedCount}/${badges.length}`} subtext={`${pct}% collection`} icon={<Shield className="h-5 w-5" />} tone="success" />
        <StatisticCard label="Active Streak" value={`${progress?.streak ?? 0} Days`} subtext="Daily consistency" icon={<Flame className="h-5 w-5" />} tone="pink" />
      </div>

      <Card tint="lavender" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3">
          <div>
            <h2 className="text-base font-extrabold text-[#111B55]">
              {tierLabel} Tier Progression
            </h2>
            <p className="text-xs text-[#68739B]">
              {progress?.levelProgress?.intoLevel ?? 0} / {progress?.levelProgress?.needed ?? 250} XP toward next tier
            </p>
          </div>
          <Badge tone="purple">{progress?.levelProgress?.percent ?? 0}%</Badge>
        </div>
        <LinearProgress value={progress?.levelProgress?.percent ?? 0} />
      </Card>

      <Card padding="md">
        <CardHeader title="Badge Showcase" subtitle="Click any badge to inspect unlock criteria." />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {badges.map((b, idx) => (
            <button
              key={b.id}
              type="button"
              onClick={() => setInspecting(b)}
              className={`text-left rounded-[20px] border p-4 transition-all hover:-translate-y-0.5 cursor-pointer ${
                b.earned
                  ? idx % 3 === 1
                    ? "border-[#F59E0B]/30 bg-gradient-to-b from-[#FFF8E7] to-white shadow-card hover:shadow-card-hover"
                    : idx % 3 === 0
                      ? "border-[#7138E8]/20 bg-gradient-to-b from-[#F3EDFF] to-white shadow-card hover:shadow-card-hover"
                      : "border-[#3185F6]/20 bg-gradient-to-b from-[#EAF3FF] to-white shadow-card hover:shadow-card-hover"
                  : "border-[#E1E5F5] bg-white/75 opacity-80 hover:opacity-100"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <IconContainer
                  tone={b.earned ? (idx % 3 === 1 ? "gold" : idx % 3 === 0 ? "gradient-purple" : "gradient-blue") : "blue"}
                  size="lg"
                  shape="rounded"
                >
                  {b.earned ? <CheckCircle2 className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
                </IconContainer>
                <Badge tone={b.earned ? "success" : "neutral"}>+{b.xpReward} XP</Badge>
              </div>
              <p className="text-sm font-extrabold text-[#111B55] mt-3">{b.title}</p>
              <p className="text-xs text-[#68739B] mt-1 line-clamp-2">{b.description}</p>
            </button>
          ))}
        </div>
      </Card>

      <Modal
        open={Boolean(inspecting)}
        onClose={() => setInspecting(null)}
        title={inspecting?.title}
        subtitle={inspecting?.category}
      >
        {inspecting && (
          <div className="space-y-4">
            <p className="text-sm text-[#68739B] leading-relaxed">{inspecting.description}</p>
            <div className="flex items-center justify-between rounded-xl bg-[#F5F6FF] border border-[#E1E5F5] px-4 py-3 text-xs">
              <span className="font-semibold text-[#111B55]">Reward Value</span>
              <Badge tone="purple">+{inspecting.xpReward} XP</Badge>
            </div>
            <Badge tone={inspecting.earned ? "success" : "warning"}>
              {inspecting.earned
                ? `Unlocked on ${inspecting.earnedAt ? new Date(inspecting.earnedAt).toLocaleDateString() : "profile"}`
                : "Locked — complete this milestone to unlock"}
            </Badge>
          </div>
        )}
      </Modal>
    </PageWrapper>
  );
}

export default AchievementsPage;
