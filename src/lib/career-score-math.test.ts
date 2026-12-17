import test from "node:test";
import assert from "node:assert/strict";
import {
  clampScore,
  computeCareerScore,
  getReadinessStatus,
  buildPillarDiagnostics,
} from "./career-score-math";

test("clampScore bounds values between 0 and 100", () => {
  assert.equal(clampScore(-15), 0);
  assert.equal(clampScore(132), 100);
  assert.equal(clampScore(74.6), 75);
  assert.equal(clampScore(Number.NaN), 0);
});

test("computeCareerScore follows round(Skill*0.5 + avg(ATS, Comm, Apt)*0.5)", () => {
  assert.equal(
    computeCareerScore({
      skillScore: 80,
      atsScore: 70,
      communicationScore: 60,
      aptitudeScore: 80,
    }),
    75,
  );
  assert.equal(
    computeCareerScore({
      skillScore: 0,
      atsScore: 0,
      communicationScore: 0,
      aptitudeScore: 0,
    }),
    0,
  );
});

test("getReadinessStatus categorizes tiers accurately", () => {
  assert.equal(getReadinessStatus(85).label, "Interview Ready");
  assert.equal(getReadinessStatus(70).label, "Strong Momentum");
  assert.equal(getReadinessStatus(52).label, "Building Foundation");
  assert.equal(getReadinessStatus(20).label, "Early Baseline");
});

test("buildPillarDiagnostics surfaces strengths, focusAreas, and highestLeverage", () => {
  const res = buildPillarDiagnostics({
    skillScore: 60,
    atsScore: 82,
    communicationScore: 74,
    aptitudeScore: 55,
  });
  assert.equal(res.overallScore, 65);
  assert.equal(res.highestLeverage.key, "skill");
  assert.deepEqual(
    res.strengths.map((s) => s.key),
    ["ats", "communication"],
  );
  assert.deepEqual(
    res.focusAreas.map((s) => s.key),
    ["aptitude", "skill"],
  );
});
