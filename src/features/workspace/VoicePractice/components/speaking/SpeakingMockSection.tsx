"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { GlobalLoader } from '@/components/shared/GlobalLoader';
import toast from 'react-hot-toast';
import { TriangleAlert, LayoutGrid } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import ScenarioLibrary from '@/features/workspace/VoicePractice/components/speaking/ScenarioLibrary';
import ScenarioDetail from '@/features/workspace/VoicePractice/components/speaking/ScenarioDetail';
import RecordingView from '@/features/workspace/VoicePractice/components/speaking/RecordingView';
import FeedbackView from '@/features/workspace/VoicePractice/components/speaking/FeedbackView';
import speakingMockService from '@/services/speakingMock.service';
import { voiceSessionsService } from '@/services/voiceSessions.service';
import { useGamifyStore, newCompletionKey } from '@/stores/gamify-store';
import type { VoiceTurn } from '@/types';
import { SPEAKING_SCENARIOS, SPEAKING_TIME_LIMIT, DRAFT_KEY_PREFIX } from '@/features/workspace/VoicePractice/components/speaking/speakingScenarios';
import type { SpeakingScenario } from '@/features/workspace/VoicePractice/components/speaking/speakingScenarios';
import { contentService } from '@/services/content.service';
import type { SpeakingAnalysis } from '@/app/api/speaking-mock/complete/route';

/** In-flight analysis state for the current recording. */
type AnalyzingState = {
  scenario: SpeakingScenario | null;
  transcript: string | VoiceTurn[];
  durationSeconds?: number;
  completionKey?: string;
  error?: string | null;
} | null;

/** Completed analysis shown by the feedback view. */
type FeedbackState = {
  scenario: SpeakingScenario | null;
  analysis?: SpeakingAnalysis;
  durationSeconds?: number;
  completedAt?: string;
  transcript?: string;
} | null;

function readDraft(scenarioId: string): Record<string, unknown> | null {
  try {
    const raw = localStorage.getItem(`${DRAFT_KEY_PREFIX}${scenarioId}`);
    if (!raw) return null;
    const d = JSON.parse(raw) as Record<string, unknown>;
    if (!d?.transcript) return null;
    return d;
  } catch {
    return null;
  }
}

function clearDraft(scenarioId: string): void {
  try { localStorage.removeItem(`${DRAFT_KEY_PREFIX}${scenarioId}`); } catch { /* noop */ }
}

/**
 * Map one Admin → Speaking Mock row onto the learner-facing scenario shape.
 * Rows come from /api/content/speaking-scenarios; the static library is the
 * fallback on databases that have not run the migration.
 */
function toScenario(row: Record<string, unknown>): SpeakingScenario | null {
  const title = typeof row.title === 'string' ? row.title.trim() : '';
  const situation = typeof row.situation === 'string' ? row.situation.trim() : '';
  if (!title || !situation) return null;
  const rawNo = typeof row.scenarioNo === 'string' ? row.scenarioNo.trim() : '';
  const id = rawNo || (row.id !== undefined && row.id !== null ? String(row.id) : '');
  if (!id) return null;
  const difficulty = (typeof row.difficulty === 'string' && row.difficulty ? row.difficulty : 'Medium') as SpeakingScenario['difficulty'];
  return {
    id,
    title,
    category: (typeof row.category === 'string' && row.category ? row.category : 'General') as SpeakingScenario['category'],
    difficulty,
    estimatedDuration: typeof row.estimatedDuration === 'string' && row.estimatedDuration
      ? row.estimatedDuration
      : difficulty === 'Easy' ? '2-5 minutes' : difficulty === 'Hard' ? '4-5 minutes' : '3-5 minutes',
    situation,
    objective: typeof row.objective === 'string' ? row.objective : '',
    instructions: Array.isArray(row.instructions)
      ? row.instructions.filter((t): t is string => typeof t === 'string')
      : [],
    conversationGoal: typeof row.conversationGoal === 'string' ? row.conversationGoal : '',
    timeLimit: typeof row.timeLimit === 'number' && row.timeLimit > 0 ? row.timeLimit : SPEAKING_TIME_LIMIT,
  };
}

function readAllDrafts(list: SpeakingScenario[] = SPEAKING_SCENARIOS): Record<string, unknown> {
  const map: Record<string, unknown> = {};
  for (const s of list) {
    const d = readDraft(s.id);
    if (d) map[s.id] = d;
  }
  return map;
}

/**
 * Speaking Mock - scenario-based voice practice.
 * Library → detail → recording → analyzing → feedback.
 * Completed sessions save to global History; no local history here.
 */
