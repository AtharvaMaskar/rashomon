import assert from "node:assert/strict";
import { test } from "node:test";
import { decide, isOdd, pick, same } from "../src/compare.ts";
import type { Json, RunResult, WitnessAnswer } from "../src/types.ts";

const says = (value: Json): WitnessAnswer => ({ model: "m", status: "answer", value, excerpt: 1, quote: "q", reason: "" });
const none: WitnessAnswer = { model: "m", status: "not-enough-information", reason: "" };
const got = (value: Json): RunResult => ({ status: "value", value });

test("pick follows own properties only", () => {
  assert.equal(pick({ a: { b: [5] } }, "a.b.0"), 5);
  assert.equal(pick(7, ""), 7);
  assert.equal(pick({ a: 1 }, "toString"), undefined);
  assert.equal(pick({ a: null }, "a.b"), undefined);
});

test("numbers within 0.005 are the same", () => {
  assert.equal(same(10.001, 10.004), true);
  assert.equal(same(10, 10.01), false);
  assert.equal(same({ a: [1, "x"] }, { a: [1.001, "x"] }), true);
  assert.equal(same([1], { "0": 1 }), false);
  assert.equal(same({ a: 1 }, { b: 1 }), false);
  assert.equal(same("1", 1), false);
});

test("decide", () => {
  assert.equal(decide([says(1), says(1), says(1)], got({ t: 1 }), "t"), "match");
  assert.equal(decide([says(1), says(1), says(1)], got({ t: 2 }), "t"), "differs");
  assert.equal(decide([says(1), says(1), says(1)], got({}), "t"), "differs");
  assert.equal(decide([says(1), says(1), says(1)], { status: "timeout" }, ""), "differs");
  assert.equal(decide([says(1), says(1), says(2)], got(1), ""), "split");
  // Each is close to the first, but not to each other.
  assert.equal(decide([says(1), says(1.004), says(0.996)], got(1), ""), "split");
  assert.equal(decide([says(1), says(2), none], got(1), ""), "no-rule");
  assert.throws(() => decide([says(1), says(1)], got(1), ""));
});

test("isOdd", () => {
  assert.equal(isOdd({ status: "error", message: "x" }, ""), true);
  assert.equal(isOdd({ status: "timeout" }, ""), true);
  assert.equal(isOdd(got({}), "t"), true);
  assert.equal(isOdd(got({ t: -1 }), "t"), true);
  assert.equal(isOdd(got({ t: null }), "t"), true);
  assert.equal(isOdd(got({ t: [1, { u: null }] }), "t"), true);
  assert.equal(isOdd(got({ t: 0, other: -1 }), "t"), false);
  assert.equal(isOdd(got("ok"), ""), false);
});
