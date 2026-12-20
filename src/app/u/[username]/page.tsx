"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Check,
  Copy,
  FileCheck2,
  Flame,
  Sparkles,
  Zap,
} from "lucide-react";
import toast from "react-hot-toast";
import { apiFetch } from "@/lib/http";
import { CircularProgress } from "@/components/ui/Progress";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

interface PublicProfileData {
  name: string;
  username: string;
  headline: string;
  location: string | null;
  bio: string | null;
  careerScore: number;
  xp: number;
  streak: number;
  badges: Array<{ badgeId: string; name: string; description: string; earnedAt?: string }>;
  resume?: {
    title?: string | null;
    lastUpdated?: string | null;
    atsScore?: number;
  };
}

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const [data, setData] = useState<PublicProfileData | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    apiFetch<PublicProfileData>(`/api/data/public-profile/${encodeURIComponent(params.username)}`)
      .then(setData)
      .catch(() => setError("Candidate profile not found."));
  }, [params.username]);

  const handleCopyUrl = async () => {
    try {
      const url = typeof window !== "undefined" ? window.location.href : `/u/${params.username}`;
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Public profile link copied!");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Could not copy URL.");
    }
  };

  return (
    <div className="min-h-screen py-10 sm:py-12 px-4">
      <div className="mx-auto max-w-3xl space-y-6">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#3185F6] hover:underline">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to CareerSphereAI</span>
          </Link>
          {data && (
            <Button size="sm" variant="secondary" onClick={handleCopyUrl}>
              {copied ? <Check className="h-3.5 w-3.5 text-[#16B981]" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? "Copied" : "Share Profile"}</span>
            </Button>
          )}
        </div>

        {error ? (
          <div className="rounded-[24px] border border-white/90 bg-white/90 backdrop-blur-md p-10 text-center text-[#68739B] shadow-soft-lg">
            {error}
          </div>
        ) : !data ? (
          <div className="rounded-[24px] border border-white/90 bg-white/90 backdrop-blur-md p-10 text-center text-[#68739B] shadow-soft-lg">
            Loading verified profile...
          </div>
        ) : (
          <div className="space-y-6">
            <div className="rounded-[24px] border border-white/90 bg-white/90 backdrop-blur-md p-6 sm:p-10 shadow-soft-lg space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-2">
                  <Badge tone="purple">Verified CareerSphereAI Profile</Badge>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111B55]">{data.name}</h1>
                  <p className="text-sm font-semibold text-[#3185F6]">{data.headline}</p>
                  <p className="text-xs text-[#68739B]">
                    @{data.username}
                    {data.location ? ` · ${data.location}` : ""}
                  </p>
                </div>
                <CircularProgress value={data.careerScore} size={132} label={`${data.careerScore}%`} sublabel="CareerScore" />
              </div>

              {data.bio && <p className="text-sm text-[#68739B] leading-relaxed">{data.bio}</p>}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-[#EAF3FF] p-4">
                  <p className="text-xs font-semibold text-[#68739B] flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-[#3185F6]" /> Total XP
                  </p>
                  <p className="text-xl font-extrabold text-[#111B55] mt-1 tabular-nums">{data.xp.toLocaleString()}</p>
                </div>
                <div className="rounded-2xl bg-[#F0EBFF] p-4">
                  <p className="text-xs font-semibold text-[#68739B] flex items-center gap-1.5">
                    <Flame className="h-3.5 w-3.5 text-[#7138E8]" /> Streak
                  </p>
                  <p className="text-xl font-extrabold text-[#111B55] mt-1 tabular-nums">{data.streak} Days</p>
                </div>
                <div className="rounded-2xl bg-[#FBEAFF] p-4 col-span-2 sm:col-span-1">
                  <p className="text-xs font-semibold text-[#68739B] flex items-center gap-1.5">
                    <Award className="h-3.5 w-3.5 text-[#D94FEA]" /> Badges
                  </p>
                  <p className="text-xl font-extrabold text-[#111B55] mt-1 tabular-nums">{data.badges.length}</p>
                </div>
              </div>
            </div>

            {data.resume?.title && (
              <div className="rounded-[24px] border border-white/90 bg-white/90 backdrop-blur-md p-6 shadow-soft-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="h-11 w-11 rounded-2xl bg-[#EAF3FF] text-[#3185F6] flex items-center justify-center shrink-0">
                    <FileCheck2 className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#68739B] uppercase tracking-wider">Verified Resume ATS Readiness</p>
                    <h2 className="text-base font-extrabold text-[#111B55]">{data.resume.title}</h2>
                    {data.resume.lastUpdated && (
                      <p className="text-xs text-[#68739B] mt-0.5">
                        Updated {new Date(data.resume.lastUpdated).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>
                <Badge tone="success">ATS Score {data.resume.atsScore ?? 0}%</Badge>
              </div>
            )}

            <div className="rounded-[24px] border border-white/90 bg-white/90 backdrop-blur-md p-6 sm:p-8 shadow-soft-lg space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-extrabold text-[#111B55] flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#7138E8]" />
                  <span>Earned Badges &amp; Credentials</span>
                </h2>
                <Badge tone="blue">{data.badges.length} Earned</Badge>
              </div>

              {data.badges.length === 0 ? (
                <p className="text-sm text-[#68739B] py-4">No public achievement badges unlocked yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {data.badges.map((b) => (
                    <div key={b.badgeId} className="rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/70 p-4 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-[#111B55]">{b.name}</p>
                        <Award className="h-4 w-4 text-[#7138E8] shrink-0" />
                      </div>
                      <p className="text-xs text-[#68739B] leading-relaxed">{b.description}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
