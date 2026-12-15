"use client";
import { useEffect, useState, useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import MockSetup from '@/features/workspace/InterviewStudio/components/mock/MockSetup';
// The room (WebRTC + voice engine) loads only when a session phase begins.
const VideoInterviewRoom = dynamic(
  () => import('@/features/workspace/InterviewStudio/components/video/VideoInterviewRoom'),
  { ssr: false, loading: () => null },
);
import MockReport from '@/features/workspace/InterviewStudio/components/mock/MockReport';
import interviewService from '@/services/interview.service';
import toast from 'react-hot-toast';
import type { MockConfig } from '@/features/workspace/InterviewStudio/components/mock/MockSetup';
import type { InterviewQuestion, InterviewReport, InterviewTurnRequest } from '@/types';

import { MicrophoneModal, type MicStatus } from '@/components/ui/MicrophoneModal';
import { useRouter } from 'next/navigation';

interface MockAnswer {
  index: number;
  question: string;
  answer: string;
  answeredAt: string;
  skipped?: boolean;
}

const DEFAULT_CONFIG: MockConfig = {
  interviewType: 'Mixed',
  role: 'Software Engineer',
  experienceCategory: 'Fresher',
  difficulty: 'Fresher',
  tone: 'Professional',
};

export default function MockInterviewContent() {
  const router = useRouter();
  const interviewContainerRef = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState('setup');
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [dynamicQuestions, setDynamicQuestions] = useState<{ question: string }[]>([]);
  const [answers, setAnswers] = useState<MockAnswer[]>([]);
  const [report, setReport] = useState<InterviewReport | null>(null);
  const [submitting, setSubmitting] = useState(false);
  /** Instant mic-status popup: opens the moment a session is started. */
  const [micModal, setMicModal] = useState<MicStatus | null>(null);

  const startSession = async (cfg: MockConfig) => {
    setSubmitting(true);
    setMicModal('processing');
    try {
      const data = await interviewService.startMock({ ...cfg }) as {
        sessionId: number;
        config?: MockConfig;
        questions: InterviewQuestion[];
      };
      setSessionId(data.sessionId);
      setConfig(data.config || cfg);
      setAnswers([]);
      setDynamicQuestions([]);
      setReport(null);
      setPhase('session');
      setMicModal('listening');
      toast.success(`Your ${cfg.interviewType} is starting - keep your mic and speakers on`);
    } catch (err) {
      setMicModal(null);
      toast.error((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Could not start the mock interview');
    } finally {
      setSubmitting(false);
    }
  };

  // Give the interview room a beat to attach its own mic UI, then hand over.
  useEffect(() => {
    if (phase !== 'session' || micModal === null) return undefined;
    const t = setTimeout(() => setMicModal(null), 1600);
    return () => clearTimeout(t);
  }, [phase, micModal]);

  // The room owns the loop; the backend generates and persists each dynamic
  // turn (`/api/mock-interview/:id/turn`). No per-answer screen: one
  // consolidated report is generated on completion.
  const onNextTurn = useCallback(async (request: InterviewTurnRequest) => {
    try {
      return await interviewService.nextMockTurn(sessionId as number, request);
    } catch {
      throw new Error('turn-sync-failed');
    }
  }, [sessionId]);

  // Single consolidated report: the server scores every stored answer once.
  // `spokenQuestions` mirrors the live conversation for the report view.
  const onFinish = useCallback(async (finalAnswers: MockAnswer[], spokenQuestions: { question: string }[] = []) => {
    setSubmitting(true);
    try {
      const data = await interviewService.completeMock(sessionId as number);
      setReport((data.report || data) as InterviewReport);
    } catch {
      toast.error('Could not fetch scored report - answers are saved, retry from Reports');
      setAnswers(finalAnswers);
      setSubmitting(false);
      return;
    } finally {
      setSubmitting(false);
    }
    setAnswers(finalAnswers);
    setDynamicQuestions(spokenQuestions);
    setPhase('report');
  }, [sessionId]);

  const backToHome = () => {
    router.push('/dashboard');
  };

  const reset = () => {
    setPhase('setup');
    setSessionId(null);
    setAnswers([]);
    setDynamicQuestions([]);
    setReport(null);
  };

  const onCancelRoom = async (partialAnswers: MockAnswer[] = []) => {
    if (partialAnswers.length > 0) {
      await onFinish(partialAnswers, dynamicQuestions);
    } else {
      reset();
    }
  };

  if (phase === 'session') {
    return (
      <div ref={interviewContainerRef}>
        <MicrophoneModal open={micModal !== null} status={micModal || 'processing'} onClose={() => setMicModal(null)} />
        <VideoInterviewRoom
          config={config}
          sessionId={sessionId}
          sessionKind="mock"
          nextTurn={onNextTurn}
          resumeProfile={null}
          onFinish={onFinish}
          onCancel={onCancelRoom}
          submitting={submitting}
        />
      </div>
    );
  }
  if (phase === 'report') {
    return <MockReport config={config} report={report} answers={answers} questions={dynamicQuestions} onRetry={reset} onBackToHome={backToHome} />;
  }
  return <MockSetup onStart={startSession} submitting={submitting} />;
}
