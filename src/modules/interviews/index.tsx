"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Award,
  BookOpen,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Mic,
  Play,
  Sparkles,
  Trash2,
  Video,
  Volume2,
} from "lucide-react";
import toast from "react-hot-toast";
import { PageWrapper } from "@/components/layout/PageWrapper";
import { Card, CardHeader } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Dropdown } from "@/components/ui/Dropdown";
import { Tabs } from "@/components/ui/Tabs";
import { LinearProgress } from "@/components/ui/Progress";
import { StatisticCard } from "@/components/ui/StatisticCard";
import { GradientBanner } from "@/components/ui/GradientBanner";
import { GirlStudentIllustration } from "@/components/ui/GirlStudentIllustration";
import { speakText, stopSpeaking, useSpeechDictation } from "@/components/ui/SpeechControls";
import { useVoiceSettings } from "@/lib/gemini-live/VoiceSettingsContext";
import { apiFetch } from "@/lib/http";
import { QuestionBankTab } from "@/modules/interviews/QuestionBankTab";
import { ResumeInterviewTab, type ResumeInterviewQuestion } from "@/modules/interviews/ResumeInterviewTab";
import { InterviewReportModal, type DetailedInterviewReport } from "@/modules/interviews/InterviewReportModal";

interface ActiveRoomState {
  sessionId: number;
  kind: "mock" | "resume";
  role: string;
  experienceCategory: string;
  adaptiveMode: boolean;
  questions: ResumeInterviewQuestion[];
}

interface PastPanelItem {
  id: number;
  kind: "mock" | "resume";
  role: string;
  interviewType: string;
  overallScore: number;
  date: string;
}

