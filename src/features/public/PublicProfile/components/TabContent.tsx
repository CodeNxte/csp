"use client";
import { Card, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Award } from 'lucide-react';
import type { PublicProfileData } from '@/features/public/PublicProfile/components/ProfileHeader';

/** The full public profile, including the tabbed sections. */
export interface TabbedProfile extends PublicProfileData {
  resume: { lastUpdated?: string | null; atsScore?: number | null };
  skills: string[];
  achievements: string[];
}

/** Which section TabContent renders. */
export type ProfileTab = 'resume' | 'skills' | 'achievements';

export interface TabContentProps {
  activeTab: ProfileTab;
  profile: TabbedProfile;
}

export default function TabContent({ activeTab, profile }: TabContentProps) {
  if (activeTab === 'resume') {
    return (
      <Card className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-6 shadow-sm">
        <CardTitle className="text-lg font-bold text-slate-900">Resume</CardTitle>
        <CardContent className="mt-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-900">Last updated: {profile.resume.lastUpdated ?? '—'}</p>
              <p className="text-sm font-medium text-slate-500 mt-1">ATS Score: {profile.resume.atsScore ?? 0}%</p>
            </div>
            <Button variant="secondary" size="sm" className="rounded-full border border-slate-200 bg-[#FFFFFF] hover:border-[#EFF6FF] text-slate-800 font-semibold shadow-xs">
              View Resume
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (activeTab === 'skills') {
    return (
      <div className="flex flex-wrap gap-2.5">
        {profile.skills.map((skill: string) => (
          <Badge key={skill} color="blue" size="md">
            {skill}
          </Badge>
        ))}
      </div>
    );
  }

  if (activeTab === 'achievements') {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {profile.achievements.map((ach: string, i: number) => (
          <Card key={i} className="rounded-2xl border border-[#E2E8F0] bg-[#FFFFFF] p-5 text-center shadow-sm transition-all hover:border-[#EFF6FF] hover:shadow-md">
            <Award className="w-8 h-8 text-[#2563EB] mx-auto mb-2" />
            <p className="text-sm font-semibold text-slate-900">{ach}</p>
          </Card>
        ))}
      </div>
    );
  }

  return null;
}
