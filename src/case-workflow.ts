// Adapted from references/omega/examples/cookbook/39-crash-safe-workflow/index.mjs @ 7a8d395b (Apache-2.0)
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { stripVTControlCharacters } from "node:util";
import {
  AgentWorkflowRunner,
  OmegaRuntime,
  ProviderRegistry,
  ToolRegistry,
  defineWorkflow,
  tool,
  toolStep,
  type AgentWorkflowCheckpoint,
} from "@future-agi/omega-core";
import { caseId } from "./case-id.ts";
import { decide, isOdd } from "./compare.ts";
import { exec, type Exec } from "./exec.ts";
import { mergePr, openPrOnce, type Pr } from "./github.ts";
import { log } from "./log.ts";
import { plantBugsInFile } from "./planted-bug.ts";
import { dropGiveaways, loadExcerpts } from "./rules.ts";
import { runTarget } from "./run-target.ts";
import { waitForGate } from "./sonar.ts";
import {
  changes, fixBrief, pickEnv, stopLeftover, testBrief, testFile, writeFix, writeTest, type Cost,
} from "./tirion.ts";
import type { Case, Excerpt, Json, Outcome, RunResult, WitnessAnswer, WitnessRequest } from "./types.ts";
import { WITNESSES, createWitnesses } from "./witness.ts";

export type Target = {
  repo: string;
  projectKey: string;
  dir: string;
  modulePath: string;
  commit: string;
  rulesFile?: string;
};
export type Fn = { fn: string; signature: string; sourceFile: string; field: string };

/** `failures` holds the failed tests' messages, only when jest ran to the end and failed. */
export type JestResult = { passed: boolean; assertionFailed: boolean; detail: string; failures?: string[] };

export type Deps = {
  ask: (index: number, request: WitnessRequest) => Promise<WitnessAnswer>;
  runTarget: typeof runTarget;
  writeTest: typeof writeTest;
  writeFix: typeof writeFix;
  /** Without a file, the target's whole suite runs. */
  runJest: (workdir: string, file?: string) => Promise<JestResult>;
  openPrOnce: typeof openPrOnce;
  waitForGate: typeof waitForGate;
  mergePr: typeof mergePr;
};

export type CaseRecord = {
  case: Case;
  outcome?: Outcome;
  status: "merged" | "needs-approval" | "question" | "gap" | "failed" | "checked";
  reason: string;
  prUrl?: string;
  answers: WitnessAnswer[];
  real: RunResult | null;
};

const STEPS = [
  "run_target", "excerpts", "witness_1", "witness_2", "witness_3", "compare",
  "write_test", "prove_test", "open_pr", "gate", "merge", "record",
] as const;
type Step = (typeof STEPS)[number];

const MINUTE = 60_000;

