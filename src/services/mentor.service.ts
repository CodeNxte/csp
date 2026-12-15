"use client";

import { http } from "@/lib/http";

export interface MentorTurn {
  role: "user" | "ai" | "assistant" | "system";
  content: string;
}

export interface MentorChatResponse {
  reply: string;
  source?: string;
  offline?: boolean;
  [key: string]: unknown;
}

export interface MentorHistory {
  messages: Array<{ role: string; content: string; createdAt?: string }>;
}

export interface MentorGreeting {
  greeting: string;
  summary: { streak: number; level: string; completedCount: number };
}

export interface MentorEscalationRequest {
  reason: string;
  category?: string;
  priority?: string;
  conversationId?: string;
  context?: string;
}

export interface MentorEscalationResponse {
  escalationId: number;
  status: string;
  message: string;
  duplicate: boolean;
}

export const mentorService = {
  sendMessage: (message: string, history: MentorTurn[] = []) =>
    http.post<MentorChatResponse>("/api/mentor/chat", { message, history }),

  getHistory: () => http.get<MentorHistory>("/api/mentor/history"),

  getGreeting: () => http.get<MentorGreeting>("/api/mentor/greeting"),

  escalate: (payload: MentorEscalationRequest) =>
    http.post<MentorEscalationResponse>("/api/mentor/escalate", payload),
};

export type MentorService = typeof mentorService;
export default mentorService;
