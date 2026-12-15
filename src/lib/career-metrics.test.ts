import test from "node:test";
import assert from "node:assert/strict";
import {
  computeCareerScore,
  computeReferralProgress,
  sortLeaderboard,
  summarizeAchievements,
  type AchievementItem,
  type LeaderboardEntry,
} from "./career-metrics";

test("computeCareerScore applies canonical 50% skill + 50% core pillars formula", () => {
  const res = computeCareerScore({ skill: 0, ats: 88, communication: 76, aptitude: 0 });
  // 0 * 0.5 + ((88 + 76 + 0)/3) * 0.5 = 27.33 -> 27
  assert.equal(res.overall, 27);
  assert.equal(res.status, "Needs Focus");
  assert.equal(res.highestLeverage.key, "skill");
  assert.equal(res.strengths.length, 2);
  assert.equal(res.focusAreas.length, 2);
});

test("computeCareerScore marks strong overall readiness at 70+", () => {
  const res = computeCareerScore({ skill: 90, ats: 84, communication: 82, aptitude: 80 });
  assert.equal(res.overall, 86);
  assert.equal(res.status, "Strong");
  assert.equal(res.strengths.length, 4);
  assert.equal(res.focusAreas.length, 0);
});

test("computeReferralProgress calculates next milestone and remaining invites", () => {
  const zero = computeReferralProgress(0);
  assert.equal(zero.nextMilestone.title, "7-Day Pro Trial");
  assert.equal(zero.nextMilestone.remaining, 1);
  assert.equal(zero.progressPct, 0);

  const two = computeReferralProgress(2);
  assert.equal(two.milestones[0].achieved, true);
  assert.equal(two.nextMilestone.title, "1-Month Pro");
  assert.equal(two.nextMilestone.remaining, 1);
  assert.equal(two.progressPct, 67);
});

test("sortLeaderboard ranks accurately by XP, Career Score, or Consistency", () => {
  const rows: LeaderboardEntry[] = [
    { id: 1, name: "Abarna", role: "Frontend", level: "Champion", xp: 3505, consistency: 25, careerScore: 29, avatarBg: "#6366F1", initials: "A" },
    { id: 2, name: "Suresh", role: "Full Stack", level: "Hustler", xp: 1090, consistency: 100, careerScore: 86, isCurrentUser: true, avatarBg: "#3B82F6", initials: "SS" },
  ];

  const byXp = sortLeaderboard(rows, "xp_desc");
  assert.equal(byXp[0].name, "Abarna");
  assert.equal(byXp[1].rank, 2);

  const byScore = sortLeaderboard(rows, "career_score_desc");
  assert.equal(byScore[0].name, "Suresh");
  assert.equal(byScore[0].rank, 1);
});

test("summarizeAchievements aggregates counts, XP, and tier breakdown", () => {
  const items: AchievementItem[] = [
    { id: "1", title: "Quick Learner", description: "First test", category: "Achievements", tier: "Bronze", xpReward: 100, earned: true, color: "purple", iconKey: "star" },
    { id: "2", title: "Skill Master", description: "Silver track", category: "Credentials", tier: "Silver", xpReward: 50, earned: true, color: "blue", iconKey: "trophy" },
    { id: "3", title: "Streak Pro", description: "In progress", category: "Badges", tier: "Bronze", xpReward: 100, earned: false, inProgress: true, color: "emerald", iconKey: "check" },
    { id: "4", title: "Architect", description: "Locked", category: "Credentials", tier: "Platinum", xpReward: 500, earned: false, color: "amber", iconKey: "crown" },
  ];

  const summary = summarizeAchievements(items);
  assert.equal(summary.earnedCount, 2);
  assert.equal(summary.inProgressCount, 1);
  assert.equal(summary.lockedCount, 1);
  assert.equal(summary.earnedXp, 150);
  assert.equal(summary.unlockedPct, 50);
});
