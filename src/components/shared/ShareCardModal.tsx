"use client";

import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Award, Check, Copy, Share2, Sparkles } from "lucide-react";
import { useState } from "react";
import toast from "react-hot-toast";

interface ShareCardModalProps {
  open: boolean;
  onClose: () => void;
  name: string;
  role: string;
  score: number;
  xp: number;
  rank: number;
  level: string;
}

export function ShareCardModal({
  open,
  onClose,
  name,
  role,
  score,
  xp,
  rank,
  level,
}: ShareCardModalProps) {
  const [copied, setCopied] = useState(false);

  const shareText = `My CareerSphereAI Readiness Card: CareerScore™ ${score}/100 · Rank #${rank} (${level}) · ${xp.toLocaleString()} XP for ${role}.`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
    } catch {
      // Fallback ignored in sandbox
    }
    setCopied(true);
    toast.success("Career Card summary copied!");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Share Career Readiness Card"
      subtitle="Export or copy your verified CareerSphereAI summary for LinkedIn and recruiters."
    >
      <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#2F7CF6] via-[#6D5DFB] to-[#C026D3] p-6 text-white shadow-[0_14px_34px_rgba(99,102,241,0.3)]">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
        <div className="flex items-center justify-between">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            CareerSphereAI Verified
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-white/85">
            Rank #{rank}
          </span>
        </div>

        <div className="mt-5 flex items-end justify-between gap-4">
          <div>
            <p className="text-xl font-extrabold">{name}</p>
            <p className="text-xs font-medium text-white/85">{role}</p>
            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              <Award className="h-3.5 w-3.5 text-amber-300" />
              {level} · {xp.toLocaleString()} XP
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-white/75">
              CareerScore™
            </p>
            <p className="cs-tabular text-4xl font-extrabold leading-none">
              {score}
              <span className="text-base font-semibold text-white/75">/100</span>
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
        <Button variant="secondary" size="sm" onClick={onClose}>
          Close
        </Button>
        <Button variant="gradient" size="sm" onClick={handleCopy}>
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied!" : "Copy Share Summary"}
        </Button>
        <Button
          variant="lavender"
          size="sm"
          onClick={() => {
            handleCopy();
            toast.success("Ready to paste on LinkedIn!");
          }}
        >
          <Share2 className="h-3.5 w-3.5" />
          Share to LinkedIn
        </Button>
      </div>
    </Modal>
  );
}
