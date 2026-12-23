import assert from "node:assert/strict";
import { test } from "node:test";
import { ANGLES, coverage, newMap, record, regionKey, type MapState } from "../src/map.ts";
import { HMRC } from "../src/targets/hmrc.ts";

const target = HMRC.find((t) => t.id === "calculateIncomeTax")!;
const input = (taxableAnnualIncome: number) => ({ ...target.base, taxableAnnualIncome });
const targets = HMRC.slice(0, 2);
const [first, second] = [targets[0]!.id, targets[1]!.id];

const tryKey = (state: MapState, key: string | null) => {
  const { targetId, angle } = state.teams.red!;
  return record(state, { team: "red", targetId, angle, key, at: 1 });
};

test("region keys split at limits, sign, pennies and presence only", () => {
  const key = (value: number) => regionKey(target, input(value));
  assert.equal(key(60000), key(61000));
  assert.equal(new Set([50269, 50270, 50271, 0, -1, 0.005].map(key)).size, 6);
  assert.notEqual(key(60000), key(60000.001));
  assert.notEqual(regionKey(target, { taxableAnnualIncome: 60000, personalAllowance: 12570 }), key(60000));
});

test("teams start on different targets and angles", () => {
  const { teams } = newMap(["red", "blue"], targets);
  assert.deepEqual(teams.red, { targetId: first, angle: "money", dry: 0 });
  assert.deepEqual(teams.blue, { targetId: second, angle: "time", dry: 0 });
});

test("60000 then 61000 is a repeat, and something new resets the dry count", () => {
  const a = tryKey(newMap(["red"], [target]), regionKey(target, input(60000)));
  const b = tryKey(a.state, regionKey(target, input(61000)));
  assert.equal(a.isNew, true);
  assert.equal(b.isNew, false);
  assert.equal(b.state.teams.red!.dry, 1);
  assert.equal(tryKey(b.state, regionKey(target, input(0))).state.teams.red!.dry, 0);
});

test("the fifth repeat moves the team to an unheld, least-tried square", () => {
  let state = newMap(["red", "blue"], targets);
  // Try (first, time) once so it is no longer least tried.
  state = record(state, { team: "blue", targetId: first, angle: "time", key: null, at: 0 }).state;
  for (let i = 0; i < 4; i++) {
    const step = tryKey(state, null);
    assert.equal(step.moved, undefined);
    state = step.state;
  }
  const { moved, state: after } = tryKey(state, null);
  assert.deepEqual(moved?.from, { targetId: first, angle: "money" });
  assert.deepEqual(moved?.to, { targetId: first, angle: "people" });
  assert.deepEqual(after.teams.red, { targetId: first, angle: "people", dry: 0 });
});

test("a restored state gives the same next result", () => {
  let state = newMap(["red", "blue"], targets);
  for (let i = 0; i < 4; i++) state = tryKey(state, "k").state;
  assert.deepEqual(tryKey(JSON.parse(JSON.stringify(state)), "k"), tryKey(state, "k"));
});

test("record does not mutate, and coverage counts every square", () => {
  const state = newMap(["red"], targets);
  const next = tryKey(tryKey(state, "k").state, "k").state;
  assert.equal(state.history.length, 0);
  const cells = coverage(next);
  assert.equal(cells.length, targets.length * ANGLES.length);
  assert.deepEqual(cells[0], { targetId: first, angle: "money", tries: 2, keys: 1 });
});
