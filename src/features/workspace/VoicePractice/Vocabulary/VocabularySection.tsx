"use client";
import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { Button } from '@/components/ui/Button';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import { DataState } from '@/components/shared/DataState';
import { practiceService } from '@/services/practice.service';
import { unlockAudio } from '@/lib/gemini-live/gemini-tts-player';
import VocabularyRoadmap from './Roadmap';
import VocabularyLevelView from './DailyVocabulary';

interface VocabLevel {
  level: number;
  total: number;
  done: number;
  status: string;
  overallScore?: number | null;
}

interface VocabularyRoadmapPage {
  totalLevels: number;
  total: number;
  completedLevels: number;
  currentLevel: number | null;
  page: number;
  pageSize: number;
  hasMore: boolean;
  levels: VocabLevel[];
}

const PAGE_SIZE = 10;

export default function VocabularySection() {
  const [roadmap, setRoadmap] = useState<VocabularyRoadmapPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [page, setPage] = useState(1);
  const [openLevel, setOpenLevel] = useState<number | null>(null);

  const loadRoadmap = useCallback(async (pg: number) => {
    setLoading(true);
    setLoadError(false);
    try {
      const data = await practiceService.getVocabRoadmap(pg, PAGE_SIZE);
      setRoadmap(data as unknown as VocabularyRoadmapPage);
      setLoadError(false);
      setPage(pg);
      return data as unknown as VocabularyRoadmapPage;
    } catch {
      setLoadError(true);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const data = await loadRoadmap(1);
      if (!cancelled && !data) setLoadError(true);
    })();
    return () => { cancelled = true; };
  }, [loadRoadmap]);

  const handleOpenLevel = useCallback((level: number) => {
    unlockAudio();
    setOpenLevel(level);
  }, []);

  const handleBack = useCallback(() => {
    setOpenLevel(null);
    void loadRoadmap(1);
  }, [loadRoadmap]);

  const handleRoadmapRefresh = useCallback(async (goToLevel: number | null, open = false) => {
    const data = await loadRoadmap(page);
    if (!open) return;
    if (!goToLevel) { setOpenLevel(null); return; }
    const entry = data?.levels?.find((d) => d.level === goToLevel);
    if (entry && entry.status !== 'locked') { setOpenLevel(goToLevel); return; }
    if (entry?.status === 'locked') { toast.error('The next level is still locked.'); }
    setOpenLevel(null);
  }, [loadRoadmap, page]);

  const goNext = useCallback(() => {
    if (roadmap?.hasMore && !loading) void loadRoadmap(page + 1);
  }, [roadmap?.hasMore, loading, page, loadRoadmap]);

  const goPrev = useCallback(() => {
    if (page > 1 && !loading) void loadRoadmap(page - 1);
  }, [page, loading, loadRoadmap]);

  const completedCount = roadmap?.completedLevels ?? 0;
  const totalCount = roadmap?.totalLevels ?? 0;
  const pageSize = roadmap?.pageSize ?? PAGE_SIZE;
  const startLevel = totalCount > 0 ? (page - 1) * pageSize + 1 : 0;
  const endLevel = totalCount > 0 ? Math.min(page * pageSize, totalCount) : 0;

  if (loading) return <GlobalLoader variant="section" label="Loading vocabulary roadmap…" />;
  if (loadError || !roadmap) {
    return (
      <DataState
        isError
        errorTitle="Could not load vocabulary"
        errorMessage="Check your connection and try again - your progress is saved."
        onRetry={() => { void loadRoadmap(page); }}
      >
        {() => null}
      </DataState>
    );
  }
  if (openLevel != null) {
    return <VocabularyLevelView level={openLevel} onBack={handleBack} onRoadmapRefresh={handleRoadmapRefresh} />;
  }
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2 rounded-2xl border border-white/90 bg-white/85 backdrop-blur-md px-5 py-3 shadow-[0_6px_24px_rgba(99,102,241,0.05)]">
        <p className="text-xs font-bold text-[#475569]">
          Showing Levels <span className="text-[#0F172A]">{startLevel}–{endLevel}</span> of {totalCount}
        </p>
        <div className="flex items-center gap-2">
          <Button size="sm" variant={page > 1 ? 'secondary' : 'ghost'} pill onClick={goPrev} disabled={loading || page <= 1}>
            <ChevronLeft className="w-4 h-4 mr-1" /> Previous
          </Button>
          <Button size="sm" variant={roadmap.hasMore ? 'secondary' : 'ghost'} pill onClick={goNext} disabled={loading || !roadmap.hasMore}>
            {loading ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null} Next <ChevronRight className="w-4 h-4 ml-1" />
          </Button>
        </div>
      </div>
      <VocabularyRoadmap
        roadmap={roadmap}
        completedCount={completedCount}
        totalCount={totalCount}
        onOpen={handleOpenLevel}
      />
    </div>
  );
}