/** Runs the given test file, or the whole suite, with the target's own jest, with the network denied. */
export async function runJest(workdir: string, file?: string, run: Exec = exec): Promise<JestResult> {
  const temp = await mkdtemp(join(tmpdir(), "rashomon-jest-"));
  try {
    const report = join(temp, "report.json");
    const ran = await run(
      "/usr/bin/sandbox-exec",
      [
        "-p", "(version 1)(allow default)(deny network*)",
        join(workdir, "node_modules/.bin/jest"), ...(file ? [file] : []),
        // --ci: a missing snapshot fails the test instead of being written
        "--json", `--outputFile=${report}`, "--coverage=false", "--watchman=false", "--ci",
      ],
      { cwd: workdir, env: pickEnv("PATH", "HOME", "TMPDIR", "LANG"), timeoutMs: (file ? 2 : 10) * MINUTE },
    );
    let passed = false;
    let failures: string[] = [];
    try {
      const data = JSON.parse(await readFile(report, "utf8"));
      passed = ran.code === 0 && data.success === true && data.numPassedTests > 0;
      // A crash, a type error or a time limit is not the test catching a wrong value.
      if (!ran.timedOut && ran.code !== 0) {
        failures = data.testResults.flatMap((suite: any) =>
          suite.assertionResults
            .filter((test: any) => test.status === "failed")
            .flatMap((test: any) => test.failureMessages.map((m: string) => stripVTControlCharacters(m))),
        );
      }
    } catch {
      // no readable report: neither a pass nor a caught bug
    }
    const assertionFailed = failures.some((m) => /\bexpect\(received\)/.test(m));
    return { passed, assertionFailed, failures, detail: (ran.timedOut ? "jest timed out" : ran.stderr).slice(-500) };
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

function realDeps(anthropicKey: string, onCost?: (cost: Cost) => void): Deps {
  let witnesses: Deps["ask"] | undefined;
  return {
    ask: (index, request) => (witnesses ??= createWitnesses({ apiKey: anthropicKey, onCost }))(index, request),
    runTarget,
    writeTest,
    writeFix,
    runJest,
    openPrOnce,
    waitForGate,
    mergePr,
  };
}

async function git(cwd: string, ...args: string[]): Promise<string> {
  const env = pickEnv("PATH", "HOME", "TMPDIR", "LANG", "XDG_CONFIG_HOME");
  const result = await exec("git", args, { cwd, env, timeoutMs: 2 * MINUTE });
  if (result.code !== 0) throw new Error(`git ${args[0]} failed: ${result.stderr.slice(0, 500)}`);
  return result.stdout.trim();
}

// Temporary file, then rename: a kill mid-write leaves the previous file intact.
function save(file: string, value: unknown): void {
  writeFileSync(`${file}.tmp`, JSON.stringify(value, null, 2));
  renameSync(`${file}.tmp`, file);
}
const load = <T>(file: string): T | undefined =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : undefined;

const hash = (file: string) => createHash("sha256").update(readFileSync(file)).digest("hex");

/** A path inside `dir`, returned relative to it. */
function inside(dir: string, path: string): string {
  const found = relative(dir, resolve(dir, path));
  if (!found || found === ".." || found.startsWith(`..${sep}`) || isAbsolute(found)) {
    throw new Error(`path is outside the target: ${path}`);
  }
  return found;
}

function check(target: Target, fn: Fn, rules?: Excerpt[]): void {
  const strings = (value: any, keys: string[]) => {
    for (const key of keys) {
      if (typeof value?.[key] !== "string" || (value[key] === "" && key !== "field")) {
        throw new Error(`${key} must be a non-empty string`);
      }
    }
  };
  strings(target, ["repo", "projectKey", "dir", "modulePath", "commit"]);
  if (rules === undefined || target.rulesFile !== undefined) strings(target, ["rulesFile"]);
  strings(fn, ["fn", "signature", "sourceFile", "field"]);
  if (!/^[\w.-]+\/[\w.-]+$/.test(target.repo)) throw new Error("repo must be owner/name");
  if (!/^[0-9a-f]{40}$/.test(target.commit)) throw new Error("commit must be a full commit hash");
  if (!/^[A-Za-z_$][\w$]*$/.test(fn.fn)) throw new Error("fn must be a function name");
}

// ponytail: one process per case at a time; nothing locks the case folder.
export async function runCase({
  target,
  fn,
  input,
  stateDir,
  logFile,
  publish = false,
  anthropicKey = "",
  sonarToken = "",
  rules,
  onCost,
  deps: replaced = {},
}: {
  target: Target;
  fn: Fn;
  input: Json;
  stateDir: string;
  logFile: string;
  publish?: boolean;
  anthropicKey?: string;
  sonarToken?: string;
  /** The written rules to use instead of the target's rulesFile. */
  rules?: Excerpt[];
  /** Called as each paid call ends. */
  onCost?: (cost: Cost) => void;
  deps?: Partial<Deps>;
}): Promise<CaseRecord> {
  check(target, fn, rules);
  const deps = { ...realDeps(anthropicKey, onCost), ...replaced };
  const targetDir = resolve(target.dir);
  const sourceFile = inside(targetDir, fn.sourceFile);
  const identity = { targetCommit: target.commit, fn: fn.fn, input, field: fn.field };
  const theCase: Case = { id: caseId(identity), ...identity };
  const id = theCase.id;
  const dir = resolve(stateDir, id);
  mkdirSync(dir, { recursive: true });
  const note = (event: string, details: object = {}) => log(logFile, { caseId: id, event, ...details });

  const at = (name: string) => join(dir, `${name}.json`);
  const finished = load<CaseRecord>(at("outcome"));
  if (finished) return finished;

  const result = <T>(step: Step) => load<T>(at(step))!;
  type Compared = { outcome: Outcome; odd: boolean };
  type Written = {
    skipped?: string;
    ok?: boolean;
    reason?: string;
    workdir: string;
    file: string;
    /** Every file Tirion changed, with its content hash. */
    hashes: Record<string, string>;
    /** For a fix: the changed source. */
    fixed?: string;
  };
  type Proof = { skipped?: string; proven?: boolean; bug?: string; reason?: string };
  type Opened = Partial<Pr> & { skipped?: string; headSha: string };
  type Gate = { skipped?: string; status?: "OK" | "ERROR" | "UNKNOWN" };
  const answers = () =>
    ([1, 2, 3] as const).map((n) => result<{ answer: WitnessAnswer }>(`witness_${n}`).answer);

  async function witness(index: number): Promise<Json> {
    const excerpts = result<Excerpt[]>("excerpts");
    if (!excerpts.length) {
      const reason = "no rule excerpt to ask about";
      return { request: null, answer: { model: WITNESSES[index]!.model, status: "not-enough-information", reason } };
    }
    // Named one by one: neither the source nor the real result may reach a witness.
    const request = { fn: fn.fn, signature: fn.signature, input, field: fn.field, excerpts };
    return { request, answer: await deps.ask(index, request) };
  }

  /** A fresh copy of the target on the case's own branch. */
  async function workCopy(workdir: string, { name, email }: { name: string; email: string }): Promise<void> {
    rmSync(workdir, { recursive: true, force: true });
    await git(dir, "clone", "--local", "--no-checkout", targetDir, workdir);
    await git(workdir, "remote", "set-url", "origin", `https://github.com/${target.repo}.git`);
    await git(workdir, "checkout", "-b", `rashomon/${id}`, target.commit);
    await git(workdir, "config", "user.name", name);
    await git(workdir, "config", "user.email", email);
    const copied = await exec("cp", ["-Rc", join(targetDir, "node_modules"), join(workdir, "node_modules")], {
      cwd: dir,
      env: pickEnv("PATH"),
      timeoutMs: 5 * MINUTE,
    });
    if (copied.code !== 0) throw new Error(`copying node_modules failed: ${copied.stderr.slice(0, 500)}`);
  }

  async function write(): Promise<Json> {
    const { outcome, odd } = result<Compared>("compare");
    const fix = outcome === "differs" && result<RunResult>("run_target").status !== "timeout";
    if (!fix && outcome !== "match") return { skipped: "the outcome is not a match" };
    if (!fix && odd) return { skipped: "the result is odd and needs a person" };
    if (!publish) return { skipped: "publishing is off" };

    // Checked before any attempt, so the case can be run again once the address is set.
    const identity = {
      name: await git(targetDir, "config", "user.name"),
      email: await git(targetDir, "config", "user.email"),
    };
    if (!identity.email.endsWith("@users.noreply.github.com")) {
      throw new Error("the target's user.email must end in @users.noreply.github.com, so no private address is published");
    }

    const attempts = at("attempts");
    const state = load<{ count: number; pid?: number; reason?: string }>(attempts) ?? { count: 0 };
    if (state.pid) await stopLeftover(state.pid);
    const agreed = answers().flatMap((a) => (a.status === "answer" ? [a] : []));
    const file = testFile(id);

    while (state.count < 2) {
      state.count++;
      delete state.pid;
      save(attempts, state);
      const workdir = join(dir, `work-${state.count}`);
      try {
        await workCopy(workdir, identity);
        const quotes = agreed.map((a) => a.quote);
        const options = {
          workdir,
          expectedFile: file,
          timeoutMs: 15 * MINUTE,
          onCost,
          onSpawn: (pid: number) => {
            state.pid = pid;
            save(attempts, state);
          },
        };
        const written = fix
          ? await deps.writeFix({ ...options, sourceFile, brief: fixBrief(theCase, agreed[0]!.value, quotes, sourceFile) })
          : await deps.writeTest({ ...options, brief: testBrief(theCase, agreed[0]!.value, quotes) });
        if (written.ok) {
          const files = fix ? [sourceFile, file] : [file];
          const hashes = Object.fromEntries(files.map((path) => [path, hash(join(workdir, path))]));
          const done: { [key: string]: Json } = { ok: true, workdir, file, hashes };
          if (fix) done.fixed = readFileSync(join(workdir, sourceFile), "utf8");
          return done;
        }
        state.reason = written.reason;
      } catch (error) {
        state.reason = error instanceof Error ? error.message : String(error);
      }
      save(attempts, state);
      note("write-attempt-failed", { attempt: state.count, reason: state.reason });
    }
    return { ok: false, reason: `no test after 2 attempts: ${state.reason ?? "interrupted"}` };
  }

  async function prove(): Promise<Json> {
    const written = result<Written>("write_test");
    if (!written.ok) return { skipped: "no test was written" };
    const { workdir, file, fixed } = written;
    const path = join(workdir, sourceFile);
    // a restart may have left a planted bug, or the original source, behind
    if (fixed === undefined) await git(workdir, "checkout", "--", sourceFile);
    else writeFileSync(path, fixed);
    // The test runs as code: it must not have rewritten itself or anything else before it is published.
    const untouched = async () => {
      const changed = await changes(workdir, exec);
      return (
        changed.length === Object.keys(written.hashes).length &&
        changed.every(
          (c) => Object.hasOwn(written.hashes, c.path) && existsSync(join(workdir, c.path)) &&
            hash(join(workdir, c.path)) === written.hashes[c.path],
        )
      );
    };
    const tampered = { proven: false, reason: "running the test changed the working copy" };
    if (!(await untouched())) return tampered;

    if (fixed !== undefined) {
      const proof = await proveFix(workdir, file, fixed);
      return (await untouched()) ? proof : tampered;
    }

    const real = await deps.runJest(workdir, file);
    if (!real.passed) return { proven: false, reason: `the test does not pass on the real code: ${real.detail}` };

    const original = readFileSync(path, "utf8");
    let caught: string | undefined;
    for (const bug of plantBugsInFile(original, fn.fn)) {
      writeFileSync(path, bug.source);
      try {
        if ((await deps.runJest(workdir, file)).assertionFailed) caught = bug.label;
      } finally {
        writeFileSync(path, original);
      }
      if (caught) break;
    }
    if (!(await untouched())) return tampered;
    return caught ? { proven: true, bug: caught } : { proven: false, reason: "no planted bug made the test fail" };
  }

  /** The test must catch the original code, pass with the fix, and the whole suite must still pass. */
  async function proveFix(workdir: string, file: string, fixed: string): Promise<{ proven: boolean; reason?: string }> {
    const real = result<RunResult>("run_target");
    await git(workdir, "checkout", "--", sourceFile);
    let before: JestResult;
    try {
      before = await deps.runJest(workdir, file);
    } finally {
      writeFileSync(join(workdir, sourceFile), fixed);
    }
    const sameError =
      real.status === "error" && real.message !== "" && before.failures?.some((m) => m.includes(real.message));
    if (!before.assertionFailed && !sameError) {
      return { proven: false, reason: "the test does not fail on the original source" };
    }
    const after = await deps.runJest(workdir, file);
    if (!after.passed) return { proven: false, reason: `the test does not pass with the fix: ${after.detail}` };
    const suite = await deps.runJest(workdir);
    if (!suite.passed) return { proven: false, reason: `the test suite does not pass with the fix: ${suite.detail}` };
    return { proven: true };
  }

  async function open(): Promise<Json> {
    const proof = result<Proof>("prove_test");
    if (!publish) return { skipped: "publishing is off" };
    if (!proof.proven) return { skipped: "the test is not proven" };
    const { workdir, hashes, fixed } = result<Written>("write_test");
    const fix = fixed !== undefined;
    const agreed = answers().flatMap((a) => (a.status === "answer" ? [a] : []));
    // JSON escapes newlines, so no value can close its fence
    const fence = (value: unknown) => ["```json", JSON.stringify(value, null, 2), "```"];
    const body = [
      `Input of \`${fn.fn}\`:`,
      ...fence(input),
      ...(fix ? ["What the code returned:", ...fence(result<RunResult>("run_target"))] : []),
      `Agreed value of \`${fn.field || "the whole result"}\`: \`${JSON.stringify(agreed[0]!.value)}\``,
      "",
      ...agreed.map((a) => `- ${a.model}: "${a.quote.replace(/\s+/g, " ")}"`),
      "",
      ...(fix
        ? ["This changes behaviour. A person must decide. Rashomon will not merge it."]
        : [
            `Planted bug that the test caught: \`${proof.bug}\``,
            "",
            "The witnesses agreed and the code matches. That is a clue, not proof.",
          ]),
      "",
      "🤖 Written by Tirion, run by Rashomon on Omega",
    ].join("\n");
    const pr = await deps.openPrOnce({
      repo: target.repo,
      allowedRepo: target.repo,
      workdir,
      branch: `rashomon/${id}`,
      title: fix ? `Rashomon: possible fix for ${fn.fn} (${id})` : `Rashomon: test ${fn.fn} (${id})`,
      body,
      files: Object.keys(hashes),
    });
    return { ...pr, headSha: await git(workdir, "rev-parse", "HEAD") };
  }

  async function gate(): Promise<Json> {
    const pr = result<Opened>("open_pr");
    if (!pr.number) return { skipped: "there is no pull request" };
    const status = await deps.waitForGate({
      projectKey: target.projectKey,
      pullRequest: pr.number,
      token: sonarToken,
      headSha: pr.headSha,
      timeoutMs: 15 * MINUTE,
    });
    return { status };
  }

  async function merge(): Promise<Json> {
    const { outcome } = result<Compared>("compare");
    if (outcome === "differs") return { skipped: "a fix changes behaviour and is never merged" };
    if (!publish) return { skipped: "publishing is off" };
    if (result<Gate>("gate").status !== "OK") return { skipped: "SonarQube did not pass the pull request" };
    const pr = result<Opened>("open_pr");
    // Read from git, not from a step file: only a matching case that adds its one test may be merged.
    const { workdir } = result<Written>("write_test");
    const committed = await git(workdir, "diff", "--name-status", "--no-renames", target.commit, pr.headSha);
    if (outcome !== "match" || committed !== `A\t${testFile(id)}`) {
      throw new Error(`refusing to merge a ${outcome} case that commits: ${committed.slice(0, 500)}`);
    }
    await deps.mergePr({ repo: target.repo, allowedRepo: target.repo, number: pr.number!, headSha: pr.headSha });
    return { merged: true };
  }

  function verdict(): Pick<CaseRecord, "status" | "reason"> {
    const { outcome, odd } = result<Compared>("compare");
    if (outcome === "differs") return { status: "needs-approval", reason: fixVerdict() };
    if (outcome === "split") return { status: "question", reason: "the witnesses disagree" };
    if (outcome === "no-rule") return { status: "gap", reason: "the written rules do not settle the value" };
    if (odd) return { status: "needs-approval", reason: "the code matches, but the result is odd and needs a person" };
    const written = result<Written>("write_test");
    if (written.skipped) return { status: "checked", reason: written.skipped };
    if (!written.ok) return { status: "failed", reason: written.reason! };
    const proof = result<Proof>("prove_test");
    if (!proof.proven) return { status: "failed", reason: proof.reason! };
    const pr = result<Opened>("open_pr");
    if (pr.skipped) return { status: "checked", reason: pr.skipped };
    const sonar = result<Gate>("gate").status;
    if (sonar !== "OK") return { status: "needs-approval", reason: `the pull request is left open: SonarQube gate ${sonar}` };
    if (!result<{ merged?: boolean }>("merge").merged) return { status: "checked", reason: "publishing is off" };
    return { status: "merged", reason: "the proven test passed SonarQube and was merged" };
  }

  function fixVerdict(): string {
    const differs = "the code differs from what the witnesses agreed";
    const written = result<Written>("write_test");
    if (written.skipped) return differs;
    if (!written.ok) return `${differs}; no fix: ${written.reason}`;
    const proof = result<Proof>("prove_test");
    if (!proof.proven) return `${differs}; no fix: ${proof.reason}`;
    if (result<Opened>("open_pr").skipped) return differs;
    return `${differs}; a person must decide on the possible fix (SonarQube gate ${result<Gate>("gate").status})`;
  }

  async function record(): Promise<Json> {
    const prUrl = result<Opened>("open_pr").url;
    const final: CaseRecord = {
      case: theCase,
      outcome: result<Compared>("compare").outcome,
      ...verdict(),
      ...(prUrl ? { prUrl } : {}),
      answers: answers(),
      real: result<RunResult>("run_target"),
    };
    save(at("outcome"), final);
    return final as unknown as Json;
  }

  const bodies: Record<Step, () => Promise<Json>> = {
    run_target: async () =>
      deps.runTarget({ modulePath: resolve(targetDir, target.modulePath), fn: fn.fn, input }),
    excerpts: async () => {
      // check() made sure there is a rulesFile when no rules were given
      const all = rules ?? loadExcerpts(readFileSync(resolve(targetDir, target.rulesFile!), "utf8"), target.rulesFile!, fn.fn);
      return dropGiveaways(all, input, result<RunResult>("run_target"), fn.field);
    },
    witness_1: () => witness(0),
    witness_2: () => witness(1),
    witness_3: () => witness(2),
    compare: async () => {
      const real = result<RunResult>("run_target");
      return { outcome: decide(answers(), real, fn.field), odd: isOdd(real, fn.field) };
    },
    write_test: write,
    prove_test: prove,
    open_pr: open,
    gate,
    merge,
    record,
  };

  // The runner masks a tool's error, so it is kept here.
  let failure = "";
  const tools = new ToolRegistry();
  for (const name of STEPS) {
    tools.register(
      tool({
        name,
        description: `Rashomon case step ${name}`,
        execute: async () => {
          note("step-start", { step: name });
          try {
            let value = load<Json>(at(name));
            const saved = value !== undefined;
            if (value === undefined) {
              value = await bodies[name]();
              save(at(name), value);
            }
            note("step-end", { step: name, ok: true, saved });
            return value;
          } catch (error) {
            failure = `${name}: ${error instanceof Error ? error.message : String(error)}`;
            note("step-end", { step: name, ok: false, reason: failure });
            throw error;
          }
        },
      }),
    );
  }

  const { workflow } = defineWorkflow({
    id: "rashomon-case",
    name: "Rashomon case",
    steps: STEPS.map((name) => toolStep(name, name)),
  });
  const runner = new AgentWorkflowRunner({
    runtime: new OmegaRuntime({ tools, providers: new ProviderRegistry() }),
    // the step files are the durable memory; Omega's tool journal would refuse to repeat an interrupted step
    journal: false,
    superstepBudget: "per-invocation",
    onEvent: (event) => {
      if (event.kind === "workflow.checkpointed") save(at("checkpoint"), event.checkpoint);
    },
  });

  const checkpoint = load<AgentWorkflowCheckpoint>(at("checkpoint"));
  if (checkpoint) note("resume", { phase: checkpoint.phase, next: checkpoint.nextNodeIds });
  const run = checkpoint
    ? await runner.resume(workflow, { input: checkpoint.state.input }, { checkpoint })
    : await runner.run(workflow, { input: { caseId: id } });

  const done = load<CaseRecord>(at("outcome"));
  if (run.status === "succeeded" && done) return done;
  // Not written to outcome.json: the next run resumes from the failed checkpoint.
  return { case: theCase, status: "failed", reason: failure || `workflow ${run.status}`, answers: [], real: null };
}
