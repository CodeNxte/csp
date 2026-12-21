/** Interview (question bank, reports, mock sessions) domain types. */

import type { ISODateString } from "./common";

// ─── Interview ───────────────────────────────────────────────────────────────

export interface InterviewQuestion {
  id?: number;
  question: string;
  category?: string;
  difficulty?: string;
  expectedPoints?: string[];
  [key: string]: unknown;
}

export interface InterviewReport {
  id?: number;
  sessionId?: number;
  scores?: Record<string, number>;
  feedback?: string;
  createdAt?: ISODateString;
  [key: string]: unknown;
}

/** Config for a configurable mock-interview session. */
export interface MockInterviewConfig {
  targetRole?: string;
  experienceLevel?: string;
  questionCount?: number;
  durationMinutes?: number;
  [key: string]: unknown;
}

// ─── Hands-free voice interview turns ───────────────────────────────────────

/** Which kind of session the live room is running. */
export type InterviewSessionKind = "mock" | "resume";

/** One line of the live conversation, as spoken by either side. */
export interface InterviewTurnTurn {
  role: "interviewer" | "candidate";
  /** Spoken text (already trimmed; no markdown). */
  text: string;
}

/** Body sent by the room to fetch the next AI turn. */
export interface InterviewTurnRequest {
  /** How many candidate answers have been spoken so far (0 = opening turn). */
  answeredCount: number;
  /** The candidate's newest spoken answer (null on the opening turn). */
  latestUserAnswer?: string | null;
  /** Client-side transcript tail, used only as prompt context. */
  conversationHistory?: InterviewTurnTurn[];
}

/** Server response: the AI interviewer's next spoken turn. */
export interface InterviewTurnResponse {
  /** Exact text the avatar speaks (2–3 sentences). */
  text: string;
  /** The question this turn asks (same as `text`; null only when done). */
  question: string | null;
  /** True when the interview is complete and `text` is the closing. */
  done: boolean;
  /** Number of stored candidate answers after this turn was recorded. */
  answeredCount: number;
  /** Whether the text came from the live model or the deterministic fallback. */
  source: "ai" | "fallback";
}
