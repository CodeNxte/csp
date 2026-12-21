"use client";

import { Lock, CheckCircle2, Sparkles, Award } from "lucide-react";
import toast from "react-hot-toast";
import type { LucideIcon } from "lucide-react";
import type { Badge as AchievementBadge } from "@/modules/gamification/achievements/badgesData";

export interface BadgeCardProps {
  badge: AchievementBadge;
  /** Glyph shown once the badge is earned. */
  icon: LucideIcon;
}

export function BadgeCard({ badge, icon: Icon }: BadgeCardProps) {
  const isEarned = Boolean(badge.earned);
  const tier = badge.tier || "Bronze";

  const handleCardClick = (): void => {
    if (isEarned) {
      toast.success(
        `Credential "${badge.name}" verified! +${badge.xpReward} XP awarded.`,
        { icon: "🏆" },
      );
    } else {
      toast(
        `Milestone Locked: ${badge.unlockHint || badge.description}`,
        { icon: "🔒" },
      );
    }
  };

  if (!isEarned) {
    // ── Sleek Locked Empty State Card ──
    return (
      <div
        onClick={handleCardClick}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") handleCardClick();
        }}
        className="group relative flex flex-col justify-between rounded-2xl bg-[#F8FAFC]/75 border border-dashed border-slate-300 p-6 shadow-xs transition-all duration-300 hover:border-slate-400 hover:bg-[#F8FAFC] cursor-pointer text-left select-none"
      >
        <div>
          {/* Top Row: Lock Icon & Locked Tier Pill */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-slate-100 border border-[#E2E8F0] text-slate-400 transition-transform group-hover:scale-105">
              <Lock className="h-6 w-6" />
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                {tier} Tier
              </span>
              <span className="text-[11px] font-semibold text-slate-400">
                +{badge.xpReward} XP
              </span>
            </div>
          </div>

          {/* Title & Description */}
          <h3 className="mt-4 text-base font-bold text-slate-800 tracking-tight">
            {badge.name}
          </h3>
          <p className="mt-1 text-xs text-slate-500 leading-relaxed">
            {badge.description}
          </p>

          {/* Clear Instructions on How to Unlock */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-white/80 p-2.5 text-xs text-slate-600 flex items-start gap-2 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-[#2563EB] shrink-0 mt-0.5" />
            <p className="text-[11px] leading-snug">
              <strong className="text-slate-800">How to unlock:</strong>{" "}
              {badge.unlockHint || "Complete the required milestone challenge."}
            </p>
          </div>
        </div>

        {/* Progress or Locked Pill */}
        <div className="mt-4 pt-3 border-t border-slate-200/70">
          {badge.progress > 0 ? (
            <div className="space-y-1.5">
              <div className="flex justify-between text-[11px] font-semibold text-slate-600">
                <span>Progress</span>
                <span className="font-mono text-[#2563EB]">{badge.progress}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-[#EEF2FF] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#D946EF] transition-all duration-500"
                  style={{ width: `${badge.progress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between text-[11px] text-slate-400 font-medium">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3 w-3" /> Locked Milestone
              </span>
              <span className="text-slate-400 uppercase text-[10px] font-bold">
                {badge.category}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ── Earned Active Milestone Card (Editorial Luxury Standard) ──
  return (
    <div
      onClick={handleCardClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") handleCardClick();
      }}
      className="group relative flex flex-col justify-between rounded-[16px] bg-[#FFFFFF] border border-[#E2E8F0] p-6 shadow-card transition-all duration-200 hover:shadow-card-hover hover:border-[#C7D9FF] hover:-translate-y-0.5 cursor-pointer text-left select-none"
    >
      <div>
        {/* Top Row: Luxury Icon & Gradient Tier Pill */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex h-13 w-13 items-center justify-center rounded-2xl bg-gradient-to-br from-[#EFF6FF] via-[#F5F0FF] to-[#EEF4FF] text-[#2563EB] border border-[#C7D9FF] shadow-xs transition-transform group-hover:scale-105">
            <Icon className="h-6 w-6 text-[#2563EB]" />
          </div>

          <div className="flex flex-col items-end gap-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#2563EB] via-[#6D28D9] to-[#D946EF] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-xs">
              <Award className="h-3 w-3" /> {tier}
            </span>
            <span className="text-[11px] font-bold text-[#2563EB]">
              +{badge.xpReward} XP
            </span>
          </div>
        </div>

        {/* Title & Description */}
        <h3 className="mt-4 text-base font-bold text-slate-900 tracking-tight group-hover:text-[#2563EB] transition-colors">
          {badge.name}
        </h3>
        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
          {badge.description}
        </p>

        {/* Credential Code or Category */}
        {badge.credentialCode && (
          <div className="mt-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F8FAFC] border border-slate-200 text-[10px] font-mono font-bold text-slate-700">
            <span>Verified ID:</span>
            <span className="text-[#2563EB]">{badge.credentialCode}</span>
          </div>
        )}
      </div>

      {/* Bottom Status Row */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE] text-xs font-semibold">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#2563EB]" />
          Earned &amp; Verified
        </span>

        <span className="text-[11px] font-semibold text-slate-400">
          {badge.category}
        </span>
      </div>
    </div>
  );
}

export default BadgeCard;
