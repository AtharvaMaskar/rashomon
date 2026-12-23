import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import type { Exec } from "../src/exec.ts";
import { missedLines, newSurvey, surveyStep } from "../src/survey.ts";
import { TARGETS } from "./fixtures/night.ts";

const SOURCE = "export function one(a: number) { return a > 1; }\n";
const targets = [TARGETS[0]!];

function setup(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "rashomon-survey-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  mkdirSync(join(dir, "src"));
  const path = join(dir, "src/tax.ts");
  writeFileSync(path, SOURCE);
  return { dir, path };
}

/** A jest that fails when the returned value was replaced, and passes otherwise. */
const jest = (path: string): Exec => async (command, args, { env, timeoutMs }) => {
  assert.equal(command, "/usr/bin/sandbox-exec");
  assert.match(args[1]!, /\(deny network\*\)/);
  assert.equal(timeoutMs, 120_000);
  assert.deepEqual(Object.keys(env).filter((name) => !["PATH", "HOME", "TMPDIR", "LANG"].includes(name)), []);
  const success = !readFileSync(path, "utf8").includes("return 0");
  const report = args.find((arg) => arg.startsWith("--outputFile="))!.slice("--outputFile=".length);
  writeFileSync(report, JSON.stringify({ success }));
  return { code: success ? 0 : 1, stdout: "", stderr: "", timedOut: false };
};

test("plants one bug a step, records it and restores the file", async (t) => {
  const { dir, path } = setup(t);
  const options = { dir, targets, run: jest(path) };
  let state = newSurvey();
  while (!state.done) {
    state = await surveyStep(state, options);
    assert.equal(readFileSync(path, "utf8"), SOURCE);
  }
  assert.deepEqual(state.results.map((r) => r.outcome), ["caught", "missed", "missed"]);
  assert.deepEqual(missedLines(state, "one"), ["src/tax.ts line 1: > -> >=", "src/tax.ts line 1: 1 -> 2"]);
});

test("the file is restored after an error and after a crash", async (t) => {
  const { dir, path } = setup(t);
  const boom: Exec = async () => {
    throw new Error("boom");
  };
  await assert.rejects(surveyStep({ ...newSurvey(), baseline: true }, { dir, targets, run: boom }), /boom/);
  assert.equal(readFileSync(path, "utf8"), SOURCE);
  // what a kill in the middle of a step leaves behind
  writeFileSync(`${path}.rashomon-orig`, SOURCE);
  writeFileSync(path, "broken");
  await surveyStep({ ...newSurvey(), done: true }, { dir, targets });
  assert.equal(readFileSync(path, "utf8"), SOURCE);
  assert.ok(!existsSync(`${path}.rashomon-orig`));
});

test("a suite that does not pass on the real code ends the survey", async (t) => {
  const { dir, path } = setup(t);
  writeFileSync(path, "return 0");
  const state = await surveyStep(newSurvey(), { dir, targets, run: jest(path) });
  assert.ok(state.done && state.broken);
  assert.deepEqual(state.results, []);
});
