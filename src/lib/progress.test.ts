import test from "node:test";
import assert from "node:assert/strict";
import { getLevelFromXp, computeProgressState } from "./progress";
import { levelFor } from "./game";

test("getLevelFromXp maps XP thresholds cleanly", () => {
  const l1 = getLevelFromXp(0);
  assert.equal(l1.levelNumber, 1);
  assert.equal(l1.progressPct, 0);

  const l3 = getLevelFromXp(950);
  assert.equal(l3.levelNumber, 3);
  assert.ok(l3.progressPct > 0 && l3.progressPct < 100);
});

test("levelFor calculates positive bounds and nextLevelXp", () => {
  const res = levelFor(500);
  assert.ok(res.level >= 2);
  assert.ok(res.nextLevelXp > 500);
  assert.ok(res.percent >= 0 && res.percent <= 100);
});

test("computeProgressState aggregates streak and badges", () => {
  const st = computeProgressState(1250, 9, ["first_steps", "streak_7"], 1);
  assert.equal(st.userId, 1);
  assert.equal(st.xp, 1250);
  assert.equal(st.streak, 9);
  assert.deepEqual(st.badges, ["first_steps", "streak_7"]);
  assert.ok(st.levelProgress.needed > 0);
});
