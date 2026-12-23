import assert from "node:assert/strict";
import { test } from "node:test";
import { caseId } from "../src/case-id.ts";

const base = {
  targetCommit: "abc123",
  fn: "calculateTax",
  input: { income: 50000, person: { age: 40, region: "scotland" }, years: [2025, 2026] },
  field: "total",
};

test("returns 12 hex characters", () => {
  assert.match(caseId(base), /^[0-9a-f]{12}$/);
});

test("the ID of a known case stays the same", () => {
  const input = { b: 1, a: 2, B: 3, _: 4, "é": 5, z: { y: [1], x: null }, "10": 1, "9": 2 };
  assert.equal(caseId({ ...base, input }), "59f2a335048c");
});

test("key order does not change the ID", () => {
  const reordered = {
    field: "total",
    input: { years: [2025, 2026], person: { region: "scotland", age: 40 }, income: 50000 },
    fn: "calculateTax",
    targetCommit: "abc123",
  };
  assert.equal(caseId(reordered), caseId(base));
});

test("any changed part changes the ID", () => {
  const changed = [
    { ...base, targetCommit: "abc124" },
    { ...base, fn: "calculateVat" },
    { ...base, input: { ...base.input, person: { age: 41, region: "scotland" } } },
    { ...base, input: { ...base.input, years: [2026, 2025] } },
    { ...base, field: "" },
  ];
  const ids = new Set([base, ...changed].map(caseId));
  assert.equal(ids.size, changed.length + 1);
});
