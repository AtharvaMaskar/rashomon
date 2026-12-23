import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { caseId } from "../src/case-id.ts";
import { format, runCase, runJest, type Deps, type Target } from "../src/case-workflow.ts";
import type { Exec } from "../src/exec.ts";
import { effects, fakes, FIXED, FN, INPUT, makeTarget, options, REAL, SOURCE } from "./fixtures/case.ts";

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
  const inOrder = (steps: string[]) => steps.flatMap((step) => [`step-start ${step}`, `step-end ${step}`]);
  const lines = logged(root).map((line) => `${line.event} ${line.step}`);
  // the three witnesses run together, after the excerpts and before the comparison
  assert.deepEqual(lines.slice(0, 4), inOrder(STEPS.slice(0, 2)));
  assert.deepEqual(lines.slice(4, 7), [1, 2, 3].map((n) => `step-start witness_${n}`));
  assert.deepEqual(lines.slice(7, 10).sort(), [1, 2, 3].map((n) => `step-end witness_${n}`));
  assert.deepEqual(lines.slice(10), inOrder(STEPS.slice(5)));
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
  ["the code differs and publishing is off", { ask: answer(1) }, "needs-approval", { publish: false }],
  ["the code differs by timing out", { ask: answer(1), runTarget: async () => ({ status: "timeout" }) }, "needs-approval"],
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

