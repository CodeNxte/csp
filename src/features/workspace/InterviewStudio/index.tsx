"use client";
import { useEffect, useState } from 'react';
import { ArrowRight, BarChart3, Video } from 'lucide-react';
import { PageWrapper } from '@/components/layout/PageWrapper';
import { Button } from '@/components/ui/Button';
import StudioTabs from '@/features/workspace/InterviewStudio/components/StudioTabs';
import type { StudioTabId } from '@/features/workspace/InterviewStudio/components/StudioTabs';
import InterviewOverview from '@/features/workspace/InterviewStudio/components/InterviewOverview';
import QuestionBank from '@/features/workspace/InterviewStudio/components/QuestionBank';
import type { BankFacets } from '@/features/workspace/InterviewStudio/components/QuestionBank';
import ResumeInterviewContent from '@/features/workspace/InterviewStudio/components/ResumeInterviewContent';
import MockInterviewContent from '@/features/workspace/InterviewStudio/components/MockInterviewContent';
import InterviewHistoryView from '@/features/workspace/InterviewStudio/components/InterviewHistoryView';
import interviewService from '@/services/interview.service';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { DataState } from '@/components/shared/DataState';
import { useTabQuery } from '@/hooks/useTabQuery';

export default function InterviewStudio() {
  const [activeTab, setActiveTab] = useTabQuery<StudioTabId>({
    defaultTab: "overview",
    validTabs: ["overview", "interview", "resume", "questions", "reports"] as const,
    aliasMap: {
      analytics: "overview",
      mock: "interview",
      history: "reports",
      report: "reports",
      bank: "questions",
    },
    storageKey: "careersphere.studio.tab",
  });

  const [bankFacets, setBankFacets] = useState<BankFacets | null>(null);
  const [facetsLoading, setFacetsLoading] = useState(true);
  const [facetsError, setFacetsError] = useState(false);

  // Load question-bank facets for the structured Question Bank tab
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setFacetsLoading(true);
        setFacetsError(false);
        const data = await interviewService.getBankFacets();
        if (!cancelled) setBankFacets(data as BankFacets);
      } catch {
        if (!cancelled) { setBankFacets(null); setFacetsError(true); }
      } finally {
        if (!cancelled) setFacetsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <PageWrapper
      title={
        <span className="inline-flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563EB] via-[#6D28D9] to-[#C026D3] text-white shadow-md shadow-indigo-500/20">
            <Video className="h-5 w-5" aria-hidden />
          </span>
          <span>AI Video &amp; Resume Interviews</span>
        </span>
      }
      subtitle="Practice live AI video rounds, CV-grounded follow-ups, curated question drills, and evaluation rubrics."
      breadcrumbs={[
        { label: "Interview Preparation", href: "/studio" },
        { label: "Interview Studio", onClick: () => setActiveTab("overview") },
        ...(activeTab !== "overview"
          ? [
              {
                label:
                  activeTab === "interview"
                    ? "Mock Interview"
                    : activeTab === "resume"
                    ? "Resume Interview"
                    : activeTab === "questions"
                    ? "Question Bank"
                    : "History",
              },
            ]
          : []),
      ]}
      backToOverview={
        activeTab !== "overview"
          ? { label: "Back to Interview Overview", onClick: () => setActiveTab("overview") }
          : null
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {activeTab !== "reports" && (
            <Button
              variant="secondary"
              size="sm"
              pill
              icon={BarChart3}
              onClick={() => setActiveTab("reports")}
            >
              Past Reports
            </Button>
          )}
          <Button
            variant="gradient"
            size="sm"
            pill
            icon={Video}
            onClick={() => setActiveTab("interview")}
          >
            Start New Session <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Button>
        </div>
      }
      tabs={<StudioTabs activeTab={activeTab} onTabClick={setActiveTab} />}
    >
      {activeTab === 'overview' && <InterviewOverview bankFacets={bankFacets} onNavigate={setActiveTab} />}

      {activeTab === 'interview' && <MockInterviewContent />}

      {activeTab === 'resume' && <ResumeInterviewContent />}

      {activeTab === 'questions' && (
        facetsLoading ? <GlobalLoader variant="section" label="Loading question bank…" /> : facetsError ? <DataState isError errorTitle="Could not load question bank" onRetry={() => { setFacetsError(false); setFacetsLoading(true); interviewService.getBankFacets().then(d => setBankFacets(d as BankFacets)).catch(() => setFacetsError(true)).finally(() => setFacetsLoading(false)); }} /> : <QuestionBank external={{ facets: bankFacets }} onPractice={() => setActiveTab('interview')} />
      )}

      {activeTab === 'reports' && <InterviewHistoryView />}
    </PageWrapper>
  );
}
