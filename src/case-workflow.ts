// Adapted from references/omega/examples/cookbook/39-crash-safe-workflow/index.mjs @ 7a8d395b (Apache-2.0)
import { createHash } from "node:crypto";
import { existsSync, lstatSync, mkdirSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir, userInfo } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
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
import { decide, isOdd, pick, same } from "./compare.ts";
import { exec, type Exec } from "./exec.ts";
import { checkPr, mergePr, openPrOnce, viewPr, waitForChecks, type Pr } from "./github.ts";
import { log } from "./log.ts";
import { buildMutant, plantBugsInFile } from "./planted-bug.ts";
import { dropGiveaways, loadExcerpts } from "./rules.ts";
import { runTarget } from "./run-target.ts";
import { waitForGate } from "./sonar.ts";
import {
  changes, fixBrief, GIT_SAFE, LABEL, pickEnv, stopLeftover, testBrief, testFile, writeFix, writeTest, type Cost,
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

export type JestLimits = { timeoutMs?: number; onSpawn?: (pid: number) => void };

export type Deps = {
  ask: (index: number, request: WitnessRequest) => Promise<WitnessAnswer>;
  runTarget: typeof runTarget;
  writeTest: typeof writeTest;
  writeFix: typeof writeFix;
  /** Without a file, the target's whole suite runs. */
  runJest: (workdir: string, file?: string, limits?: JestLimits) => Promise<JestResult>;
  format: (workdir: string, files: string[]) => Promise<void>;
  /** Returns the module path to run for a planted bug. */
  buildMutant: typeof buildMutant;
  stopLeftover: typeof stopLeftover;
  openPrOnce: typeof openPrOnce;
  waitForGate: typeof waitForGate;
  viewPr: typeof viewPr;
  waitForChecks: typeof waitForChecks;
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

/** Inside the work copy, only while a planted bug is tried. */
const BUILT = ".rashomon-built";

function realPath(path: string): string {
  try {
    return realpathSync.native(path);
  } catch {
    return resolve(path);
  }
}

/**
 * Runs a tool of the target under sandbox-exec (macOS only): no network, no Mach services, writes only in `temp` and
 * the `writable` files, and of the home folder only the work copy and Node's installation folder are readable.
 */
export function sandboxed(
  run: Exec,
  { workdir, temp, writable = [], writeWork = false, command, timeoutMs, onSpawn }: {
    workdir: string;
    temp: string;
    writable?: string[];
    /** A build writes anywhere in the work copy, except its .git. */
    writeWork?: boolean;
    command: string[];
    timeoutMs: number;
    onSpawn?: (pid: number) => void;
  },
) {
  const home = realPath(userInfo().homedir);
  const node = realPath(process.execPath);
  const install = dirname(dirname(node));
  const params: Record<string, string> = {
    HOME: home,
    WORK: realPath(workdir),
    TEMP: realPath(temp),
    // never open up the whole home folder
    NODE: `${home}${sep}`.startsWith(join(install, sep)) ? node : install,
  };
  writable.forEach((file, i) => (params[`FILE${i}`] = join(params.WORK!, file)));
  let files = writable.map((_file, i) => ` (literal (param "FILE${i}"))`).join("");
  if (writeWork) {
    params.GIT = join(params.WORK!, ".git");
    files += ' (subpath (param "WORK"))';
  }
  // Later rules win. Metadata stays readable because Node stats every parent folder to resolve a path.
  const profile = `(version 1)
(allow default)
(deny network*)
(deny mach-lookup)
(deny signal)
(allow signal (target same-sandbox))
(deny file-write*)
(allow file-write* (subpath (param "TEMP")) (literal "/dev/null")${files})
${writeWork ? '(deny file-write* (subpath (param "GIT")))' : ""}
(deny file-read* (subpath (param "HOME")))
(allow file-read-metadata)
(allow file-read* (subpath (param "WORK")) (subpath (param "TEMP")) (subpath (param "NODE")))`;
  const defines = Object.entries(params).flatMap(([key, value]) => ["-D", `${key}=${value}`]);
  // the tools start with `env node`: that must be this Node, the one the profile lets them read
  const PATH = `${dirname(node)}:${process.env.PATH ?? ""}`;
  const env = { ...pickEnv("LANG"), PATH, HOME: temp, TMPDIR: temp };
  return run("/usr/bin/sandbox-exec", ["-p", profile, ...defines, ...command], { cwd: workdir, env, timeoutMs, onSpawn });
}

/** Runs the target's own prettier, if it has one, on the given files. */
export async function format(workdir: string, files: string[], run: Exec = exec): Promise<void> {
  const prettier = join(workdir, "node_modules/.bin/prettier");
  if (!existsSync(prettier)) return;
  const temp = await mkdtemp(join(tmpdir(), "rashomon-format-"));
  try {
    const command = [prettier, "--write", "--", ...files];
    const ran = await sandboxed(run, { workdir, temp, writable: files, command, timeoutMs: 2 * MINUTE });
    if (ran.code !== 0) throw new Error(`prettier failed: ${ran.stderr.slice(0, 500)}`);
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

/** Runs the given test file, or the whole suite, with the target's own jest, sandboxed. */
export async function runJest(
  workdir: string,
  file?: string,
  run: Exec = exec,
  { timeoutMs = Infinity, onSpawn }: JestLimits = {},
): Promise<JestResult> {
  const temp = await mkdtemp(join(tmpdir(), "rashomon-jest-"));
  try {
    const report = join(temp, "report.json");
    const command = [
      join(workdir, "node_modules/.bin/jest"), ...(file ? [file] : []),
      // --ci: a missing snapshot fails the test instead of being written
      "--json", `--outputFile=${join(realPath(temp), "report.json")}`, "--coverage=false", "--watchman=false", "--ci",
      `--cacheDirectory=${join(realPath(temp), "cache")}`,
    ];
    const limit = Math.min(timeoutMs, (file ? 2 : 10) * MINUTE);
    const ran = await sandboxed(run, { workdir, temp, command, timeoutMs: limit, onSpawn });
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
    runJest: (workdir, file, limits) => runJest(workdir, file, exec, limits),
    format,
    buildMutant,
    stopLeftover,
    openPrOnce,
    waitForGate,
    viewPr,
    waitForChecks,
    mergePr,
  };
}

async function git(cwd: string, ...args: string[]): Promise<string> {
  const env = pickEnv("PATH", "HOME", "TMPDIR", "LANG", "XDG_CONFIG_HOME");
  const result = await exec("git", [...GIT_SAFE, ...args], { cwd, env, timeoutMs: 2 * MINUTE });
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

/** Puts the label on the first line of the test Tirion wrote, unless it is there. */
function label(file: string): void {
  // writing through a link would reach outside the work copy
  if (!lstatSync(file).isFile()) throw new Error("the test is not an ordinary file");
  const text = readFileSync(file, "utf8");
  if (text.split("\n", 1)[0]!.trimEnd() !== LABEL) writeFileSync(file, `${LABEL}\n${text}`);
}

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

  // a jest run left over from before a kill
  const jestPid = at("jest-pid");
  const leftover = load<number>(jestPid);
  if (leftover !== undefined) {
    await deps.stopLeftover(leftover, exec, join(dir, "work-"));
    rmSync(jestPid);
  }
  /** Jest with its process group on disk while it runs. */
  async function jest(workdir: string, file?: string, timeoutMs?: number): Promise<JestResult> {
    const limits = { timeoutMs, onSpawn: (pid: number) => save(jestPid, pid) };
    try {
      return await deps.runJest(workdir, file, limits);
    } finally {
      rmSync(jestPid, { force: true });
    }
  }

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
    type Attempts = { count: number; interrupted?: number; running?: boolean; pid?: number; reason?: string };
    const state = load<Attempts>(attempts) ?? { count: 0 };
    if (state.pid) await deps.stopLeftover(state.pid);
    // an attempt cut off by a kill did not fail: it is counted apart
    if (state.running) {
      // a pid still on file: Tirion was running and its cost was never reported
      // ponytail: a guess, and none for a case the night gives up without running it again
      if (state.pid) onCost?.({ source: "tirion", model: "unknown", usd: 0.1 });
      delete state.pid;
      state.count--;
      state.interrupted = (state.interrupted ?? 0) + 1;
      state.running = false;
      save(attempts, state);
    }
    const agreed = answers().flatMap((a) => (a.status === "answer" ? [a] : []));
    const file = testFile(id);

    while (state.count < 2 && (state.interrupted ?? 0) < 5) {
      state.count++;
      state.running = true;
      delete state.pid;
      save(attempts, state);
      const workdir = join(dir, `work-${state.count + (state.interrupted ?? 0)}`);
      try {
        await workCopy(workdir, identity);
        const quotes = agreed.map((a) => a.quote);
        const options = {
          workdir,
          expectedFile: file,
          timeoutMs: 15 * MINUTE,
          onCost: (cost: Cost) => {
            onCost?.(cost);
            delete state.pid;
            save(attempts, state);
          },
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
          label(join(workdir, file));
          // before hashing: the target's CI checks the formatting
          await deps.format(workdir, files);
          const hashes = Object.fromEntries(files.map((path) => [path, hash(join(workdir, path))]));
          const done: { [key: string]: Json } = { ok: true, workdir, file, hashes };
          if (fix) done.fixed = readFileSync(join(workdir, sourceFile), "utf8");
          return done;
        }
        state.reason = written.reason;
      } catch (error) {
        state.reason = error instanceof Error ? error.message : String(error);
      }
      state.running = false;
      save(attempts, state);
      note("write-attempt-failed", { attempt: state.count, reason: state.reason });
    }
    const tried = state.count < 2 ? `${state.interrupted} interruptions` : "2 attempts";
    return { ok: false, reason: `no test after ${tried}: ${state.reason ?? "interrupted"}` };
  }

  async function prove(): Promise<Json> {
    const deadline = Date.now() + 10 * MINUTE;
    const outOfTime = new Error("proving took more than 10 minutes");
    const timed = async (workdir: string, file?: string) => {
      const left = deadline - Date.now();
      if (left <= 0) throw outOfTime;
      const ran = await jest(workdir, file, left);
      if (Date.now() >= deadline) throw outOfTime;
      return ran;
    };
    try {
      return await proveWithin(timed);
    } catch (error) {
      if (error !== outOfTime) throw error;
      return { proven: false, reason: outOfTime.message };
    }
  }

  async function proveWithin(timed: (workdir: string, file?: string) => Promise<JestResult>): Promise<Json> {
    const written = result<Written>("write_test");
    if (!written.ok) return { skipped: "no test was written" };
    const { workdir, file, fixed } = written;
    const path = join(workdir, sourceFile);
    // a restart may have left a planted bug, or the original source, behind
    if (fixed === undefined) await git(workdir, "checkout", "--", sourceFile);
    else writeFileSync(path, fixed);
    const built = join(workdir, BUILT);
    rmSync(built, { recursive: true, force: true });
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
      const proof = await proveFix(timed, workdir, file, fixed);
      return (await untouched()) ? proof : tampered;
    }

    const real = await timed(workdir, file);
    if (!real.passed) return { proven: false, reason: `the test does not pass on the real code: ${real.detail}` };

    const original = readFileSync(path, "utf8");
    const ran = result<RunResult>("run_target");
    const expected = ran.status === "value" ? pick(ran.value, fn.field) : undefined;
    /** Whether the library, rebuilt with this source, gives another value for the case. */
    const changesResult = async (source: string) => {
      try {
        const mutant = { targetDir, modulePath: target.modulePath, sourceFile, source, into: built };
        const got = await deps.runTarget({ modulePath: deps.buildMutant(mutant), fn: fn.fn, input });
        const value = got.status === "value" ? pick(got.value, fn.field) : undefined;
        return value === undefined || expected === undefined || !same(value, expected);
      } finally {
        rmSync(built, { recursive: true, force: true });
      }
    };
    if (await changesResult(original)) {
      return { proven: false, reason: "the rebuilt source does not give the library's result, so no bug can be judged" };
    }
    let caught: string | undefined;
    for (const bug of plantBugsInFile(original, fn.fn)) {
      // a bug that leaves this case's result alone says nothing about the test
      if (!(await changesResult(bug.source))) continue;
      writeFileSync(path, bug.source);
      try {
        if ((await timed(workdir, file)).assertionFailed) caught = bug.label;
      } finally {
        writeFileSync(path, original);
      }
      if (caught) break;
    }
    if (!(await untouched())) return tampered;
    return caught ? { proven: true, bug: caught } : { proven: false, reason: "no planted bug made the test fail" };
  }

  /** The test must catch the original code, pass with the fix, and the whole suite must still pass. */
  async function proveFix(
    timed: (workdir: string, file?: string) => Promise<JestResult>,
    workdir: string,
    file: string,
    fixed: string,
  ): Promise<{ proven: boolean; reason?: string }> {
    const real = result<RunResult>("run_target");
    await git(workdir, "checkout", "--", sourceFile);
    let before: JestResult;
    try {
      before = await timed(workdir, file);
    } finally {
      writeFileSync(join(workdir, sourceFile), fixed);
    }
    const sameError =
      real.status === "error" && real.message !== "" && before.failures?.some((m) => m.includes(real.message));
    if (!before.assertionFailed && !sameError) {
      return { proven: false, reason: "the test does not fail on the original source" };
    }
    const after = await timed(workdir, file);
    if (!after.passed) return { proven: false, reason: `the test does not pass with the fix: ${after.detail}` };
    const suite = await timed(workdir);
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
    // the fence is longer than any run of backticks inside, so nothing quoted is read as Markdown
    const fence = (text: string, language = "text") => {
      const ticks = "`".repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map((run) => run[0].length + 1)));
      return [`${ticks}${language}`, text, ticks];
    };
    const json = (value: unknown) => fence(JSON.stringify(value, null, 2), "json");
    const body = [
      // the test's first line, without its comment marks
      LABEL.slice(3),
      "",
      `Input of \`${fn.fn}\`:`,
      ...json(input),
      ...(fix ? ["What the code returned:", ...json(result<RunResult>("run_target"))] : []),
      `Agreed value of \`${fn.field || "the whole result"}\`:`,
      ...json(agreed[0]!.value),
      ...agreed.flatMap((a) => {
        const from = result<Excerpt[]>("excerpts")[a.excerpt - 1];
        return [`${a.model} quoted:`, ...fence(a.quote), ...(from ? ["From:", ...fence(`${from.source}, ${from.heading}`)] : [])];
      }),
      "",
      ...(fix
        ? ["This changes behaviour. A person must decide. Rashomon will not merge it."]
        : [
            "Planted bug that the test caught:",
            ...fence(proof.bug!),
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
    const headSha = await git(workdir, "rev-parse", "HEAD");
    // Nothing was committed here, so the pull request is another run's. Its commit is not ours to wait for or merge.
    if (headSha === target.commit) return { url: pr.url, skipped: `an earlier run already opened a pull request: ${pr.url}` };
    return { ...pr, headSha };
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
    if (status === "UNKNOWN") {
      // thrown, the step stays unfinished and a later run asks again; the third silence is final
      const runs = (load<number>(at("gate-unknown")) ?? 0) + 1;
      save(at("gate-unknown"), runs);
      if (runs < 3) throw new Error(`SonarQube gave no answer (run ${runs} of 3); run the case again`);
    }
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
    const ref = { repo: target.repo, allowedRepo: target.repo, number: pr.number! };
    const state = async () => checkPr(await deps.viewPr(ref), testFile(id), pr.headSha);
    if ((await state()) === "MERGED") return { merged: true };
    const ci = await deps.waitForChecks(ref);
    if (ci.status === "failed" || ci.status === "timeout") return { merged: false, reason: ci.reason };
    if (ci.status === "none") {
      note("ci-not-enabled");
      const suite = await jest(workdir);
      if (!suite.passed) {
        return { merged: false, reason: `no CI ran and the test suite does not pass locally: ${suite.detail}` };
      }
    }
    // read again right before merging: the checks may have taken minutes
    if ((await state()) !== "MERGED") await deps.mergePr({ ...ref, headSha: pr.headSha });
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
    if (sonar !== "OK") {
      const gave = sonar === "UNKNOWN" ? "SonarQube gave no answer (gate UNKNOWN)" : `SonarQube gate ${sonar}`;
      return { status: "needs-approval", reason: `the pull request is left open: ${gave}` };
    }
    const merge = result<{ merged?: boolean; reason?: string }>("merge");
    if (merge.reason) return { status: "needs-approval", reason: `the pull request is left open: ${merge.reason}` };
    if (!merge.merged) return { status: "checked", reason: "publishing is off" };
    return { status: "merged", reason: "the proven test passed SonarQube and was merged" };
  }

  function fixVerdict(): string {
    const differs = "the code differs from what the witnesses agreed";
    const written = result<Written>("write_test");
    if (written.skipped) return differs;
    if (!written.ok) return `${differs}; no fix: ${written.reason}`;
    const proof = result<Proof>("prove_test");
    if (!proof.proven) return `${differs}; no fix: ${proof.reason}`;
    const { url, skipped } = result<Opened>("open_pr");
    if (skipped) return url ? `${differs}; ${skipped}` : differs;
    const sonar = result<Gate>("gate").status;
    const gave = sonar === "UNKNOWN" ? "SonarQube gave no answer" : `SonarQube gate ${sonar}`;
    return `${differs}; a person must decide on the possible fix (${gave})`;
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

  // The steps run in order, except that the three witnesses run at the same time and compare waits for all of them.
  const witnesses: Step[] = ["witness_1", "witness_2", "witness_3"];
  const chain = STEPS.filter((name) => !witnesses.includes(name));
  const edges = chain.slice(1).flatMap((target, i) => {
    const source = chain[i]!;
    const pairs: [Step, Step][] = source === "excerpts"
      ? witnesses.flatMap((w): [Step, Step][] => [[source, w], [w, target]])
      : [[source, target]];
    return pairs.map(([from, to]) => ({ id: `${from}-${to}`, source: from, target: to }));
  });
  const { workflow } = defineWorkflow({
    id: "rashomon-case",
    name: "Rashomon case",
    steps: STEPS.map((name) => toolStep(name, name)),
    edges,
  });
  const runner = new AgentWorkflowRunner({
    runtime: new OmegaRuntime({ tools, providers: new ProviderRegistry() }),
    // the step files are the durable memory; Omega's tool journal would refuse to repeat an interrupted step
    journal: false,
    superstepBudget: "per-invocation",
    onEvent: (event) => {
      if (event.kind === "workflow.checkpointed") save(at("checkpoint-2"), event.checkpoint);
    },
  });

  // "-2": a checkpoint of the earlier, unbranched graph is ignored; the step files still spare every finished step.
  const checkpoint = load<AgentWorkflowCheckpoint>(at("checkpoint-2"));
  if (checkpoint) note("resume", { phase: checkpoint.phase, next: checkpoint.nextNodeIds });
  const run = checkpoint
    ? await runner.resume(workflow, { input: checkpoint.state.input }, { checkpoint })
    : await runner.run(workflow, { input: { caseId: id } });

  const done = load<CaseRecord>(at("outcome"));
  if (run.status === "succeeded" && done) return done;
  // Not written to outcome.json: the next run resumes from the failed checkpoint.
  return { case: theCase, status: "failed", reason: failure || `workflow ${run.status}`, answers: [], real: null };
}