test("a gate that is UNKNOWN does not merge, and is asked for in three runs before that is final", async (t) => {
  const { root, run } = setup(t);
  let asked = 0;
  const silent: Partial<Deps> = { waitForGate: async () => (asked++, "UNKNOWN") };
  for (const n of [1, 2]) {
    const unfinished = await run(silent);
    assert.equal(unfinished.status, "failed");
    assert.match(unfinished.reason, new RegExp(`run ${n} of 3`));
  }
  const done = await run(silent);
  assert.equal(asked, 3);
  assert.equal(done.status, "needs-approval");
  assert.match(done.reason, /SonarQube gave no answer.*UNKNOWN/);
  assert.deepEqual(await run(silent), done);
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

test("the three witnesses are asked at the same time", { timeout: 10_000 }, async (t) => {
  const { root, run } = setup(t);
  const waiting: (() => void)[] = [];
  const done = await run({
    ask: async (...args) => {
      // none answers until all three have been asked
      await new Promise<void>((resolve) => {
        waiting.push(resolve);
        if (waiting.length === 3) waiting.forEach((release) => release());
      });
      return fakes(root).ask(...args);
    },
  });
  assert.equal(done.status, "merged", done.reason);
});

test("one failing witness keeps the others' answers, and only it is asked again", async (t) => {
  const { root, run } = setup(t);
  const failed = await run({
    ask: async (index, request) => {
      if (index === 1) throw new Error("offline");
      await new Promise((resolve) => setTimeout(resolve, 50));
      return fakes(root).ask(index, request);
    },
  });
  assert.match(failed.reason, /^witness_2: offline/);
  assert.equal((await run()).status, "merged");
  assert.deepEqual(effects(root).filter((line) => line.startsWith("ask")).sort(), ["ask 1", "ask 2", "ask 3"]);
});

test("a case killed when one witness of three has answered asks only the other two again", { timeout: 60_000 }, async (t) => {
  const { root, target, run } = setup(t);
  writeFileSync(join(root, "target.json"), JSON.stringify(target));
  const script = fileURLToPath(new URL("./fixtures/case.ts", import.meta.url));
  const child = spawn(process.execPath, [script, "ask 2,ask 3"], { cwd: root, stdio: ["ignore", "ignore", "pipe"] });
  let stderr = "";
  child.stderr.on("data", (chunk) => (stderr += chunk));
  t.after(() => child.kill("SIGKILL"));
  const id = caseId({ targetCommit: target.commit, fn: FN.fn, input: INPUT, field: FN.field });
  const answered = join(root, "state", id, "witness_1.json");
  while (!(existsSync(answered) && effects(root).includes("ask 2") && effects(root).includes("ask 3"))) {
    assert.equal(child.exitCode, null, stderr);
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  const exited = new Promise((resolve) => child.once("exit", (_code, signal) => resolve(signal)));
  child.kill("SIGKILL");
  assert.equal(await exited, "SIGKILL");

  assert.equal((await run()).status, "merged");
  const count = (line: string) => effects(root).filter((found) => found === line).length;
  assert.deepEqual(["ask 1", "ask 2", "ask 3", "merge"].map(count), [1, 2, 2, 1]);
});

test("the test gets the label as its first line, once, and the pull request says the same", async (t) => {
  const label = "// Expected by AI, not confirmed by a person.";
  for (const written of ["// a test\n", `${label}\n// a test\n`]) {
    const { root, run } = setup(t);
    let body = "";
    const done = await run({
      writeTest: async ({ workdir, expectedFile }) => {
        mkdirSync(join(workdir, "src"), { recursive: true });
        writeFileSync(join(workdir, expectedFile), written);
        return { ok: true, files: [expectedFile], costNote: "" };
      },
      openPrOnce: async (request) => {
        body = request.body;
        return fakes(root).openPrOnce(request);
      },
    });
    assert.equal(done.status, "merged", done.reason);
    const file = join(root, "state", done.case.id, "work-1", `src/rashomon-${done.case.id}.test.ts`);
    assert.equal(readFileSync(file, "utf8"), `${label}\n// a test\n`);
    assert.ok(body.startsWith("Expected by AI, not confirmed by a person.\n"), body);
  }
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
    const child = spawn(process.execPath, [script, hang], { cwd: root, stdio: ["ignore", "ignore", "pipe"] });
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

test("a differing result gets a fix pull request that is never merged, even when the gate is OK", async (t) => {
  const { root, run } = setup(t);
  let sent: Parameters<Deps["openPrOnce"]>[0] | undefined;
  const done = await run({
    ask: answer(1),
    openPrOnce: async (request) => {
      sent = request;
      return fakes(root).openPrOnce(request);
    },
  });
  assert.equal(done.status, "needs-approval", done.reason);
  assert.match(done.reason, /gate OK/);
  assert.ok(done.prUrl);
  assert.deepEqual(effects(root).filter((line) => /write|jest|suite|gate|merge/.test(line)), [
    "write_fix", "jest", "jest", "suite", "gate",
  ]);
  assert.equal(sent!.title, `Rashomon: possible fix for tax (${done.case.id})`);
  assert.deepEqual([...sent!.files].sort(), [`src/rashomon-${done.case.id}.test.ts`, "src/tax.ts"]);
  assert.match(sent!.body, /12345[\s\S]*"value": 2469[\s\S]*```json\n1\n```[\s\S]*```text\none fifth\n```/);
  assert.match(sent!.body, /This changes behaviour\. A person must decide\. Rashomon will not merge it\./);
  assert.equal(readFileSync(join(root, "state", done.case.id, "work-1", "src/tax.ts"), "utf8"), FIXED);
});

test("a test that fails on the original by the original error proves a fix", async (t) => {
  const { root, run } = setup(t);
  const done = await run({
    ask: answer(1),
    runTarget: async () => ({ status: "error", message: "income too large" }),
    runJest: async (workdir) => {
      const fixed = readFileSync(join(workdir, "src/tax.ts"), "utf8") === FIXED;
      return { passed: fixed, assertionFailed: false, detail: "", failures: fixed ? [] : ["Error: income too large"] };
    },
  });
  assert.ok(done.prUrl, done.reason);
  assert.ok(!effects(root).includes("merge"));
});

const badFixes: [string, Deps["runJest"], RegExp][] = [
  ["breaks the existing suite", async (workdir, file) => {
    const fixed = readFileSync(join(workdir, "src/tax.ts"), "utf8") === FIXED;
    return { passed: fixed && file !== undefined, assertionFailed: !fixed, detail: "" };
  }, /suite does not pass/],
  ["has a test that passes on the original", async () => ({ passed: true, assertionFailed: false, detail: "" }), /original source/],
  ["does not pass its own test", async () => ({ passed: false, assertionFailed: true, detail: "" }), /with the fix/],
];

for (const [name, runJestFake, reason] of badFixes) {
  test(`no pull request for a fix that ${name}`, async (t) => {
    const { root, run } = setup(t);
    const done = await run({ ask: answer(1), runJest: runJestFake });
    assert.equal(done.status, "needs-approval", done.reason);
    assert.match(done.reason, reason);
    assert.ok(!effects(root).includes("pr created") && !effects(root).includes("merge"));
  });
}

test("a pull request that commits more than the one test is never merged", async (t) => {
  const { root, run } = setup(t);
  const done = await run({
    openPrOnce: async (request) => {
      writeFileSync(join(request.workdir, "src/tax.ts"), FIXED);
      return fakes(root).openPrOnce({ ...request, files: [...request.files, "src/tax.ts"] });
    },
  });
  assert.equal(done.status, "failed");
  assert.match(done.reason, /refusing to merge/);
  assert.ok(!effects(root).includes("merge"));
});

test("a private git address is refused before any working copy is made", async (t) => {
  const { root, target, run } = setup(t);
  execFileSync("git", ["config", "user.email", "me@example.com"], { cwd: target.dir });
  const done = await run();
  assert.equal(done.status, "failed");
  assert.match(done.reason, /noreply/);
  assert.ok(!effects(root).includes("write_test") && !effects(root).includes("pr created"));
  // the id is not in a failed record's folder name alone: look at every case folder
  const cases = readdirSync(join(root, "state"));
  assert.ok(!cases.some((id) => readdirSync(join(root, "state", id)).some((name) => name.startsWith("work-"))));
});

test("given rules replace the rules file and still lose their giveaways", async (t) => {
  const { root, target } = setup(t);
  const { rulesFile, ...bare } = target;
  const rules = [
    { source: "law", heading: "Rate", text: "Tax is one fifth of income." },
    { source: "law", heading: "Example", text: "Income 12345 gives 2469." },
  ];
  const more = { ...options(root, bare), rules, deps: fakes(root) };
  const done = await runCase(more);
  assert.equal(done.status, "merged", done.reason);
  const saved = JSON.parse(readFileSync(join(root, "state", done.case.id, "excerpts.json"), "utf8"));
  assert.deepEqual(saved, [rules[0]]);
  await assert.rejects(runCase({ ...more, rules: undefined }), /rulesFile/);
});

test("the cost callback reaches both writers", async (t) => {
  for (const differs of [false, true]) {
    const { root, target } = setup(t);
    const seen: unknown[] = [];
    const cost = { source: "tirion" as const, model: "m", usd: 1 };
    const deps = fakes(root);
    await runCase({
      ...options(root, target),
      onCost: (c) => seen.push(c),
      deps: {
        ...deps,
        ...(differs ? { ask: answer(1) } : {}),
        writeTest: async (request) => (request.onCost?.(cost), deps.writeTest(request)),
        writeFix: async (request) => (request.onCost?.(cost), deps.writeFix(request)),
      },
    });
    assert.deepEqual(seen, [cost]);
  }
});

test("without a file the whole suite runs, and failure messages come back", async () => {
  const run: Exec = async (_command, args) => {
    const jest = args.findIndex((arg) => arg.endsWith("/.bin/jest"));
    assert.ok(jest > 0 && args[jest + 1] === "--json");
    const report = args.find((arg) => arg.startsWith("--outputFile="))!.slice("--outputFile=".length);
    const assertionResults = [{ status: "failed", failureMessages: ["Error: \u001b[31mboom\u001b[39m"] }];
    writeFileSync(report, JSON.stringify({ success: false, numPassedTests: 0, testResults: [{ assertionResults }] }));
    return { code: 1, stdout: "", stderr: "", timedOut: false };
  };
  assert.deepEqual((await runJest("/work", undefined, run)).failures, ["Error: boom"]);
});

test("a quote full of Markdown stays inside its fence in the pull request", async (t) => {
  const { root, target, run } = setup(t);
  const quote = "one fifth ````\n@everyone [x](y)";
  writeFileSync(join(target.dir, "RULES.md"), `# Tax\n\n## \`tax(input)\`\n\n${quote}\n`);
  let body = "";
  await run({
    ask: async () => ({ model: "m", status: "answer", value: REAL, excerpt: 1, quote, reason: "" }),
    openPrOnce: async (request) => ((body = request.body), fakes(root).openPrOnce(request)),
  });
  assert.ok(body.includes(`\`\`\`\`\`text\n${quote}\n\`\`\`\`\``), body);
});

test("a pull request with other facts is never merged; a merged one with the right facts counts", async (t) => {
  for (const [change, status] of [
    [{ baseRefName: "release" }, "failed"],
    [{ headRefOid: "b".repeat(40) }, "failed"],
    [{ files: [] }, "failed"],
    [{ state: "MERGED" }, "merged"],
  ] satisfies [object, string][]) {
    const { root, run } = setup(t);
    const viewPr: Deps["viewPr"] = async (ref) => ({ ...(await fakes(root).viewPr(ref)), ...change });
    const done = await run({ viewPr });
    assert.equal(done.status, status, done.reason);
    assert.ok(!effects(root).includes("merge"));
  }
});

test("a failed or unfinished check leaves the pull request open", async (t) => {
  for (const status of ["failed", "timeout"] as const) {
    const { root, run } = setup(t);
    const done = await run({ waitForChecks: async () => ({ status, reason: `checks ${status}` }) });
    assert.equal(done.status, "needs-approval", done.reason);
    assert.match(done.reason, new RegExp(`checks ${status}`));
    assert.ok(!effects(root).includes("merge"));
  }
});

test("without CI the whole suite must pass before merging", async (t) => {
  for (const passes of [true, false]) {
    const { root, run } = setup(t);
    const done = await run({
      waitForChecks: async () => ({ status: "none" }),
      runJest: async (workdir, file) =>
        file ? fakes(root).runJest(workdir, file) : { passed: passes, assertionFailed: false, detail: "" },
    });
    assert.equal(done.status, passes ? "merged" : "needs-approval", done.reason);
    assert.equal(effects(root).includes("merge"), passes);
    assert.ok(logged(root).some((line) => line.event === "ci-not-enabled"));
  }
});

test("the changed files are formatted before they are hashed", async (t) => {
  const { run } = setup(t);
  const done = await run({
    format: async (workdir, files) => {
      for (const file of files) writeFileSync(join(workdir, file), "// formatted\n");
    },
  });
  assert.equal(done.status, "merged", done.reason);
});

test("a planted bug that leaves this case's result alone is never given to jest", async (t) => {
  const { root, run } = setup(t);
  const done = await run({ runTarget: async () => ({ status: "value", value: REAL }) });
  assert.equal(done.status, "failed", done.reason);
  assert.match(done.reason, /no planted bug/);
  assert.equal(effects(root).filter((line) => line === "jest").length, 1);
});

test("proving stops after ten minutes", async (t) => {
  const { run } = setup(t);
  t.mock.timers.enable({ apis: ["Date"] });
  const limits: (number | undefined)[] = [];
  const done = await run({
    runJest: async (_workdir, _file, given) => {
      limits.push(given?.timeoutMs);
      t.mock.timers.tick(6 * 60_000);
      return { passed: true, assertionFailed: false, detail: "" };
    },
  });
  assert.match(done.reason, /more than 10 minutes/);
  assert.deepEqual(limits, [600_000, 240_000]);
});

/** A case folder as a killed run leaves it. */
function leftBehind(root: string, target: Target, name: string, value: unknown) {
  const id = caseId({ targetCommit: target.commit, fn: FN.fn, input: INPUT, field: FN.field });
  mkdirSync(join(root, "state", id), { recursive: true });
  writeFileSync(join(root, "state", id, `${name}.json`), JSON.stringify(value));
  return join(root, "state", id);
}

test("attempts cut off by a kill do not count, up to five of them", async (t) => {
  const again = setup(t);
  leftBehind(again.root, again.target, "attempts", { count: 2, interrupted: 1, running: true });
  assert.equal((await again.run()).status, "merged");

  const over = setup(t);
  leftBehind(over.root, over.target, "attempts", { count: 1, interrupted: 4, running: true });
  const done = await over.run();
  assert.match(done.reason, /after 5 interruptions/);
  assert.ok(!effects(over.root).includes("write_test"));
});

test("a Tirion run lost to a kill is guessed at once", async (t) => {
  const { root, target } = setup(t);
  leftBehind(root, target, "attempts", { count: 1, running: true, pid: 4321 });
  const seen: number[] = [];
  const run = () => runCase({ ...options(root, target), onCost: (c) => seen.push(c.usd), deps: fakes(root) });
  assert.equal((await run()).status, "merged");
  await run();
  assert.deepEqual(seen, [0.1]);
});

test("a running jest is noted on disk, and one left by a kill is stopped", async (t) => {
  const { root, target, run } = setup(t);
  const dir = leftBehind(root, target, "jest-pid", 4321);
  const stopped: unknown[] = [];
  let noted = "";
  const done = await run({
    stopLeftover: async (pid, _run, mark) => (stopped.push(pid, mark), true),
    runJest: async (workdir, file, limits) => {
      limits!.onSpawn!(99);
      noted = readFileSync(join(dir, "jest-pid.json"), "utf8");
      return fakes(root).runJest(workdir, file);
    },
  });
  assert.equal(done.status, "merged", done.reason);
  assert.deepEqual(stopped, [4321, join(dir, "work-")]);
  assert.equal(noted, "99");
  assert.ok(!existsSync(join(dir, "jest-pid.json")));
});

test("jest and prettier cannot write outside their place or read the home folder", async (t) => {
  const work = mkdtempSync(join(tmpdir(), "rashomon-sandbox-"));
  t.after(() => rmSync(work, { recursive: true, force: true }));
  mkdirSync(join(work, "node_modules/.bin"), { recursive: true });
  mkdirSync(join(work, ".git/hooks"), { recursive: true });
  const script = (name: string, code: string) =>
    writeFileSync(join(work, "node_modules/.bin", name), `#!/usr/bin/env node\n${code}`, { mode: 0o755 });
  const probe = `const fs = require("node:fs"); const os = require("node:os"); const path = require("node:path");
const tried = (f) => { try { f(); return "done"; } catch (e) { return e.code; } };`;
  script("jest", `${probe}
const out = process.argv.find((a) => a.startsWith("--outputFile=")).split("=")[1];
const found = [
  tried(() => fs.writeFileSync(".git/hooks/pre-commit", "x")),
  tried(() => fs.writeFileSync(path.join(process.cwd(), "step.json"), "x")),
  tried(() => fs.readdirSync(${JSON.stringify(homedir())})),
  tried(() => fs.writeFileSync(path.join(os.tmpdir(), "ok"), "x")),
  require("node:child_process").execFileSync(process.execPath, ["-e", "process.stdout.write('child')"]).toString(),
];
const failureMessages = [found.join(" ")];
fs.writeFileSync(out, JSON.stringify({ success: false, testResults: [{ assertionResults: [{ status: "failed", failureMessages }] }] }));
process.exitCode = 1;`);
  const ran = await runJest(work);
  assert.deepEqual(ran.failures, ["EPERM EPERM EPERM done child"], ran.detail);

  writeFileSync(join(work, "a.ts"), "before");
  writeFileSync(join(work, "b.ts"), "before");
  script("prettier", `${probe}
fs.writeFileSync("a.ts", "after");
if (tried(() => fs.writeFileSync("b.ts", "after")) !== "EPERM") process.exit(1);`);
  await format(work, ["a.ts"]);
  assert.equal(readFileSync(join(work, "a.ts"), "utf8"), "after");
  assert.equal(readFileSync(join(work, "b.ts"), "utf8"), "before");
});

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

test("a pull request from an earlier run is linked, not waited for or merged again", async (t) => {
  for (const code of [undefined, answer(1)]) {
    const { root, run } = setup(t);
    // as openPrOnce does when it finds one: nothing is committed
    const done = await run({
      ...(code ? { ask: code } : {}),
      openPrOnce: async () => ({ number: 7, state: "MERGED", url: "https://github.com/o/r/pull/7" }),
    });
    assert.equal(done.status, code ? "needs-approval" : "checked");
    assert.match(done.reason, /earlier run already opened a pull request: https:\/\/github\.com\/o\/r\/pull\/7/);
    assert.equal(done.prUrl, "https://github.com/o/r/pull/7");
    assert.deepEqual(effects(root).filter((line) => /gate|merge/.test(line)), []);
  }
});
