"use client";
import { MapPin, Sparkles, UserPlus, Copy, Globe, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { CircularProgress } from '@/components/ui/Progress';
import toast from 'react-hot-toast';
import { copyToClipboard } from "@/lib/clipboard";

/** The public profile as returned by /api/data/public-profile. */
export interface PublicProfileData {
  name: string;
  headline?: string;
  location?: string;
  /** 0-100. */
  careerScore?: number;
}

/** Share destinations offered under the profile. */
type SharePlatform = 'copy' | 'linkedin' | 'twitter';

export interface ProfileHeaderProps {
  profile: PublicProfileData;
}

export default function ProfileHeader({ profile }: ProfileHeaderProps) {
  const shareProfile = async (platform: SharePlatform): Promise<void> => {
    const url = window.location.href;
    if (platform === 'copy') {
      const ok = await copyToClipboard(url);
      if (ok) toast.success('Profile link copied!');
      else toast.error('Could not copy the link.');
    } else if (platform === 'linkedin') {
      window.open(`https://linkedin.com/sharing/share-offsite/?url=${url}`, '_blank');
    } else if (platform === 'twitter') {
      window.open(`https://twitter.com/intent/tweet?url=${url}&text=Check out my CareerSphereAI profile!`, '_blank');
    }
  };

  return (
    <div className="bg-white pt-12 pb-8 px-4 sm:px-6 lg:px-10 xl:px-14 border-b border-[#E2E8F0] mb-6">
      <div className="mx-auto w-full max-w-[1280px]">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          <div className="w-24 h-24 rounded-[20px] bg-[linear-gradient(105deg,#2563EB_0%,#6D28D9_55%,#D946EF_100%)] flex items-center justify-center text-3xl text-white font-bold shadow-card">
            {(profile.name ?? '?').charAt(0)}
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-extrabold text-[#11183F] tracking-tight">{profile.name}</h1>
            <p className="text-lg text-[#64748B] font-medium mt-1">{profile.headline ?? ''}</p>
            <div className="flex flex-wrap items-center gap-4 mt-3">
              <div className="flex items-center gap-1 text-sm text-[#64748B] font-medium">
                <MapPin className="w-4 h-4 text-[#64748B]" />{profile.location ?? ''}
              </div>
              <Badge color="ai"><Sparkles className="w-3 h-3" />CareerSphereAI</Badge>
            </div>
            <div className="flex items-center gap-3 mt-4">
              <Button size="sm" variant="primary">
                <UserPlus className="w-4 h-4" /> Connect
              </Button>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => shareProfile('copy')}
                  className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white text-[#64748B] shadow-card hover:border-[#C7D9FF] hover:text-[#2563EB] transition-colors"
                  aria-label="Copy link"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => shareProfile('linkedin')}
                  className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white text-[#64748B] shadow-card hover:border-[#C7D9FF] hover:text-[#2563EB] transition-colors"
                  aria-label="Share on LinkedIn"
                >
                  <Globe className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => shareProfile('twitter')}
                  className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-white text-[#64748B] shadow-card hover:border-[#C7D9FF] hover:text-[#2563EB] transition-colors"
                  aria-label="Share on Twitter"
                >
                  <MessageSquare className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
          <div className="flex-shrink-0 self-center sm:self-start">
            <CircularProgress value={profile.careerScore ?? 0} size={80} strokeWidth={6} />
            <p className="text-xs font-semibold text-[#64748B] text-center mt-1 uppercase tracking-wider">Score</p>
          </div>
        </div>
      </div>
    </div>
  );
}
