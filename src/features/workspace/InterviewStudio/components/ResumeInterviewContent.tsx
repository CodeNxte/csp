"use client";
import { useEffect, useState, useCallback } from 'react';
import dynamic from 'next/dynamic';
import UploadView from '@/features/workspace/InterviewStudio/components/resume/UploadView';
// The room (WebRTC + voice engine) loads only when a session phase begins.
const VideoInterviewRoom = dynamic(
  () => import('@/features/workspace/InterviewStudio/components/video/VideoInterviewRoom'),
  { ssr: false, loading: () => null },
);
import ReportView, { type ConsolidatedInterviewReport } from '@/features/workspace/InterviewStudio/components/resume/ReportView';
import { buildResumeProfile } from '@/features/workspace/InterviewStudio/components/video/resumeProfile';
import type { ResumeProfile } from '@/features/workspace/InterviewStudio/components/video/resumeProfile';
import type { ReportAnswer } from '@/features/workspace/InterviewStudio/components/resume/ReportView';
import type { InterviewTurnRequest } from '@/types';
import interviewService from '@/services/interview.service';
import toast from 'react-hot-toast';
import { useRouter } from 'next/navigation';
import { MicrophoneModal, type MicStatus } from '@/components/ui/MicrophoneModal';

/** Resume payload returned by POST /api/interview/start. */
interface ServerResumeData {
  name?: string;
  skills?: string[];
  technologies?: string[];
  projects?: Array<string | { title?: string; name?: string; description?: string }>;
  claims?: string[];
}

function toResumeProfile(serverResume: ServerResumeData | null, resumeText: string) {
  if (!serverResume && !resumeText) return null;
  const profile = buildResumeProfile(resumeText || '', { fileName: serverResume?.name || '' });
  // Prefer server-extracted structured data where available
  if (serverResume) {
    const skills = Array.isArray(serverResume.skills) ? serverResume.skills : [];
    const tech = Array.isArray(serverResume.technologies) ? serverResume.technologies : [];
    const merged = [...skills, ...tech].filter(Boolean);
    if (merged.length) profile.skills = [...new Set([...merged, ...profile.skills])].slice(0, 40);
    const projects = Array.isArray(serverResume.projects) ? serverResume.projects : [];
    if (projects.length && !profile.projects.length) {
      profile.projects = projects.slice(0, 6).map((p) => ({
        name: String(typeof p === 'string' ? p : p?.title || p?.name || 'Project').slice(0, 80),
        stack: [],
        bulletClaims: [String(typeof p === 'string' ? p : p?.description || '').slice(0, 220)].filter(Boolean),
      }));
    }
    const claims = Array.isArray(serverResume.claims) ? serverResume.claims : [];
    if (claims.length) profile.claimsWithMetrics = [...claims.map((c) => String(c).slice(0, 180)), ...profile.claimsWithMetrics].slice(0, 8);
    if (serverResume.name) profile.fileName = serverResume.name;
  }
  return profile;
}

import type { SanitizedResumePayload } from '@/features/workspace/InterviewStudio/components/resume/UploadView';

