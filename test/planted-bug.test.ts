import assert from "node:assert/strict";
import { test } from "node:test";
import ts from "typescript";
import { plantBugs, plantBugsInFile } from "../src/planted-bug.ts";

const parses = (source: string) =>
  ts.transpileModule(source, { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.Latest } })
    .diagnostics!.length === 0;

/** The one place two sources differ: what was there, and what replaced it. */
function difference(a: string, b: string): [string, string] {
  let start = 0;
  while (start < a.length && a[start] === b[start]) start++;
  let end = 0;
  while (end < a.length - start && end < b.length - start && a.at(-1 - end) === b.at(-1 - end)) end++;
  return [a.slice(start, a.length - end), b.slice(start, b.length - end)];
}

const declared = `// a > 1 + 2
export function f(a: number, b: 1 | 2 = 2): number {
  const note: "x + 1" = "x + 1"; /* 3 < 4 */
  const t = \`5 - 6\`;
  if (a > 10) return Math.max(a, b);
  return a - 1;
}
export const other = () => 7 + 7;
`;

test("plants one bug per copy, in source order", () => {
  const bugs = plantBugs(declared, "f");
  assert.deepEqual(
    bugs.map((bug) => bug.label),
    [
      "line 5: > -> >=",
      "line 5: 10 -> 11",
      "line 5: Math.max(a, b) -> 0",
      "line 5: max -> min",
      "line 6: - -> +",
      "line 6: 1 -> 2",
    ],
  );
  for (const bug of bugs) {
    assert.notEqual(bug.source, declared);
    assert.ok(parses(bug.source), bug.label);
    const [removed, added] = difference(declared, bug.source);
    assert.ok(!removed.includes("\n") && !added.includes("\n"), bug.label);
    // Comments, strings, types and other functions are untouched.
    for (const kept of ["// a > 1 + 2", 'b: 1 | 2 = 2', '"x + 1" = "x + 1"', "/* 3 < 4 */", "`5 - 6`", "() => 7 + 7"]) {
      assert.ok(bug.source.includes(kept), `${bug.label} changed ${kept}`);
    }
  }
  assert.deepEqual(plantBugs(declared, "f"), bugs);
});

test("works on arrow functions", () => {
  const source = "export const f = (a: number) => a <= 2;\n";
  assert.deepEqual(
    plantBugs(source, "f").map((bug) => bug.source),
    [
      "export const f = (a: number) => 0;\n",
      "export const f = (a: number) => a < 2;\n",
      "export const f = (a: number) => a <= 3;\n",
    ],
  );
});

test("keeps tokens apart so every copy parses", () => {
  const source = "export function f(a: number, b: number) { return(a+-b) - -a + 1..valueOf(); }";
  const bugs = plantBugs(source, "f");
  assert.ok(bugs.length > 0);
  for (const bug of bugs) assert.ok(parses(bug.source), bug.source);
});

test("skips returns of nested functions and stops at 12", () => {
  const nested = "export function f(x: number[]) { x.map((n) => { return n; }); return x; }";
  assert.deepEqual(plantBugs(nested, "f").map((bug) => bug.source), [nested.replace("return x", "return 0")]);
  const many = `export function f() { return [${"1,".repeat(30)}]; }`;
  assert.equal(plantBugs(many, "f").length, 12);
});

test("a file's bugs start in the function, then reach its helpers in source order", () => {
  const source = `const first = (a: number) => a > 0;
export function f(a: number) { return first(a); }
function last(a: number) { return a - 1; }
`;
  assert.deepEqual(
    plantBugsInFile(source, "f").map((bug) => bug.label),
    [
      "line 2: first(a) -> 0",
      "line 1: a > 0 -> 0",
      "line 1: > -> >=",
      "line 1: 0 -> 1",
      "line 3: a - 1 -> 0",
      "line 3: - -> +",
      "line 3: 1 -> 2",
    ],
  );
  const many = `function a() { return [${"1,".repeat(30)}]; }\nfunction b() { return [${"1,".repeat(30)}]; }`;
  assert.equal(plantBugsInFile(many, "a").length, 40);
});

test("an unknown function gives an empty list", () => {
  assert.deepEqual(plantBugs(declared, "missing"), []);
});
