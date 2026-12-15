"use client";
import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Tabs } from '@/components/ui/Tabs';
import { tabs } from '@/features/public/PublicProfile/components/profileData';
import { dataService } from '@/services/data.service';
import { DataState } from '@/components/shared/DataState';
import ProfileHeader from '@/features/public/PublicProfile/components/ProfileHeader';
import TabContent from '@/features/public/PublicProfile/components/TabContent';
import type { ProfileTab, TabbedProfile } from '@/features/public/PublicProfile/components/TabContent';
import { useTabQuery } from '@/hooks/useTabQuery';
import { BENTO_CANVAS_CLASS } from '@/features/marketing/data/site';

const EMPTY_PROFILE = {
  name: 'Unknown User',
  headline: 'CareerSphereAI Member',
  location: null,
  careerScore: 0,
  resume: { lastUpdated: null, atsScore: 0 },
  skills: [],
  achievements: [],
};

export default function PublicProfile() {
  const { username } = useParams();
  const [activeTab, setActiveTab] = useTabQuery<ProfileTab>({
    defaultTab: "resume",
    validTabs: ["resume", "skills", "achievements"] as const,
    aliasMap: {
      achievement: "achievements",
      badges: "achievements",
      skill: "skills",
    },
    storageKey: "careersphere.publicprofile.tab",
  });
  const [profile, setProfile] = useState<TabbedProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  // Load the public profile from the backend by username. The previous
  // profile is cleared first so switching usernames never shows stale data.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setLoadError(false);
        setProfile(null);
        const data = await dataService.getPublicProfile(String(username));
        if (cancelled) return;
        // Merged row: the API's `location` is `string | null` and the view
        // components fall back with `?? ''`, so keep the merge verbatim.
        setProfile({ ...EMPTY_PROFILE, ...data } as TabbedProfile);
      } catch (err) {
        console.error('Failed to load public profile:', err);
        if (!cancelled) {
          setProfile(null);
          setLoadError(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [username, retryKey]);

  return (
    <PageWrapper>
      <div className={`min-h-dvh ${BENTO_CANVAS_CLASS}`}>
        <DataState
          isLoading={loading}
          isError={loadError}
          loader="page"
          loaderLabel={`Loading @${username}…`}
          errorTitle={loadError ? 'Profile unavailable' : undefined}
          errorMessage="This profile could not be loaded. It may not exist or you may be offline."
          onRetry={() => setRetryKey((k) => k + 1)}
          isEmpty={!profile}
          empty={
            <div className="flex flex-col items-center px-4 py-24 text-center" role="status">
              <p className="text-sm font-semibold text-slate-900">Profile not found</p>
              <p className="mt-1 text-xs text-slate-500 font-medium">No public profile exists for @{username}.</p>
            </div>
          }
        >
          {() => (
            <>
              {/* DataState only invokes this render prop when `profile` is set (isEmpty={!profile}). */}
              <ProfileHeader profile={profile!} />
              <div className="px-4 pb-12 max-w-4xl mx-auto">
                <Tabs variant="segmented" tabs={tabs} active={activeTab} onChange={(id) => setActiveTab(id as ProfileTab)} className="mb-6" />
                <TabContent activeTab={activeTab} profile={profile!} />
              </div>
            </>
          )}
        </DataState>
      </div>
    </PageWrapper>
  );
}
