export interface InterviewTurnTurn {
  role: "ai" | "user" | "interviewer" | "candidate";
  text: string;
  at?: string;
}

export interface InterviewTurnQuestion {
  question: string;
  type: string;
  category: string;
  difficulty: string;
  hint?: string;
  source?: string;
  followUpOf?: number;
}

export interface InterviewTurnResponse {
  text: string;
  question: string | null;
  done: boolean;
  answeredCount: number;
  source: "ai" | "fallback";
}
