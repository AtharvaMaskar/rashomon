import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { runCase, runJest, type Deps } from "../src/case-workflow.ts";
import type { Exec } from "../src/exec.ts";
import { effects, fakes, makeTarget, options, REAL, SOURCE } from "./fixtures/case.ts";

function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "rashomon-case-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const target = makeTarget(root);
  const run = (replaced: Partial<Deps> = {}, more: { publish?: boolean } = {}) =>
    runCase({ ...options(root, target), ...more, deps: { ...fakes(root), ...replaced } });
  return { root, target, run };
}

const logged = (root: string) =>
  readFileSync(join(root, "log.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line));

const STEPS = [
  "run_target", "excerpts", "witness_1", "witness_2", "witness_3", "compare",
  "write_test", "prove_test", "open_pr", "gate", "merge", "record",
];

test("a match runs every step in order and merges once", async (t) => {
  const { root, run } = setup(t);
  const done = await run();
  assert.equal(done.status, "merged", done.reason);
  assert.equal(done.prUrl, "https://github.com/me/fork/pull/7");
  assert.deepEqual(done.real, { status: "value", value: REAL });
  assert.deepEqual(
    logged(root).map((line) => `${line.event} ${line.step}`),
    STEPS.flatMap((step) => [`step-start ${step}`, `step-end ${step}`]),
  );
  assert.equal(effects(root).filter((line) => line === "merge").length, 1);
  // the planted bug is gone from the working copy
  const work = join(root, "state", done.case.id, "work-1");
  assert.equal(readFileSync(join(work, "src/tax.ts"), "utf8"), SOURCE);
  // a finished case is not run again
  const before = effects(root);
  assert.deepEqual(await run(), done);
  assert.deepEqual(effects(root), before);
});

test("witness requests carry neither the source nor the real result", async (t) => {
  const { root, run } = setup(t);
  const done = await run();
  for (const n of [1, 2, 3]) {
    const saved = JSON.parse(readFileSync(join(root, "state", done.case.id, `witness_${n}.json`), "utf8"));
    const request = JSON.stringify(saved.request);
    assert.match(request, /one fifth/);
    assert.ok(!request.includes(String(REAL)) && !request.includes("band(") && !request.includes("* 0.2"), request);
  }
});

const answer = (value: number): Deps["ask"] => async () =>
  ({ model: "m", status: "answer", value, excerpt: 1, quote: "one fifth", reason: "" });

const others: [string, Partial<Deps>, string, { publish?: boolean }?][] = [
  ["the code differs", { ask: answer(1) }, "needs-approval"],
  ["the witnesses split", { ask: async (i, request) => answer(i)(i, request) }, "question"],
  ["no rule settles it", { ask: async () => ({ model: "m", status: "not-enough-information", reason: "" }) }, "gap"],
  ["an odd match", { ask: answer(-1), runTarget: async () => ({ status: "value", value: -1 }) }, "needs-approval"],
  ["publishing is off", {}, "checked", { publish: false }],
  ["no test is written", { writeTest: async () => ({ ok: false, reason: "nothing" }) }, "failed"],
  ["the test fails on the real code", { runJest: async () => ({ passed: false, assertionFailed: true, detail: "" }) }, "failed"],
  ["no planted bug is caught", { runJest: async () => ({ passed: true, assertionFailed: false, detail: "" }) }, "failed"],
];

for (const [name, replaced, status, more] of others) {
  test(`no pull request when ${name}`, async (t) => {
    const { root, run } = setup(t);
    const done = await run(replaced, more);
    assert.equal(done.status, status, done.reason);
    assert.ok(!effects(root).includes("pr created") && !effects(root).includes("merge"));
  });
}

test("with no excerpt no witness is asked", async (t) => {
  const { root, target, run } = setup(t);
  writeFileSync(join(target.dir, "RULES.md"), "# Nothing about it\n");
  assert.equal((await run()).status, "gap");
  assert.ok(!effects(root).some((line) => line.startsWith("ask")));
});

test("a gate that is UNKNOWN does not merge", async (t) => {
  const { root, run } = setup(t);
  const done = await run({ waitForGate: async () => "UNKNOWN" });
  assert.equal(done.status, "needs-approval");
  assert.match(done.reason, /UNKNOWN/);
  assert.ok(done.prUrl);
  assert.ok(!effects(root).includes("merge"));
});

test("a failed step is resumed from its checkpoint", async (t) => {
  const { root, run } = setup(t);
  const failed = await run({
    waitForGate: async () => {
      throw new Error("offline");
    },
  });
  assert.equal(failed.status, "failed");
  assert.match(failed.reason, /^gate: offline/);
  assert.equal((await run()).status, "merged");
  assert.ok(logged(root).some((line) => line.event === "resume"));
  assert.equal(effects(root).filter((line) => line === "ask 1").length, 1);
});

test("two attempts at a test, then the case fails", async (t) => {
  const { run } = setup(t);
  let calls = 0;
  const done = await run({ writeTest: async () => ({ ok: false, reason: `try ${++calls}` }) });
  assert.equal(calls, 2);
  assert.match(done.reason, /try 2/);
});

for (const hang of ["ask 2", "write_test", "pr created"]) {
  test(`a case killed at "${hang}" finishes after a restart`, { timeout: 60_000 }, async (t) => {
    const { root, target, run } = setup(t);
    writeFileSync(join(root, "target.json"), JSON.stringify(target));
    const script = fileURLToPath(new URL("./fixtures/case.ts", import.meta.url));
    const child = spawn(process.execPath, [script, root, hang], { stdio: ["ignore", "ignore", "pipe"] });
    let stderr = "";
    child.stderr.on("data", (chunk) => (stderr += chunk));
    t.after(() => child.kill("SIGKILL"));
    while (!effects(root).includes(hang)) {
      assert.equal(child.exitCode, null, stderr);
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
    const exited = new Promise((resolve) => child.once("exit", (_code, signal) => resolve(signal)));
    child.kill("SIGKILL");
    assert.equal(await exited, "SIGKILL");

    const done = await run();
    assert.equal(done.status, "merged", done.reason);
    const count = (line: string) => effects(root).filter((found) => found === line).length;
    assert.equal(count("ask 1"), 1);
    assert.equal(count("pr created"), 1);
    assert.equal(count("merge"), 1);
    if (hang === "write_test") {
      assert.deepEqual(readdirSync(join(root, "state", done.case.id)).filter((n) => n.startsWith("work-")), ["work-1", "work-2"]);
    }
  });
}

test("only an assertion failure in a jest report counts as a caught bug", async () => {
  const verdict = async (code: number, assertions: object[]) => {
    const run: Exec = async (command, args, { env }) => {
      assert.equal(command, "/usr/bin/sandbox-exec");
      assert.match(args[1]!, /\(deny network\*\)/);
      assert.deepEqual(Object.keys(env).filter((name) => !["PATH", "HOME", "TMPDIR", "LANG"].includes(name)), []);
      const report = args.find((arg) => arg.startsWith("--outputFile="))!.slice("--outputFile=".length);
      const data = { success: code === 0, numPassedTests: code === 0 ? 1 : 0, testResults: [{ assertionResults: assertions }] };
      writeFileSync(report, JSON.stringify(data));
      return { code, stdout: "", stderr: "", timedOut: false };
    };
    const { passed, assertionFailed } = await runJest("/work", "src/a.test.ts", run);
    return { passed, assertionFailed };
  };
  const failed = (message: string) => [{ status: "failed", failureMessages: [message] }];
  assert.deepEqual(await verdict(0, []), { passed: true, assertionFailed: false });
  const caught = failed("Error: \u001b[2mexpect(\u001b[22m\u001b[31mreceived\u001b[39m\u001b[2m).\u001b[22mtoBeCloseTo");
  assert.deepEqual(await verdict(1, caught), { passed: false, assertionFailed: true });
  assert.deepEqual(await verdict(1, failed("TypeError: x is not a function")), { passed: false, assertionFailed: false });
  assert.deepEqual(await verdict(1, []), { passed: false, assertionFailed: false });
});