export default function SpeakingMockSection() {
  const [view, setView] = useState('library'); // library | detail | recording | analyzing | feedback
  const [scenarioId, setScenarioId] = useState<string | null>(null);
  const [resumeDraft, setResumeDraft] = useState<Record<string, unknown> | null>(null);
  const [completedMap, setCompletedMap] = useState<Record<string, { count?: number }>>({});
  const [analyzing, setAnalyzing] = useState<AnalyzingState>(null); // { scenario, transcript, durationSeconds, error }
  const [feedback, setFeedback] = useState<FeedbackState>(null); // { scenario, analysis, durationSeconds, completedAt }
  // Prefer the admin-managed library (Admin → Speaking Mock); fall back to the
  // static list so the tab keeps working on databases without the migration.
  const [scenarios, setScenarios] = useState<SpeakingScenario[]>(SPEAKING_SCENARIOS);

  const scenario = scenarioId ? scenarios.find((s) => s.id === scenarioId) ?? null : null;
  // A scenario deleted from the admin panel must not strand the detail or
  // recording views - derive the effective view instead of resetting in an effect.
  const activeView = (view === 'detail' || view === 'recording') && !scenario ? 'library' : view;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await contentService.getSpeakingScenarios();
        const rows = res.data?.data || [];
        const list = (Array.isArray(rows) ? rows : [])
          .map((r) => toScenario(r as Record<string, unknown>))
          .filter((s): s is SpeakingScenario => s !== null);
        if (!cancelled && list.length > 0) setScenarios(list);
      } catch {
        // Not migrated / not reachable: keep the static library.
      }
    })();
    return () => { cancelled = true; };
  }, []);



  // Completion states only (counts per scenario) - full history lives in History.
  const refreshCompletion = useCallback(async () => {
    try {
      const rows = await voiceSessionsService.history({ type: 'speaking_mock' });
      const map: Record<string, { count?: number }> = {};
      for (const r of rows) {
        const key = String(r.sourceId || r.id);
        map[key] = { count: (map[key]?.count || 0) + 1 };
      }
      setCompletedMap(map);
    } catch {
      // Badges stay empty; recording flow is unaffected.
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      refreshCompletion();
    }, 0);
    return () => clearTimeout(t);
  }, [refreshCompletion]);

  // Bumped after any localStorage draft write so the memoised map re-reads it.
  const [draftVersion, setDraftVersion] = useState(0);
  const refreshDrafts = useCallback(() => setDraftVersion((v) => v + 1), []);
  // Recomputed when the (possibly admin-replaced) library or drafts change.
  // `draftVersion` is a manual refresh token for localStorage writes, so it is
  // intentionally a dependency even though it is not read in the body.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const draftMap = useMemo(() => readAllDrafts(scenarios), [scenarios, draftVersion]);

  const handleSelect = (s: SpeakingScenario, mode: 'start' | 'continue' | 'restart') => {
    setScenarioId(s.id);
    if (mode === 'continue') {
      setResumeDraft(readDraft(s.id));
      setView('recording');
    } else {
      if (mode === 'restart') clearDraft(s.id);
      setResumeDraft(null);
      setView('detail');
    }
    refreshDrafts();
  };

  const startRecording = (draft: Record<string, unknown> | null) => {
    setResumeDraft(draft || null);
    setView('recording');
  };

  const handleRecordingComplete = async ({ transcript, durationSeconds, completionKey }: { transcript: string | VoiceTurn[]; durationSeconds?: number; completionKey?: string }) => {
    if (!scenario) return;
    const transcriptText = typeof transcript === 'string'
      ? transcript
      : Array.isArray(transcript)
        ? transcript.map((t) => (typeof t === 'string' ? t : (t as { text?: string }).text || '')).join(' ')
        : '';
    // Stable key per recording: retrying THIS completion after a failure
    // reuses the key (no double XP); a new recording gets a new key.
    const key = completionKey || newCompletionKey();
    const payload = { scenario, transcript: transcriptText, durationSeconds, completionKey: key };
    setAnalyzing({ ...payload, error: null });
    setView('analyzing');
    try {
      const data = await speakingMockService.complete(payload);
      clearDraft(scenario.id);
      setFeedback({
        scenario,
        analysis: {
          ...data.analysis,
          transcript: data.analysis?.transcript || transcriptText,
        } as SpeakingAnalysis,
        durationSeconds,
        completedAt: (data.attempt?.completedAt as string | undefined) || new Date().toISOString(),
        transcript: transcriptText,
      });
      setView('feedback');
      refreshCompletion();
      refreshDrafts();
      if (data.progress) useGamifyStore.getState().applyProgress(data.progress);
      else useGamifyStore.getState().refreshProgress().catch(() => {});
      if (data.xpEarned) toast.success(`Analysis ready · +${data.xpEarned} XP`);
      else toast.success('Analysis ready · saved to History');
    } catch (err) {
      const message = (err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Could not reach the analysis service.';
      setAnalyzing({ ...payload, error: message });
    }
  };

  const backFromRecording = () => {
    refreshDrafts();
    setView('detail');
  };

  return (
    <div className="fade-in">
      <div className="flex items-center justify-end gap-2 mb-4">
        {(activeView !== 'library') && activeView !== 'recording' && activeView !== 'analyzing' && (
          <Button variant="ghost" size="sm" icon={LayoutGrid} onClick={() => setView('library')}>Scenarios</Button>
        )}
      </div>

      {activeView === 'library' && (
        <ScenarioLibrary
          scenarios={scenarios}
          completedMap={completedMap}
          draftMap={draftMap}
          onSelect={handleSelect}
        />
      )}

      {activeView === 'detail' && scenario && (
        <ScenarioDetail
          scenario={scenario}
          completed={completedMap[scenario.id]}
          draft={draftMap[scenario.id]}
          onStart={() => startRecording(null)}
          onContinue={() => startRecording(readDraft(scenario.id))}
          onRestart={() => { clearDraft(scenario.id); startRecording(null); }}
          onBack={() => setView('library')}
        />
      )}

      {activeView === 'recording' && scenario && (
        <RecordingView
          key={`${scenario.id}-${resumeDraft ? 'resume' : 'fresh'}-${resumeDraft?.updatedAt || ''}`}
          scenario={scenario}
          initial={resumeDraft}
          onComplete={handleRecordingComplete}
          onBack={backFromRecording}
        />
      )}

      {activeView === 'analyzing' && analyzing && (
        <Card className="max-w-2xl mx-auto py-10 px-8 text-center rounded-[20px] border border-white/90 bg-white/90 backdrop-blur-md shadow-[0_8px_30px_rgba(99,102,241,0.06)]">
          {!analyzing.error ? (
            <div className="space-y-5">
              <GlobalLoader variant="section" label="Analyzing your speech…" />
              <div>
                <h3 className="font-extrabold text-[#0F172A] text-lg">Analyzing Your Spoken Statement</h3>
                <p className="text-sm text-[#475569] mt-1">Generating AI suggested statement and detailed grammar evaluation.</p>
              </div>

              {/* Progress steps */}
              <div className="grid grid-cols-2 gap-3 text-left max-w-md mx-auto pt-2">
                <div className="p-3.5 rounded-2xl border border-indigo-100 bg-indigo-50/70">
                  <p className="text-[11px] font-bold text-[#2563EB] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#2563EB]" /> Step 1: Captured
                  </p>
                  <p className="text-xs text-[#0F172A] font-bold mt-1">Speech Transcribed</p>
                </div>
                <div className="p-3.5 rounded-2xl border border-purple-100 bg-purple-50/70">
                  <p className="text-[11px] font-bold text-[#6D28D9] flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-[#6D28D9] animate-ping" /> Step 2: Processing
                  </p>
                  <p className="text-xs text-[#0F172A] font-bold mt-1">AI Suggested Statement</p>
                </div>
              </div>

              {/* Live Preview of original transcript */}
              {typeof analyzing.transcript === 'string' && analyzing.transcript.trim() && (
                <div className="mt-4 p-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 text-left">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748B] mb-1">Original Transcription</p>
                  <p className="text-sm text-[#1E293B] leading-relaxed whitespace-pre-wrap italic">
                    “{analyzing.transcript}”
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-100/80 text-rose-600 mb-2">
                <TriangleAlert className="w-6 h-6" aria-hidden />
              </div>
              <h3 className="font-extrabold text-[#0F172A] text-lg">Analysis Service Temporarily Unavailable</h3>
              <p className="text-sm text-[#475569]">{analyzing.error}</p>

              {/* Preserve and display original transcription */}
              {typeof analyzing.transcript === 'string' && analyzing.transcript.trim() && (
                <div className="p-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 text-left">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-1">✓ Your Spoken Speech Was Preserved</p>
                  <p className="text-sm text-[#1E293B] leading-relaxed whitespace-pre-wrap">
                    “{analyzing.transcript}”
                  </p>
                </div>
              )}

              <div className="flex flex-wrap justify-center gap-3 pt-3">
                <Button size="sm" variant="gradient" pill onClick={() => handleRecordingComplete({ transcript: analyzing.transcript, durationSeconds: analyzing.durationSeconds, completionKey: analyzing.completionKey })}>
                  Retry AI Analysis
                </Button>
                <Button variant="secondary" size="sm" pill onClick={() => {
                  setResumeDraft({ transcript: analyzing.transcript, elapsed: analyzing.durationSeconds, updatedAt: new Date().toISOString() });
                  setView('recording');
                }}>
                  Back to Recording
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      {activeView === 'feedback' && feedback && (
        <FeedbackView
          data={feedback}
          onBack={() => setView('library')}
          onPracticeAgain={() => { setResumeDraft(null); setView('recording'); }}
        />
      )}
    </div>
  );
}
