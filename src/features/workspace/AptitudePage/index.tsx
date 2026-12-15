"use client";
import dynamic from 'next/dynamic';
import { useCallback, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Target, Zap, BookOpen } from 'lucide-react';
import { useAptitude } from '@/hooks/useAptitude';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/Button';
import AptitudeTabs, { type AptitudeView as AptitudeTabView } from '@/features/workspace/AptitudePage/components/AptitudeTabs';
import { useTabQuery } from '@/hooks/useTabQuery';

const AnalyticsView = dynamic(() => import('@/features/workspace/AptitudePage/components/AnalyticsView'), {
  loading: () => <GlobalLoader variant="section" label="Loading analytics…" />,
  ssr: false,
});
const PracticeView = dynamic(() => import('@/features/workspace/AptitudePage/components/PracticeView'), {
  loading: () => <GlobalLoader variant="section" label="Loading practice…" />,
  ssr: false,
});
const TopicsView = dynamic(() => import('@/features/workspace/AptitudePage/components/TopicsView'), {
  loading: () => <GlobalLoader variant="section" label="Loading topics…" />,
  ssr: false,
});
const HistoryView = dynamic(() => import('@/features/workspace/AptitudePage/components/HistoryView'), {
  loading: () => <GlobalLoader variant="section" label="Loading history…" />,
  ssr: false,
});
const TestView = dynamic(() => import('@/features/workspace/AptitudePage/components/TestView'), {
  loading: () => <GlobalLoader variant="section" label="Loading test…" />,
  ssr: false,
});
const ResultsView = dynamic(() => import('@/features/workspace/AptitudePage/components/ResultsView'), {
  loading: () => <GlobalLoader variant="section" label="Loading results…" />,
  ssr: false,
});

/* Views that show the tab bar. `test` and `results` are focused flows without tabs. */
const topLevelViews = ['analytics', 'practice', 'topics', 'history'];

export default function AptitudePage() {
  const apt = useAptitude();
  const { view, setView, fetchAnalytics, fetchPracticeMeta, fetchTest } = apt;
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useTabQuery<AptitudeTabView>({
    defaultTab: "analytics",
    validTabs: ["analytics", "practice", "topics", "history"] as const,
    aliasMap: {
      overview: "analytics",
    },
    storageKey: "careersphere.aptitude.tab",
  });

  // Keep store view synchronized with URL tab when on top-level views
  useEffect(() => {
    if (topLevelViews.includes(activeTab) && view !== activeTab && view !== 'test' && view !== 'results') {
      setView(activeTab);
    }
  }, [activeTab, view, setView]);

  // Analytics is the landing view, so it is prefetched once on mount and then
  // served from the React Query cache. Previously this ran on every `view`
  // change, re-fetching the same payload each time the user tabbed back.
  useQuery({
    queryKey: ['aptitude-analytics'],
    queryFn: async () => {
      await fetchAnalytics();
      return apt.analytics;
    },
    enabled: view === 'analytics',
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
    retry: 1,
  });

  // Practice config metadata (pool sizes per difficulty). Small, cached long,
  // and only needed to tell the user up front if a pool is too small.
  useQuery({
    queryKey: ['aptitude-practice-meta'],
    queryFn: () => fetchPracticeMeta(),
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 30,
    retry: 1,
  });

  // Reflect server-side result changes in the cached dashboard and analytics data.
  useEffect(() => {
    if (view === 'results') {
      queryClient.invalidateQueries({ queryKey: ['aptitude-analytics'] });
      queryClient.invalidateQueries({ queryKey: ['aptitude-history'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-performance'] });
      queryClient.invalidateQueries({ queryKey: ['gamify-progress'] });
      queryClient.invalidateQueries({ queryKey: ['user-activities-momentum'] });
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
    }
  }, [view, queryClient]);

  const handleRetry = useCallback(async () => {
    await fetchTest();
  }, [fetchTest]);

  const renderView = () => {
    if (view === 'test' && apt.isSubmitting) {
      return <GlobalLoader variant="page" label="Evaluating your answers…" />;
    }
    if (view === 'test' && !apt.currentTest) {
      return (
        <GlobalLoader
          variant="section"
          label={apt.isLoading ? 'Preparing your test…' : 'Loading test questions…'}
        />
      );
    }
    switch (view) {
      case 'test':
        return <TestView apt={apt} />;
      case 'results':
        return <ResultsView apt={apt} onRetry={handleRetry} />;
      case 'practice':
        return <PracticeView apt={apt} />;
      case 'topics':
        return <TopicsView />;
      case 'history':
        return <HistoryView />;
      case 'analytics':
      default:
        return <AnalyticsView apt={apt} />;
    }
  };

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-2.5">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] via-[#6366F1] to-[#A855F7] text-white shadow-md shadow-indigo-500/25">
            <Target className="h-5 w-5" />
          </span>
          <span>Aptitude Practice</span>
        </span>
      }
      subtitle="Master quantitative, logical, and verbal drills with timed practice mocks and live analytics."
      breadcrumbs={[
        { label: "Career Development", href: "/skills" },
        {
          label: "Aptitude Practice",
          onClick: () => {
            setActiveTab("analytics");
            setView("analytics");
          },
        },
        ...(view !== "analytics"
          ? [
              {
                label:
                  view === "practice"
                    ? "Practice Tests"
                    : view === "topics"
                    ? "Topics"
                    : view === "history"
                    ? "Test History"
                    : view === "test"
                    ? "Active Test"
                    : "Results",
              },
            ]
          : []),
      ]}
      backToOverview={
        view !== "analytics" && view !== "test"
          ? {
              label: "Back to Aptitude Overview",
              onClick: () => {
                setActiveTab("analytics");
                setView("analytics");
              },
            }
          : null
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setActiveTab("topics");
              setView("topics");
            }}
          >
            <BookOpen className="h-4 w-4" />
            Browse Topics
          </Button>
          <Button
            size="sm"
            variant="gradient"
            onClick={() => {
              setActiveTab("practice");
              setView("practice");
            }}
          >
            <Zap className="h-4 w-4" />
            Quick Practice
          </Button>
        </div>
      }
      tabs={
        topLevelViews.includes(view) ? (
          <AptitudeTabs
            view={(topLevelViews.includes(view) ? view : activeTab) as AptitudeTabView}
            onTabClick={(t) => {
              setActiveTab(t);
              setView(t);
            }}
          />
        ) : null
      }
    >
      {renderView()}
    </PageWrapper>
  );
}
