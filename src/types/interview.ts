export interface InterviewTurnTurn {
  id?: string;
  index: number;
  question: string;
  answer?: string;
  difficulty?: string;
  score?: number;
  feedback?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export interface InterviewTurnResponse {
  turn?: InterviewTurnTurn;
  text?: string;
  completed?: boolean;
  nextQuestion?: string | null;
  evaluation?: {
    score: number;
    clarity: number;
    depth: number;
    structure: number;
    feedback: string;
  };
  [key: string]: unknown;
}