export function InterviewStudio() {
  const { voice, speechRate } = useVoiceSettings();
  const [tab, setTab] = useState("mock");

  // Mock configuration
  const [role, setRole] = useState("Full Stack Developer");
  const [experienceCategory, setExperienceCategory] = useState("Fresher");
  const [interviewType, setInterviewType] = useState("Mixed Panel");
  const [tone, setTone] = useState("Supportive Senior");
  const [adaptiveMode, setAdaptiveMode] = useState(false);
  const [starting, setStarting] = useState(false);

  // Active Live Interview Room
  const [room, setRoom] = useState<ActiveRoomState | null>(null);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [savedIndexes, setSavedIndexes] = useState<Set<number>>(new Set());
  const [turnHistory, setTurnHistory] = useState<Array<{ role: "assistant" | "user"; content: string }>>([]);
  const [liveAnswerText, setLiveAnswerText] = useState("");
  const [advancingTurn, setAdvancingTurn] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Webcam preview
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [autoRead, setAutoRead] = useState(true);

  // Reports & History
  const [pastPanels, setPastPanels] = useState<PastPanelItem[]>([]);
  const [bankCount, setBankCount] = useState(120);
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [activeReport, setActiveReport] = useState<DetailedInterviewReport | null>(null);

  const dictation = useSpeechDictation((chunk) => {
    if (room?.adaptiveMode) {
      setLiveAnswerText((prev) => `${prev ? `${prev} ` : ""}${chunk}`);
    } else {
      setAnswers((prev) => ({
        ...prev,
        [qIdx]: `${prev[qIdx] ? `${prev[qIdx]} ` : ""}${chunk}`,
      }));
    }
  });

  const loadHistory = async () => {
    try {
      const [mockRes, resumeRes, bankRes] = await Promise.all([
        apiFetch<{ reports?: Array<{ id: number; role: string; interviewType?: string; scores?: { overall?: number }; date?: string }> }>(
          "/api/mock-interview",
        ).catch(() => ({ reports: [] })),
        apiFetch<{ reports?: Array<{ id: number; targetRole?: string; scores?: { overall?: number }; date?: string }> }>(
          "/api/interview",
        ).catch(() => ({ reports: [] })),
        apiFetch<{ total?: number }>("/api/interview-questions?pageSize=1").catch(() => ({ total: 120 })),
      ]);

      const mockItems: PastPanelItem[] = (mockRes.reports || []).map((r) => ({
        id: r.id,
        kind: "mock",
        role: r.role,
        interviewType: r.interviewType || "Mock Panel",
        overallScore: r.scores?.overall ?? 74,
        date: r.date || new Date().toISOString(),
      }));
      const resumeItems: PastPanelItem[] = (resumeRes.reports || []).map((r) => ({
        id: r.id,
        kind: "resume",
        role: r.targetRole || "Resume Interview",
        interviewType: "Resume-Grounded",
        overallScore: r.scores?.overall ?? 74,
        date: r.date || new Date().toISOString(),
      }));

      setPastPanels(
        [...mockItems, ...resumeItems].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
        ),
      );
      if (bankRes.total) setBankCount(bankRes.total);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      void loadHistory();
    });
  }, []);

  // Room timer
  useEffect(() => {
    if (!room) return;
    const t = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [room]);

  // Camera stream cleanup
  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) track.stop();
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraOn(false);
  };

  const toggleCamera = async () => {
    if (cameraOn) {
      stopCamera();
      return;
    }
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      toast.error("Camera preview is unavailable in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraOn(true);
    } catch {
      toast.error("Camera permission declined or no webcam detected.");
    }
  };

  useEffect(() => {
    return () => {
      stopCamera();
      stopSpeaking();
    };
  }, []);

  const enterRoom = async (nextRoom: ActiveRoomState) => {
    setRoom(nextRoom);
    setQIdx(0);
    setAnswers({});
    setSavedIndexes(new Set());
    setLiveAnswerText("");
    setElapsedSec(0);
    setTurnHistory([]);

    if (nextRoom.adaptiveMode) {
      setAdvancingTurn(true);
      try {
        const endpoint =
          nextRoom.kind === "mock"
            ? `/api/mock-interview/${nextRoom.sessionId}/turn`
            : `/api/interview/${nextRoom.sessionId}/turn`;
        const res = await apiFetch<{ turn: { text: string; done?: boolean } }>(endpoint, {
          method: "POST",
          body: JSON.stringify({ answeredCount: 0, conversationHistory: [] }),
        });
        const openerText = res.turn?.text || nextRoom.questions[0]?.question || "Let's begin the interview.";
        setRoom((prev) =>
          prev
            ? {
                ...prev,
                questions: [{ question: openerText, category: "Live Adaptive Turn" }],
              }
            : prev,
        );
        setTurnHistory([{ role: "assistant", content: openerText }]);
        if (autoRead) speakText(openerText, { voice, rate: speechRate });
      } catch {
        const fallbackQ = nextRoom.questions[0]?.question || "Tell me about your background.";
        setTurnHistory([{ role: "assistant", content: fallbackQ }]);
      } finally {
        setAdvancingTurn(false);
      }
    } else if (autoRead && nextRoom.questions[0]?.question) {
      speakText(nextRoom.questions[0].question, { voice, rate: speechRate });
    }
  };

  const handleStartMock = async () => {
    setStarting(true);
    try {
      const res = await apiFetch<{ sessionId: number; questions: ResumeInterviewQuestion[] }>(
        "/api/mock-interview/start",
        {
          method: "POST",
          body: JSON.stringify({
            role,
            experienceCategory,
            interviewType,
            tone,
            interviewLength: 10,
          }),
        },
      );
      toast.success("Mock interview panel ready!");
      await enterRoom({
        sessionId: res.sessionId,
        kind: "mock",
        role,
        experienceCategory,
        adaptiveMode,
        questions: res.questions || [],
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not start interview.");
    } finally {
      setStarting(false);
    }
  };

  const persistSingleAnswer = async (index: number, answerText: string) => {
    if (!room) return;
    const trimmed = answerText.trim();
    if (trimmed.length < 2) return;
    const endpoint =
      room.kind === "mock"
        ? `/api/mock-interview/${room.sessionId}/answer`
        : `/api/interview/${room.sessionId}/answer`;
    const res = await apiFetch<{ followUp?: ResumeInterviewQuestion | null }>(endpoint, {
      method: "POST",
      body: JSON.stringify({ index, answer: trimmed }),
    });
    setSavedIndexes((prev) => new Set(prev).add(index));
    if (room.kind === "resume" && res.followUp && res.followUp.question) {
      setRoom((prev) => {
        if (!prev) return prev;
        const alreadyHas = prev.questions.some((q) => q.question === res.followUp?.question);
        if (alreadyHas) return prev;
        return { ...prev, questions: [...prev.questions, res.followUp!] };
      });
      toast("Interviewer added a probing follow-up question!", { icon: "🎯" });
    }
  };

  const handleAdaptiveTurnSubmit = async () => {
    if (!room || !liveAnswerText.trim()) return;
    const userMsg = liveAnswerText.trim();
    const answeredCount = turnHistory.filter((t) => t.role === "user").length + 1;
    const nextHist = [...turnHistory, { role: "user" as const, content: userMsg }];
    setTurnHistory(nextHist);
    setLiveAnswerText("");
    setAdvancingTurn(true);

    try {
      const endpoint =
        room.kind === "mock"
          ? `/api/mock-interview/${room.sessionId}/turn`
          : `/api/interview/${room.sessionId}/turn`;
      const res = await apiFetch<{ turn: { text: string; done?: boolean } }>(endpoint, {
        method: "POST",
        body: JSON.stringify({
          answeredCount,
          latestUserAnswer: userMsg,
          conversationHistory: nextHist,
        }),
      });
      const aiText = res.turn?.text || "Thank you. Let's conclude here.";
      setTurnHistory((prev) => [...prev, { role: "assistant", content: aiText }]);
      if (autoRead) speakText(aiText, { voice, rate: speechRate });
      if (res.turn?.done) {
        await handleCompletePanel();
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not advance interview turn.");
    } finally {
      setAdvancingTurn(false);
    }
  };

  const handleNavigateQuestion = async (nextIdx: number) => {
    if (!room) return;
    const currentText = answers[qIdx] || "";
    if (currentText.trim().length >= 2 && !savedIndexes.has(qIdx)) {
      await persistSingleAnswer(qIdx, currentText).catch(() => null);
    }
    setQIdx(nextIdx);
    const nextQ = room.questions[nextIdx]?.question;
    if (autoRead && nextQ) speakText(nextQ, { voice, rate: speechRate });
  };

  const handleCompletePanel = async () => {
    if (!room) return;
    setCompleting(true);
    dictation.stop();
    stopSpeaking();
    stopCamera();
    try {
      if (!room.adaptiveMode) {
        // Ensure all non-empty answers are persisted to backend before /complete evaluates row.answers
        for (let i = 0; i < room.questions.length; i++) {
          const text = (answers[i] || "").trim();
          if (text.length >= 2) {
            await persistSingleAnswer(i, text).catch(() => null);
          }
        }
      }

      const completeUrl =
        room.kind === "mock"
          ? `/api/mock-interview/${room.sessionId}/complete`
          : `/api/interview/${room.sessionId}/complete`;

      const res = await apiFetch<{
        report?: DetailedInterviewReport;
        scores?: DetailedInterviewReport["scores"];
        feedback?: DetailedInterviewReport["feedback"];
        xpEarned?: number;
      }>(completeUrl, {
        method: "POST",
        body: JSON.stringify({}),
      });

      const mergedReport: DetailedInterviewReport = {
        ...(res.report || {}),
        kind: room.kind,
        role: res.report?.role || res.report?.targetRole || room.role,
        scores: res.report?.scores || res.scores,
        feedback: res.report?.feedback || res.feedback,
        xpEarned: res.xpEarned,
      };
      setActiveReport(mergedReport);
      setReportModalOpen(true);
      setRoom(null);
      toast.success(`Interview evaluated! ${res.xpEarned ? `+${res.xpEarned} XP` : ""}`);
      await loadHistory();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not evaluate interview.");
    } finally {
      setCompleting(false);
    }
  };

  const openHistoryReport = async (panel: PastPanelItem) => {
    try {
      const url = panel.kind === "mock" ? `/api/mock-interview/${panel.id}` : `/api/interview/${panel.id}`;
      const res = await apiFetch<{ report: DetailedInterviewReport }>(url);
      setActiveReport({ ...res.report, kind: panel.kind });
      setReportModalOpen(true);
    } catch {
      toast.error("Could not load interview report.");
    }
  };

  const handleDeletePanel = async (panel: PastPanelItem) => {
    try {
      const url = panel.kind === "mock" ? `/api/mock-interview/${panel.id}` : `/api/interview/${panel.id}`;
      await apiFetch(url, { method: "DELETE" });
      toast.success("Interview removed from history.");
      await loadHistory();
    } catch {
      toast.error("Could not delete session.");
    }
  };

  const fmtTime = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  if (room) {
    const current = room.questions[qIdx] || room.questions[0];
    return (
      <PageWrapper
        title={room.kind === "resume" ? "Resume-Grounded AI Panel" : "Live AI Interview Panel"}
        subtitle={`${room.role} · ${room.experienceCategory} · ${room.adaptiveMode ? "Adaptive Live Turns" : `Question ${qIdx + 1} of ${room.questions.length}`}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="purple">
              <Clock className="h-3.5 w-3.5 mr-1 inline" />
              {fmtTime(elapsedSec)}
            </Badge>
            <Button size="sm" variant={cameraOn ? "soft" : "outline"} onClick={toggleCamera}>
              {cameraOn ? <Camera className="h-3.5 w-3.5" /> : <CameraOff className="h-3.5 w-3.5" />}
              <span>{cameraOn ? "Cam On" : "Webcam"}</span>
            </Button>
            <Button
              size="sm"
              variant="danger"
              onClick={() => {
                dictation.stop();
                stopSpeaking();
                stopCamera();
                setRoom(null);
              }}
            >
              Exit Room
            </Button>
          </div>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            {room.adaptiveMode ? (
              <Card className="space-y-4" padding="lg">
                <div className="flex items-center justify-between gap-2 border-b border-[#E1E5F5] pb-3">
                  <div className="flex items-center gap-2.5">
                    <GirlStudentIllustration
                      variant="avatar"
                      alt="Sphere Interviewer"
                      className="h-9 w-9 rounded-xl border border-[#E1E5F5]"
                    />
                    <div>
                      <p className="text-sm font-extrabold text-[#111B55]">Sphere Adaptive Interviewer</p>
                      <p className="text-xs text-[#68739B]">Difficulty &amp; follow-ups adapt to each response</p>
                    </div>
                  </div>
                  <Button size="sm" loading={completing} onClick={handleCompletePanel}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Finish &amp; Evaluate</span>
                  </Button>
                </div>

                <div className="space-y-3 max-h-[340px] overflow-y-auto rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 p-4">
                  {turnHistory.map((t, idx) => (
                    <div key={idx} className={`flex ${t.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          t.role === "user"
                            ? "bg-brand-gradient text-white"
                            : "bg-white border border-[#E1E5F5] text-[#111B55]"
                        }`}
                      >
                        {t.content}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-[#111B55]">Your Spoken / Typed Answer</label>
                    <div className="flex items-center gap-2">
                      {dictation.supported && (
                        <Button
                          size="sm"
                          variant={dictation.listening ? "danger" : "soft"}
                          onClick={() => dictation.toggle()}
                        >
                          <Mic className="h-3.5 w-3.5" />
                          <span>{dictation.listening ? "Stop Mic" : "Mic Dictation"}</span>
                        </Button>
                      )}
                    </div>
                  </div>
                  <textarea
                    rows={4}
                    value={liveAnswerText}
                    onChange={(e) => setLiveAnswerText(e.target.value)}
                    placeholder="Speak or write your answer to unlock Sphere's adaptive follow-up..."
                    className="w-full rounded-2xl border border-[#E1E5F5] bg-white p-4 text-sm text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
                  />
                  {dictation.interimText && (
                    <p className="text-xs text-[#7138E8] italic">Listening: {dictation.interimText}</p>
                  )}
                  <div className="flex justify-end">
                    <Button
                      loading={advancingTurn}
                      disabled={!liveAnswerText.trim()}
                      onClick={handleAdaptiveTurnSubmit}
                    >
                      Submit Turn &amp; Next Question
                    </Button>
                  </div>
                </div>
              </Card>
            ) : (
              <Card className="space-y-5" padding="lg">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone="purple">{current?.category || current?.type || "Panel"}</Badge>
                    {current?.difficulty && <Badge tone="blue">{current.difficulty}</Badge>}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => current?.question && speakText(current.question, { voice, rate: speechRate })}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Read Aloud</span>
                    </Button>
                    <span className="text-xs font-bold text-[#68739B] tabular-nums">
                      {Object.values(answers).filter((a) => a.trim()).length}/{room.questions.length} answered
                    </span>
                  </div>
                </div>

                <LinearProgress value={((qIdx + 1) / Math.max(1, room.questions.length)) * 100} height="sm" />
                <h2 className="text-xl font-extrabold text-[#111B55] leading-snug">{current?.question}</h2>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-semibold text-[#111B55]">
                      Your Response (STAR or Technical Breakdown)
                    </label>
                    {dictation.supported && (
                      <Button
                        size="sm"
                        variant={dictation.listening ? "danger" : "soft"}
                        onClick={() => dictation.toggle()}
                      >
                        <Mic className="h-3.5 w-3.5" />
                        <span>{dictation.listening ? "Stop Mic" : "Dictate"}</span>
                      </Button>
                    )}
                  </div>
                  <textarea
                    rows={7}
                    value={answers[qIdx] || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAnswers((prev) => ({ ...prev, [qIdx]: val }));
                      setSavedIndexes((prev) => {
                        const next = new Set(prev);
                        next.delete(qIdx);
                        return next;
                      });
                    }}
                    placeholder="Type or dictate your structured answer with clear examples and measurable outcomes..."
                    className="w-full rounded-2xl border border-[#E1E5F5] bg-white p-4 text-sm text-[#111B55] focus:outline-none focus:ring-2 focus:ring-[#3185F6]/25"
                  />
                  {dictation.interimText && (
                    <p className="text-xs text-[#7138E8] italic">Listening: {dictation.interimText}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E1E5F5]">
                  <Button
                    variant="outline"
                    disabled={qIdx === 0}
                    onClick={() => handleNavigateQuestion(Math.max(0, qIdx - 1))}
                  >
                    Previous
                  </Button>
                  <div className="flex items-center gap-2">
                    {qIdx < room.questions.length - 1 ? (
                      <Button onClick={() => handleNavigateQuestion(qIdx + 1)}>
                        Save &amp; Next Question
                      </Button>
                    ) : (
                      <Button loading={completing} onClick={handleCompletePanel}>
                        Finish &amp; Evaluate Panel
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            )}
          </div>

          <div className="lg:col-span-4 space-y-4">
            <Card padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#68739B]">
                  Candidate Stage
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111B55] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoRead}
                    onChange={(e) => setAutoRead(e.target.checked)}
                    className="accent-[#3185F6]"
                  />
                  <span>Auto-Read</span>
                </label>
              </div>
              <div className="relative overflow-hidden rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF] aspect-video flex items-center justify-center">
                {cameraOn ? (
                  <video ref={videoRef} autoPlay muted playsInline className="h-full w-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center gap-2 p-4 text-center">
                    <GirlStudentIllustration variant="avatar" className="h-14 w-14 rounded-2xl border border-[#E1E5F5]" />
                    <p className="text-xs font-semibold text-[#68739B]">
                      Enable Webcam above for video presence check
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {!room.adaptiveMode && (
              <Card padding="md" className="space-y-3">
                <p className="text-xs font-bold uppercase tracking-wider text-[#68739B]">Question Palette</p>
                <div className="grid grid-cols-5 gap-2">
                  {room.questions.map((_, idx) => {
                    const hasAns = Boolean((answers[idx] || "").trim());
                    const isCurr = idx === qIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleNavigateQuestion(idx)}
                        className={`h-9 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          isCurr
                            ? "bg-[#3185F6] text-white"
                            : hasAns
                              ? "bg-[#16B981]/15 text-[#16B981] border border-[#16B981]/30"
                              : "bg-[#F5F6FF] text-[#68739B] border border-[#E1E5F5]"
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>
              </Card>
            )}

            <Card tint="lavender" className="space-y-3" padding="md">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7138E8]">
                <Sparkles className="h-4 w-4" />
                <span>Interviewer Guidance</span>
              </div>
              {(current?.tips || current?.hint) && (
                <div className="rounded-xl bg-white border border-[#E1E5F5] p-3.5 text-xs text-[#111B55] space-y-1">
                  <p className="font-bold text-[#3185F6]">Delivery Tip</p>
                  <p className="text-[#68739B] leading-relaxed">{current.tips || current.hint}</p>
                </div>
              )}
              {current?.expectedCriteria && (
                <div className="rounded-xl bg-white border border-[#E1E5F5] p-3.5 text-xs text-[#111B55] space-y-1">
                  <p className="font-bold text-[#7138E8]">Evaluation Rubric</p>
                  <p className="text-[#68739B] leading-relaxed">{current.expectedCriteria}</p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      title="AI Interview Studio"
      subtitle="Run role-calibrated mock panels, resume-grounded interviews, and browse faceted HR & technical banks."
      icon={<Video className="h-5 w-5" />}
      actions={
        <Tabs
          tabs={[
            { id: "mock", label: "Mock Panel" },
            { id: "resume", label: "Resume Interview" },
            { id: "bank", label: "Question Bank" },
            { id: "history", label: "Past Panels" },
          ]}
          activeId={tab}
          onChange={setTab}
        />
      }
    >
      <GradientBanner
        imageSrc="/illustrations/interview-studio-banner.jpg"
        imageAlt="AI Interview Studio microphone and waveform"
        eyebrow={<Badge tone="purple">Adaptive Mock &amp; Resume Panels</Badge>}
        title="Practice real interviews with live voice feedback"
        description="Launch role-specific mock panels, resume-grounded interviews with probing follow-ups, or browse curated HR & technical question banks."
        className="py-5 sm:py-6"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-3.5 gap-y-4">
        <StatisticCard label="Panels Completed" value={pastPanels.length} subtext="Mock & resume rooms" icon={<Video className="h-5 w-5" />} tone="blue" />
        <StatisticCard label="Question Bank" value={bankCount} subtext="Curated HR & Tech" icon={<BookOpen className="h-5 w-5" />} tone="purple" />
        <StatisticCard label="Latest Panel Score" value={`${pastPanels[0]?.overallScore ?? 74}%`} subtext="Technical & communication" icon={<Award className="h-5 w-5" />} tone="success" />
      </div>

      {tab === "mock" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-4 gap-y-5 items-stretch">
          <Card className="lg:col-span-7 flex flex-col justify-between space-y-4" padding="md">
            <CardHeader title="Configure 10-Question Mock Panel" subtitle="Questions adapt dynamically to your role, seniority, and persona." />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Dropdown
                label="Target Role"
                value={role}
                onChange={setRole}
                options={[
                  { value: "Full Stack Developer", label: "Full Stack Developer" },
                  { value: "Frontend Developer", label: "Frontend Developer" },
                  { value: "Backend Developer", label: "Backend Developer" },
                  { value: "AI / ML Engineer", label: "AI / ML Engineer" },
                  { value: "Data Analyst", label: "Data Analyst" },
                  { value: "Cloud Engineer", label: "Cloud Engineer" },
                ]}
              />
              <Dropdown
                label="Experience Level"
                value={experienceCategory}
                onChange={setExperienceCategory}
                options={[
                  { value: "Fresher", label: "Fresher / Campus" },
                  { value: "0–1 Year Experience", label: "0–1 Year Experience" },
                  { value: "More Than 1 Year Experience", label: "1+ Years Experience" },
                ]}
              />
              <Dropdown
                label="Panel Focus"
                value={interviewType}
                onChange={setInterviewType}
                options={[
                  { value: "Mixed Panel", label: "Mixed Tech + Behavioral" },
                  { value: "Technical Deep Dive", label: "Technical Deep Dive" },
                  { value: "HR & Behavioral", label: "HR & STAR Behavioral" },
                ]}
              />
              <Dropdown
                label="Interviewer Persona"
                value={tone}
                onChange={setTone}
                options={[
                  { value: "Supportive Senior", label: "Supportive Senior Engineer" },
                  { value: "Direct Tech Lead", label: "Direct Hiring Lead" },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E1E5F5]">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#111B55] cursor-pointer">
                <input
                  type="checkbox"
                  checked={adaptiveMode}
                  onChange={(e) => setAdaptiveMode(e.target.checked)}
                  className="accent-[#3185F6]"
                />
                <span>Adaptive Live Follow-Up Turns</span>
              </label>
              <Button size="lg" loading={starting} onClick={handleStartMock}>
                <Play className="h-4 w-4" />
                <span>Launch Interview Panel</span>
              </Button>
            </div>
          </Card>

          <Card tint="lavender" className="lg:col-span-5 flex flex-col justify-between space-y-4" padding="md">
            <div className="space-y-4">
              <CardHeader title="Preparation Checklist" subtitle="Maximize your evaluation rubric score" />
              <div className="space-y-3 text-xs sm:text-sm text-[#111B55]">
                <div className="rounded-xl bg-white border border-[#E1E5F5] p-3.5 flex items-start gap-3">
                  <Mic className="h-4 w-4 text-[#3185F6] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">Use Situation-Task-Action-Result</p>
                    <p className="text-xs text-[#68739B] mt-0.5">Quantify latency, user counts, or reliability gains.</p>
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#E1E5F5] p-3.5 flex items-start gap-3">
                  <FileText className="h-4 w-4 text-[#7138E8] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold">Explain Trade-offs Explicitly</p>
                    <p className="text-xs text-[#68739B] mt-0.5">Compare alternatives before locking in an architecture choice.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#7138E8]/15 flex items-center justify-between text-xs font-semibold text-[#475280]">
              <span>Panel Depth: 10 Questions</span>
              <span className="text-[#7138E8] font-bold">{bankCount}+ Bank Items</span>
            </div>
          </Card>
        </div>
      )}

      {tab === "resume" && (
        <ResumeInterviewTab onSessionStarted={(payload) => void enterRoom(payload)} />
      )}

      {tab === "bank" && <QuestionBankTab />}

      {tab === "history" && (
        <Card padding="md" className="space-y-4">
          <CardHeader title="Completed Mock & Resume Panels" subtitle="Click Inspect Report to review per-question feedback and model answers." />
          {pastPanels.length === 0 ? (
            <p className="text-sm text-[#68739B] py-8 text-center">No mock or resume interview sessions recorded yet.</p>
          ) : (
            <div className="space-y-2.5">
              {pastPanels.map((s) => (
                <div
                  key={`${s.kind}-${s.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E1E5F5] bg-[#F5F6FF]/60 px-4 py-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-bold text-[#111B55]">{s.role}</p>
                      <Badge tone={s.kind === "resume" ? "purple" : "blue"}>{s.interviewType}</Badge>
                    </div>
                    <p className="text-xs text-[#68739B] mt-0.5">{new Date(s.date).toLocaleDateString()}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="success">{s.overallScore}%</Badge>
                    <Button size="sm" variant="soft" onClick={() => openHistoryReport(s)}>
                      <Eye className="h-3.5 w-3.5" />
                      <span>Inspect Report</span>
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDeletePanel(s)}>
                      <Trash2 className="h-3.5 w-3.5 text-[#EF4444]" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <InterviewReportModal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        report={activeReport}
      />
    </PageWrapper>
  );
}

export default InterviewStudio;
