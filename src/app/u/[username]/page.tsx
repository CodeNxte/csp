"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Award, Flame, Zap, ArrowLeft } from "lucide-react";
import { apiFetch } from "@/lib/http";
import { CircularProgress } from "@/components/ui/Progress";
import { Badge } from "@/components/ui/Badge";

interface PublicProfileData {
  name: string;
  username: string;
  headline: string;
  location: string | null;
  bio: string | null;
  careerScore: number;
  xp: number;
  streak: number;
  badges: Array<{ badgeId: string; name: string; description: string }>;
}

export default function PublicProfilePage() {
  const params = useParams<{ username: string }>();
  const [data, setData] = useState<PublicProfileData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch<PublicProfileData>(`/api/data/public-profile/${encodeURIComponent(params.username)}`)
      .then(setData)
      .catch(() => setError("Candidate profile not found."));
  }, [params.username]);

  return (
    <div className="min-h-screen bg-[#F5F6FF] py-12 px-4">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[#3185F6] hover:underline">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to CareerSphereAI</span>
        </Link>

        {error ? (
          <div className="rounded-[24px] border border-[#E1E5F5] bg-white p-10 text-center text-[#68739B]">
            {error}
          </div>
        ) : !data ? (
          <div className="rounded-[24px] border border-[#E1E5F5] bg-white p-10 text-center text-[#68739B]">
            Loading verified profile...
          </div>
        ) : (
          <div className="rounded-[24px] border border-[#E1E5F5] bg-white p-6 sm:p-10 shadow-soft space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <Badge tone="purple">Verified CareerSphereAI Profile</Badge>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-[#111B55]">{data.name}</h1>
                <p className="text-sm font-semibold text-[#3185F6]">{data.headline}</p>
                <p className="text-xs text-[#68739B]">@{data.username}{data.location ? ` · ${data.location}` : ""}</p>
              </div>
              <CircularProgress value={data.careerScore} size={132} label={`${data.careerScore}%`} sublabel="CareerScore" />
            </div>

            {data.bio && <p className="text-sm text-[#68739B] leading-relaxed">{data.bio}</p>}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-[#EAF3FF] p-4">
                <p className="text-xs font-semibold text-[#68739B] flex items-center gap-1.5"><Zap className="h-3.5 w-3.5 text-[#3185F6]" /> Total XP</p>
                <p className="text-xl font-extrabold text-[#111B55] mt-1 tabular-nums">{data.xp.toLocaleString()}</p>
              </div>
              <div className="rounded-2xl bg-[#F0EBFF] p-4">
                <p className="text-xs font-semibold text-[#68739B] flex items-center gap-1.5"><Flame className="h-3.5 w-3.5 text-[#7138E8]" /> Streak</p>
                <p className="text-xl font-extrabold text-[#111B55] mt-1 tabular-nums">{data.streak} Days</p>
              </div>
              <div className="rounded-2xl bg-[#FBEAFF] p-4 col-span-2 sm:col-span-1">
                <p className="text-xs font-semibold text-[#68739B] flex items-center gap-1.5"><Award className="h-3.5 w-3.5 text-[#D94FEA]" /> Badges</p>
                <p className="text-xl font-extrabold text-[#111B55] mt-1 tabular-nums">{data.badges.length}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
