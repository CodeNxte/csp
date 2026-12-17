import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { created, fail, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { awardXpForCompletedActivity } from "@/lib/awards";
import { recalculateAndPersistCareerScore } from "@/lib/career-score";

export interface Scenario {
  id: string;
  title: string;
  category: string;
  difficulty: string;
  situation: string;
  objective: string;
  instructions: string[];
}

export interface SpeakingAnalysis {
  overall: number;
  fluency: number;
  clarity: number;
  grammar: number;
  vocabulary: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  grammarCorrections: Array<{
    original: string;
    incorrectPhrase: string;
    errorCategory: string;
    explanation: string;
    correctedSentence: string;
    naturalAlternative: string;
  }>;
  vocabularySuggestions: Array<{
    basic: string;
    upgraded: string;
    example: string;
  }>;
}

export function heuristicAnalyze(
  scenario: Scenario,
  transcript: string,
  durationSeconds: number,
): SpeakingAnalysis {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const uniqueRatio = wordCount > 0 ? new Set(words.map((w) => w.toLowerCase())).size / wordCount : 0;
  const minutes = Math.max(durationSeconds / 60, 0.5);
  const wpm = Math.round(wordCount / minutes);

  const fluency = Math.max(45, Math.min(95, wordCount >= 40 ? (wpm >= 85 && wpm <= 165 ? 86 : 74) : 56));
  const clarity = Math.max(50, Math.min(94, 58 + Math.min(32, Math.round(wordCount * 0.45))));
  const grammar = /\b(i is|they was|we was|didnt|dont)\b/i.test(transcript) ? 66 : 84;
  const vocabulary = Math.max(52, Math.min(94, Math.round(55 + uniqueRatio * 40)));
  const overall = Math.round((fluency + clarity + grammar + vocabulary) / 4);

  const grammarCorrections: SpeakingAnalysis["grammarCorrections"] = [];
  if (/\bdont\b/i.test(transcript)) {
    grammarCorrections.push({
      original: "dont",
      incorrectPhrase: "dont",
      errorCategory: "punctuation",
      explanation: "Missing apostrophe in contraction.",
      correctedSentence: transcript.replace(/\bdont\b/gi, "don't"),
      naturalAlternative: "Try phrasing with full clarity: 'do not'.",
    });
  }

  return {
    overall,
    fluency,
    clarity,
    grammar,
    vocabulary,
    summary: `Completed "${scenario.title}" (${wordCount} words across ${Math.max(1, Math.round(durationSeconds))}s). Fluency scored ${fluency}% with balanced pacing.`,
    strengths: [
      wordCount >= 40 ? "Maintained steady spoken output throughout the scenario." : "Engaged directly with the speaking scenario.",
      "Relevant response aligned to the situation prompt.",
    ],
    improvements: [
      "Vary transition phrases (e.g., 'Additionally', 'As a result', 'To illustrate').",
      "Conclude with a concise summary sentence tying back to the objective.",
    ],
    grammarCorrections,
    vocabularySuggestions: [
      { basic: "good", upgraded: "impactful / reliable", example: "We delivered an impactful improvement to latency." },
      { basic: "fixed", upgraded: "resolved / remediated", example: "I resolved the concurrency race before release." },
    ],
  };
}

export async function recordVoiceSession(
  userId: number,
  input: {
    type: string;
    title: string;
    sourceId?: string | null;
    durationSeconds: number;
    transcript: unknown;
    analysis: SpeakingAnalysis;
    details?: Record<string, unknown>;
    attempt: {
      type: string;
      name: string;
      topic: string;
      difficulty: string;
      score: number;
      accuracy: number;
      questions: number;
      correct: number;
      wrong: number;
      durationMin: number;
      meta?: Record<string, unknown>;
    };
    xpType?: string;
    activityType?: string;
    idempotencyKey?: string | null;
  },
) {
  const attempt = await prisma.assessmentAttempt.create({
    data: {
      userId,
      type: input.attempt.type,
      name: input.attempt.name,
      topic: input.attempt.topic,
      difficulty: input.attempt.difficulty,
      score: input.attempt.score,
      accuracy: input.attempt.accuracy,
      questions: input.attempt.questions,
      correct: input.attempt.correct,
      wrong: input.attempt.wrong,
      duration: input.attempt.durationMin,
      status: "completed",
      meta: (input.attempt.meta ?? {}) as object,
    },
  });

  const session = await prisma.voiceSession.create({
    data: {
      userId,
      type: input.type,
      title: input.title,
      sourceId: input.sourceId ?? null,
      durationSeconds: input.durationSeconds,
      status: "completed",
      transcript: input.transcript as object,
      analysis: input.analysis as unknown as object,
      details: (input.details ?? {}) as object,
      attemptId: attempt.id,
    },
  });

  const xpAward = await awardXpForCompletedActivity({
    userId,
    activityType: input.activityType ?? "voice_attempt",
    attemptId: session.id,
    score: input.attempt.score,
    idempotencyKey: input.idempotencyKey ?? null,
  });

  await recalculateAndPersistCareerScore(userId).catch(() => null);

  return {
    session,
    xpEarned: xpAward.awarded,
    progress: xpAward.progress,
  };
}

export async function POST(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();
  const rl = rateLimit.ai(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  const body = (await req.json().catch(() => null)) as {
    scenarioId?: string;
    title?: string;
    category?: string;
    difficulty?: string;
    situation?: string;
    objective?: string;
    transcript?: string;
    durationSeconds?: number;
  } | null;

  const transcript = String(body?.transcript ?? "").trim();
  if (!transcript) return fail("Please record or enter your spoken response first.", 400);

  const durationSeconds = Math.max(5, Math.min(1800, Math.round(Number(body?.durationSeconds) || 60)));
  const scenario: Scenario = {
    id: String(body?.scenarioId || "custom"),
    title: String(body?.title || "Speaking Mock Scenario"),
    category: String(body?.category || "Workplace Communication"),
    difficulty: String(body?.difficulty || "Medium"),
    situation: String(body?.situation || "Respond clearly to the communication prompt."),
    objective: String(body?.objective || "Communicate clearly and persuasively."),
    instructions: [],
  };

  try {
    const analysis = heuristicAnalyze(scenario, transcript, durationSeconds);
    const saved = await recordVoiceSession(session.id, {
      type: "speaking_mock",
      title: scenario.title,
      sourceId: scenario.id,
      durationSeconds,
      transcript: [{ role: "user", text: transcript }],
      analysis,
      details: { scenario, analysis },
      attempt: {
        type: "voice",
        name: scenario.title,
        topic: scenario.category,
        difficulty: scenario.difficulty,
        score: analysis.overall,
        accuracy: analysis.overall,
        questions: 1,
        correct: 1,
        wrong: 0,
        durationMin: Math.max(1, Math.round(durationSeconds / 60)),
        meta: { kind: "speaking-mock", scenarioId: scenario.id, analysis },
      },
      activityType: "speaking_mock_complete",
    });

    return created({
      sessionId: saved.session.id,
      attemptId: saved.session.attemptId,
      analysis,
      xpEarned: saved.xpEarned,
      progress: saved.progress,
    });
  } catch (e) {
    return prismaError(e);
  }
}
