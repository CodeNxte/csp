export interface Challenge {
  day: number;
  type: string;
  title: string;
  description: string;
  instructions: string;
  taskText: string | null;
  category: string | null;
  topic?: string | null;
  difficulty: string;
  questionCount: number;
  xpReward: number;
  promptText?: string | null;
  hint?: string | null;
}

export interface ChallengeSubmissionRecord {
  id: number;
  day: number;
  solutionText: string;
  isCorrect: boolean;
  timeTakenSeconds: number;
  submittedAt: string;
  score: number;
  rank?: number | null;
  feedback?: string | null;
}

export interface StatusData {
  day: number;
  currentDay: number;
  completedDays: number[];
  unlocked: boolean;
  locked: boolean;
  alreadyCompleted: boolean;
  completedToday: boolean;
  challenge: Challenge;
  submission?: ChallengeSubmissionRecord | null;
  attempt: {
    id: number;
    status: string;
    score: number;
    correct: number;
    total: number;
    completedAt: string | null;
  } | null;
  nextDay: number | null;
  serverNow?: string;
}

export interface Question {
  id: number;
  question: string;
  options: string[];
  topic: string;
  difficulty: string;
}

export interface WinnerEntry {
  rank: number;
  userId: number;
  name: string;
  username: string;
  profile_image: string | null;
  timeTakenSeconds: number;
  submittedAt: string;
  score: number;
}

export interface WinnersData {
  day: number;
  challengeTitle: string;
  topic: string;
  difficulty: string;
  evaluationTime: string;
  evaluated: boolean;
  winners: WinnerEntry[];
  currentUserSubmission: {
    rank: number | null;
    timeTakenSeconds: number;
    isCorrect: boolean;
    submittedAt: string;
  } | null;
  totalSolvers: number;
}

export interface ChallengeAnalytics {
  totalCompleted: number;
  totalDays: number;
  avgScore: number;
  bestScore: number;
  streak: number;
  totalXp: number;
  byDay: { day: number; score: number }[];
  weekly: { day: string; score: number }[];
}

export async function getJSON<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers || {}) },
  });
  const body = (await res.json().catch(() => ({}))) as { success?: boolean; data?: T; message?: string };
  if (!res.ok || body.success === false) {
    throw new Error(body.message || `Request failed (${res.status})`);
  }
  return body.data as T;
}
