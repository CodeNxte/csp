"use client";
/**
 * Resume-based AI Interview API service.
 * Upload → parse → start session → answer (dynamic follow-ups) → complete (scores + feedback).
 */
import api from "@/services/api";
import type {
  ContentItem,
  ContentQueryParams,
  InterviewQuestion,
  InterviewReport,
  InterviewTurnRequest,
  InterviewTurnResponse,
  MockInterviewConfig,
} from "@/types";

/**
 * The original service passed axios-only `{ timeout: … }` third arguments and a
 * manual multipart `Content-Type` header. The compat adapter forwards neither,
 * so they were already no-ops; they are dropped rather than "fixed" here so
 * behaviour is unchanged. Real timeouts belong in the transport.
 */

export const interviewService = {
  /** Upload a resume file; returns sanitized text + extracted permitted fields (skills, projects, experience) */
  parseResume: async (file: File) => {
    const form = new FormData();
    form.append("resume", file);
    const res = await api.post<{
      text: string;
      characters: number;
      fileName: string;
      skills?: string[];
      projects?: string[];
      experience?: string[];
    }>("/api/interview/parse", form);
    return res.data?.data;
  },

  /** Start a session; returns { sessionId, resume, questions, targetRole } */
  startInterview: async (
    payloadOrText:
      | string
      | {
          resumeText?: string;
          targetRole?: string;
          experienceCategory?: string;
          skills?: string[];
          projects?: string[];
          experience?: string[];
        },
    optionalTargetRole?: string,
  ) => {
    const body =
      typeof payloadOrText === "string"
        ? { resumeText: payloadOrText, targetRole: optionalTargetRole }
        : payloadOrText;
    const res = await api.post<{
      sessionId: number;
      resume: string;
      questions: InterviewQuestion[];
      targetRole: string;
      experienceCategory?: string;
    }>("/api/interview/start", body);
    return res.data?.data;
  },

  /** Submit an answer; returns { followUp, totalQuestions } */
  submitAnswer: async (sessionId: number | string, index: number, answer: string) => {
    const res = await api.post<{ followUp: string | null; totalQuestions: number }>(
      `/api/interview/${sessionId}/answer`,
      { index, answer },
    );
    return res.data?.data;
  },

  /** Complete the interview; returns { report, scores, feedback } */
  completeInterview: async (sessionId: number | string) => {
    const res = await api.post<InterviewReport>(`/api/interview/${sessionId}/complete`, {});
    return res.data?.data;
  },

  /** List past completed reports */
  getReports: async (): Promise<InterviewReport[]> => {
    const res = await api.get<{ reports: InterviewReport[] }>("/api/interview");
    return res.data?.data?.reports ?? [];
  },

  // ── Configurable AI Mock Interview ──────────────────────────────
  startMock: async (config: MockInterviewConfig) => {
    const res = await api.post<{ sessionId: number; questions: InterviewQuestion[] }>(
      "/api/mock-interview/start",
      config,
    );
    return res.data?.data;
  },

  submitMockAnswer: async (sessionId: number | string, index: number, answer: string) => {
    const res = await api.post<{ followUp: string | null; totalQuestions: number }>(
      `/api/mock-interview/${sessionId}/answer`,
      { index, answer },
    );
    return res.data?.data;
  },

  completeMock: async (sessionId: number | string) => {
    const res = await api.post<InterviewReport>(`/api/mock-interview/${sessionId}/complete`, {});
    return res.data?.data;
  },

  /**
   * Hands-free voice flow: fetch the next dynamic AI turn after the
   * candidate's spoken answer (or the opening turn when answeredCount = 0).
   * Returns the interviewer's spoken turn itself (or null on transport error).
   */
  nextMockTurn: async (sessionId: number | string, request: InterviewTurnRequest) => {
    const res = await api.post<{ turn: InterviewTurnResponse; questions: number; answers: number }>(
      `/api/mock-interview/${sessionId}/turn`,
      request,
    );
    return res.data?.data?.turn ?? null;
  },

  /** Resume-grounded counterpart of {@link nextMockTurn}. */
  nextResumeTurn: async (sessionId: number | string, request: InterviewTurnRequest) => {
    const res = await api.post<{ turn: InterviewTurnResponse; questions: number; answers: number }>(
      `/api/interview/${sessionId}/turn`,
      request,
    );
    return res.data?.data?.turn ?? null;
  },

  getMockReports: async (): Promise<InterviewReport[]> => {
    const res = await api.get<{ reports: InterviewReport[] }>("/api/mock-interview");
    return res.data?.data?.reports ?? [];
  },

  getMockReport: async (id: number | string) => {
    const res = await api.get<{ report: InterviewReport }>(`/api/mock-interview/${id}`);
    return res.data?.data?.report;
  },

  // ── Structured Question Bank ────────────────────────────────────
  getBankQuestions: async (params: ContentQueryParams = {}) => {
    const res = await api.get<ContentItem[]>("/api/interview-questions", { params });
    return res.data?.data;
  },

  getBankFacets: async () => {
    const res = await api.get<Record<string, unknown>>("/api/interview-questions/facets");
    return res.data?.data;
  },

  createBankQuestion: async (data: Record<string, unknown>) => {
    const res = await api.post<ContentItem>("/api/interview-questions", data);
    return res.data?.data;
  },

  bulkCreateBankQuestions: async (items: Record<string, unknown>[]) => {
    const res = await api.post<{ created: number }>("/api/interview-questions/bulk", { items });
    return res.data?.data;
  },

  updateBankQuestion: async (id: number | string, data: Record<string, unknown>) => {
    const res = await api.patch<ContentItem>(`/api/interview-questions/${id}`, data);
    return res.data?.data;
  },

  deleteBankQuestion: async (id: number | string) => {
    const res = await api.delete<null>(`/api/interview-questions/${id}`);
    return res.data?.data;
  },
};

export type InterviewService = typeof interviewService;
export default interviewService;
