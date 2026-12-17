"use client";

import React, { useState } from "react";
import { Share2, Check, Copy, Award } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export function ShareCardModal({
  open,
  onClose,
  name,
  username,
  careerScore,
  xp,
  streak,
  targetRole,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
  username?: string | null;
  careerScore: number;
  xp: number;
  streak: number;
  targetRole?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const handle = username || "aarav_dev";
  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/u/${encodeURIComponent(handle)}`
      : `https://careersphereai.codenxte.com/u/${encodeURIComponent(handle)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Share Your CareerScore Card" subtitle="Showcase your verified readiness snapshot with recruiters and peers.">
      <div className="rounded-[18px] bg-brand-gradient p-6 text-white shadow-soft">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5" />
            <span className="text-xs font-bold uppercase tracking-wider text-white/85">
              CareerSphereAI Verified Card
            </span>
          </div>
          <Badge tone="neutral" className="bg-white/20 text-white border-white/25">
            {targetRole || "Candidate"}
          </Badge>
        </div>

        <div className="mt-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-xl font-extrabold">{name}</p>
            <p className="text-xs text-white/80">@{handle}</p>
          </div>
          <div className="text-right">
            <p className="text-4xl font-extrabold tabular-nums leading-none">{careerScore}%</p>
            <p className="text-[11px] font-semibold text-white/85 mt-1">CareerScore</p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 pt-4 border-t border-white/20 text-xs">
          <div>
            <p className="text-white/75">Total XP</p>
            <p className="text-base font-bold tabular-nums">{xp.toLocaleString()}</p>
          </div>
          <div>
            <p className="text-white/75">Active Streak</p>
            <p className="text-base font-bold tabular-nums">{streak} Days</p>
          </div>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        <div className="flex items-center gap-2 rounded-xl border border-[#E1E5F5] bg-[#F5F6FF] px-3 py-2.5">
          <span className="text-xs text-[#68739B] truncate flex-1">{shareUrl}</span>
          <Button size="sm" variant="soft" onClick={handleCopy}>
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy Link"}
          </Button>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Done
          </Button>
          <a
            href={`/u/${encodeURIComponent(handle)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-brand-gradient px-5 h-10 text-sm font-semibold text-white whitespace-nowrap shrink-0"
          >
            <Share2 className="h-4 w-4" />
            Open Public Card
          </a>
        </div>
      </div>
    </Modal>
  );
}
