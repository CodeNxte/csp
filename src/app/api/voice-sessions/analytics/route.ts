import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/auth/auth";
import { fail, ok, prismaError, unauthorized } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { ensureVoiceBackfill } from "@/app/api/voice-sessions/history/route";
import { unifyAnalysis, overallOf } from "@/lib/voice-analysis";

export async function GET(req: Request) {
  const session = await getSessionUser(req);
  if (!session) return unauthorized();

  const rl = rateLimit.general(req, session.id);
  if (!rl.allowed) return fail("Too many requests. Try again later.", 429);

  try {
    const [, sessions, vocabCount, speedDrillsCount] = await Promise.all([
      // Lazily backfill any legacy attempts non-blocking in parallel
      ensureVoiceBackfill(session.id).catch(() => 0),
      prisma.voiceSession.findMany({
        where: { userId: session.id },
        orderBy: { completedAt: "desc" },
        select: {
          id: true,
          title: true,
          type: true,
          completedAt: true,
          durationSeconds: true,
          analysis: true,
        },
      }),
      prisma.vocabularyProgress.count({
        where: { userId: session.id },
      }),
      prisma.userActivity.count({
        where: { userId: session.id, type: "speed_drill" },
      }),
    ]);

    const totalSessions = sessions.length;
    let totalPracticeTimeSeconds = 0;
    let speakingMockCount = 0;
    let liveSpeakingCount = 0;

    const scoredSessions: {
      id: number;
      title: string;
      type: string;
      completedAt: string;
      durationSeconds: number;
      overall: number;
      metrics: {
        fluency: number | null;
        grammar: number | null;
        vocabulary: number | null;
        clarity: number | null;
        confidence: number | null;
      };
    }[] = [];

    const metricSums: Record<string, { total: number; count: number }> = {
      fluency: { total: 0, count: 0 },
      grammar: { total: 0, count: 0 },
      vocabulary: { total: 0, count: 0 },
      clarity: { total: 0, count: 0 },
      confidence: { total: 0, count: 0 },
    };

    for (const s of sessions) {
      totalPracticeTimeSeconds += s.durationSeconds || 0;
      if (s.type === "speaking_mock") speakingMockCount++;
      if (s.type === "live_speaking") liveSpeakingCount++;

      const analysisObj = (s.analysis && typeof s.analysis === "object" ? s.analysis : {}) as Record<string, unknown>;
      const metrics = unifyAnalysis((analysisObj.scores || analysisObj) as Record<string, unknown>);
      const overall = typeof analysisObj.overall === "number" ? analysisObj.overall : overallOf(metrics);

      if (typeof overall === "number") {
        scoredSessions.push({
          id: s.id,
          title: s.title,
          type: s.type,
          completedAt: s.completedAt.toISOString(),
          durationSeconds: s.durationSeconds,
          overall,
          metrics,
        });

        for (const [key, val] of Object.entries(metrics)) {
          if (typeof val === "number" && metricSums[key]) {
            metricSums[key].total += val;
            metricSums[key].count++;
          }
        }
      }
    }

    const averageOverall = scoredSessions.length
      ? Math.round(scoredSessions.reduce((acc, curr) => acc + curr.overall, 0) / scoredSessions.length)
      : null;

    const metricAverages = {
      fluency: metricSums.fluency.count ? Math.round(metricSums.fluency.total / metricSums.fluency.count) : null,
      grammar: metricSums.grammar.count ? Math.round(metricSums.grammar.total / metricSums.grammar.count) : null,
      vocabulary: metricSums.vocabulary.count ? Math.round(metricSums.vocabulary.total / metricSums.vocabulary.count) : null,
      clarity: metricSums.clarity.count ? Math.round(metricSums.clarity.total / metricSums.clarity.count) : null,
      confidence: metricSums.confidence.count ? Math.round(metricSums.confidence.total / metricSums.confidence.count) : null,
    };

    // Sorted chronological trends for charting (up to 12 recent sessions)
    const scoreTrends = [...scoredSessions]
      .reverse()
      .slice(-12)
      .map((s) => ({
        id: s.id,
        title: s.title,
        date: s.completedAt,
        score: s.overall,
        type: s.type,
      }));

    return ok({
      totalSessions,
      totalPracticeTimeSeconds,
      speakingMockCount,
      liveSpeakingCount,
      vocabularyWordsStudied: vocabCount,
      speedDrillsCompleted: speedDrillsCount,
      averageOverall,
      metricAverages,
      scoreTrends,
    });
  } catch (e) {
    return prismaError(e);
  }
}
