/**
 * CareerSphereAI - Unified Composite Ranking Engine
 *
 * Drives BOTH the Leadership Board table and the Shared Career Score Card.
 * Produces a deterministic, two-way-synchronized rank from three normalized
 * percentages:
 *
 *   compositeScore = (careerScorePercentage * 0.50)
 *                  + (xpPercentage * 0.30)
 *                  + (consistencyPercentage * 0.20)
 *
 * All inputs are treated as 0–100 percentages. The function is pure (no I/O)
 * so it can be unit-tested and reused client-side and server-side.
 */

export interface RankableUser {
  userId: number;
  name: string;
  xpScore: number;
  careerScore: number;
  consistency: number;
  /** Optional display metadata retained through ranking. */
  username?: string;
  xp?: number;
  level?: string;
  streak?: number;
  avatar?: string | null;
  targetRole?: string | null;
  [key: string]: unknown;
}

export interface RankedUser extends RankableUser {
  rank: number;
  xpPercentage: number;
  careerScorePercentage: number;
  consistencyPercentage: number;
  compositeScore: number;
}

/** Weighting for the composite ranking percentage. */
export const RANK_WEIGHTS = {
  careerScore: 0.50,
  xp: 0.30,
  consistency: 0.20,
} as const;

/**
 * Benchmark the highest XP score, then for every user compute normalized
 * Career Score %, XP %, and Consistency % and derive the composite score.
 *
 * Users are sorted descending by:
 *   1. compositeScore
 *   2. careerScore (raw)
 *   3. xpScore (raw)
 *   4. consistency
 *
 * `careerScore` and `consistency` are already 0–100 percentages (or raw
 * integers that are treated as percentages). `xpScore` is a raw XP value
 * that is normalized against the top XP scorer.
 */
export function computeLeaderboardRankings(
  users: RankableUser[],
): RankedUser[] {
  if (!Array.isArray(users) || users.length === 0) return [];

  // 1. Benchmark against the topmost XP score.
  const topXpScore = Math.max(
    ...users.map((u) => Number(u.xpScore) || 0),
    1,
  );

  // 2. Normalize + 3. Composite score.
  const withScores = users.map((u): RankedUser => {
    const xp = Number(u.xpScore) || 0;
    const career = Number(u.careerScore) || 0;
    const cons = Number(u.consistency) || 0;

    const xpPercentage = (xp / topXpScore) * 100;
    // careerScore is already a 0–100 readiness metric; clamp for safety.
    const careerScorePercentage = Math.min(100, Math.max(0, career));
    const consistencyPercentage = Math.min(100, Math.max(0, cons));

    const compositeScore =
      careerScorePercentage * RANK_WEIGHTS.careerScore +
      xpPercentage * RANK_WEIGHTS.xp +
      consistencyPercentage * RANK_WEIGHTS.consistency;

    return {
      ...u,
      rank: 0, // assigned after sort
      xpPercentage,
      careerScorePercentage,
      consistencyPercentage,
      compositeScore,
    };
  });

  // 4. Sort descending with tie-breakers.
  withScores.sort((a, b) => {
    if (b.compositeScore !== a.compositeScore)
      return b.compositeScore - a.compositeScore;
    if (b.careerScore !== a.careerScore)
      return b.careerScore - a.careerScore;
    if (b.xpScore !== a.xpScore) return b.xpScore - a.xpScore;
    return b.consistency - a.consistency;
  });

  // 5. Assign final rank = index + 1.
  return withScores.map((u, i) => ({ ...u, rank: i + 1 }));
}

/**
 * Given a list of already-ranked users, find the logged-in user's entry.
 * Returns `null` when the user is not present in the leaderboard.
 */
export function findUserRank(
  ranked: RankedUser[],
  userId: number | string,
): RankedUser | null {
  return ranked.find((u) => String(u.userId) === String(userId)) ?? null;
}

/**
 * Compute rankings and immediately return the logged-in user's full
 * ranking payload. Useful for passing a single user's data to the
 * Career Score Card.
 */
export function computeUserRank(
  users: RankableUser[],
  userId: number | string,
): RankedUser | null {
  const ranked = computeLeaderboardRankings(users);
  return findUserRank(ranked, userId);
}