export default function ResumeInterviewContent() {
  const router = useRouter();
  const [phase, setPhase] = useState('upload'); // upload | session | report
  const [resume, setResume] = useState<ServerResumeData | null>(null);
  const [resumeProfile, setResumeProfile] = useState<ResumeProfile | null>(null);
  const [dynamicQuestions, setDynamicQuestions] = useState<{ question: string }[]>([]);
  const [answers, setAnswers] = useState<ReportAnswer[]>([]);
  const [targetRole, setTargetRole] = useState('Software Engineer');
  const [sessionId, setSessionId] = useState<number | string | null>(null);
  /** Consolidated server report captured from completeInterview. */
  const [completed, setCompleted] = useState<ConsolidatedInterviewReport | null>(null);
  const [submitting, setSubmitting] = useState(false);
  /** Instant mic-status popup: opens the moment a session is started. */
  const [micModal, setMicModal] = useState<MicStatus | null>(null);

  // Called by UploadView after the file was parsed and reviewed server-side.
  const onStart = async (
    payloadOrText: SanitizedResumePayload | string,
    role?: string,
  ) => {
    setSubmitting(true);
    setMicModal('processing');
    try {
      const isPayload = typeof payloadOrText === 'object';
      const resumeText = isPayload ? payloadOrText.resumeText : payloadOrText;
      const effectiveRole = isPayload ? payloadOrText.targetRole : (role || 'Software Engineer');

      setTargetRole(effectiveRole);

      const data = await interviewService.startInterview(payloadOrText, effectiveRole);
      setSessionId(data.sessionId);
      setResume((data.resume || {}) as ServerResumeData);
      setResumeProfile(toResumeProfile(data.resume as string & ServerResumeData, resumeText));
      // The live conversation replaces the pre-generated bank; keep a light
      // reference copy for the (optional) question preview before joining.
      setDynamicQuestions(((data.questions || []) as Array<{ question?: string }>).map((ques) => ({ question: ques.question ?? '' })).filter((q) => q.question));
      setPhase('session');
      setMicModal('listening');
      toast.success('Session ready - the interview starts by voice');
    } catch (err) {
      setMicModal(null);
      toast.error((err as { response?: { data?: { message?: string } } }).response?.data?.message || 'Failed to generate interview questions');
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

  const backToHome = () => {
    router.push('/dashboard');
  };

  const onBackToUpload = () => {
    setPhase('upload');
    setResume(null);
    setResumeProfile(null);
    setDynamicQuestions([]);
    setAnswers([]);
    setSessionId(null);
    setTargetRole('');
  };

  // Hands-free engine: the room posts each spoken answer here and the backend
  // generates + persists the next dynamic turn (`/api/interview/:id/turn`).
  const onNextTurn = useCallback(async (request: InterviewTurnRequest) => {
    try {
      return await interviewService.nextResumeTurn(sessionId as number, request);
    } catch {
      throw new Error('turn-sync-failed');
    }
  }, [sessionId]);

  // Single consolidated report: the server scores every stored answer once.
  // `spokenQuestions` mirrors the live conversation for the report view.
  const onFinish = async (finalAnswers: ReportAnswer[], spokenQuestions: { question: string }[] = []) => {
    setSubmitting(true);
    try {
      const data = await interviewService.completeInterview(sessionId as number | string);
      const body = (data ?? {}) as { scores?: ConsolidatedInterviewReport['scores']; feedback?: ConsolidatedInterviewReport['feedback'] };
      setCompleted({ scores: body.scores ?? null, feedback: body.feedback ?? null });
    } catch {
      // Answers remain saved server-side; the report view explains the failure.
      setCompleted(null);
      toast.error('Could not fetch your scored report');
    } finally {
      setSubmitting(false);
    }
    setAnswers(finalAnswers);
    if (spokenQuestions.length > 0) setDynamicQuestions(spokenQuestions);
    setPhase('report');
  };

  const reset = () => {
    setPhase('upload');
    setResume(null);
    setResumeProfile(null);
    setDynamicQuestions([]);
    setAnswers([]);
    setSessionId(null);
    setCompleted(null);
    setTargetRole('');
  };

  // Safe leave from the room: score partial attempt if answers exist.
  const onCancelRoom = async (partialAnswers: ReportAnswer[] = []) => {
    if (partialAnswers.length > 0) {
      await onFinish(partialAnswers, dynamicQuestions);
    } else {
      onBackToUpload();
    }
  };

  if (phase === 'upload') return <UploadView onStart={onStart} submitting={submitting} />;
  if (phase === 'session') {
    return (
      <>
        <MicrophoneModal open={micModal !== null} status={micModal || 'processing'} onClose={() => setMicModal(null)} />
      <VideoInterviewRoom
        config={{
          interviewType: 'Resume Grounded',
          role: targetRole || 'Software Professional',
          tone: 'Professional',
        }}
        sessionId={sessionId}
        sessionKind="resume"
        nextTurn={onNextTurn}
        resumeProfile={resumeProfile}
        onFinish={onFinish}
        onCancel={onCancelRoom}
        submitting={submitting}
      />
      </>
    );
  }
  return (
    <ReportView
      resumeName={resume?.name ?? null}
      report={completed}
      questions={dynamicQuestions}
      answers={answers}
      onRetry={reset}
      onBackToHome={backToHome}
    />
  );
}
