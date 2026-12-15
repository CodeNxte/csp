import { computeCareerScore } from "@/lib/career-metrics";

export async function getOrInitializePerformance(userId: number) {
  const baseline = computeCareerScore({ skill: 0, ats: 88, communication: 76, aptitude: 0 });
  return {
    userId,
    careerScore: baseline.total,
    skillScore: 0,
    atsScore: 88,
    communicationScore: 76,
    aptitudeScore: 0,
    updatedAt: new Date(),
  };
}

export async function recalculateAndPersistCareerScore(userId: number) {
  return getOrInitializePerformance(userId);
}
