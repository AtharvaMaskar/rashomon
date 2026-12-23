import assert from "node:assert/strict";
import { test } from "node:test";
import { boundaryInputs } from "../src/boundaries.ts";
import type { TargetFn } from "../src/targets/hmrc.ts";

const target: TargetFn = {
  id: "t",
  fn: "t",
  signature: "",
  sourceFile: "",
  field: "",
  params: {
    "a.b": { kind: "number", limits: [10] },
    c: { kind: "choice", values: ["x", "y"], optional: true },
  },
  base: { a: { b: 5 }, c: "x" },
};

test("changes one param at a time, without duplicates, in a fixed order", () => {
  assert.deepEqual(boundaryInputs(target), [
    ...[9, 10, 11, 0, -1, 0.005].map((b) => ({ a: { b }, c: "x" })),
    { a: { b: 5 }, c: "x" },
    { a: { b: 5 }, c: "y" },
    { a: { b: 5 } },
  ]);
  assert.deepEqual(boundaryInputs(target), boundaryInputs(target));
});

test("setting a dotted path does not mutate base", () => {
  const before = structuredClone(target.base);
  boundaryInputs(target);
  assert.deepEqual(target.base, before);
});
