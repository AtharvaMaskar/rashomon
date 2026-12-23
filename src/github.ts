import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { exec, type Exec } from "./exec.ts";
import { loadRun } from "./runs.ts";
import { changes, GIT_SAFE, pickEnv } from "./tirion.ts";

export type Pr = { number: number; state: string; url: string };
type Guard = { allowedRepo: string; run?: Exec };

function checkRepo(repo: string, allowedRepo: string): void {
  if (repo !== allowedRepo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("repository is not allowed");
}

let token = "";
/** A token that reaches only the repositories in use; "" leaves the computer's own login. */
export const useGithubToken = (value: string): void => void (token = value);

// empty first: no helper from any configuration file is asked or told
const CREDENTIAL = ["-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential"];

async function call(run: Exec, command: "git" | "gh", args: string[], cwd: string) {
  const env = pickEnv("PATH", "HOME", "TMPDIR", "LANG", "XDG_CONFIG_HOME", "SSH_AUTH_SOCK", "GH_CONFIG_DIR", "GH_TOKEN", "GITHUB_TOKEN");
  // only gh and the push talk to GitHub; no other child gets the token
  const keyed = token !== "" && (command === "gh" || args[0] === "push");
  if (token) {
    delete env.GH_TOKEN;
    delete env.GITHUB_TOKEN;
  }
  if (keyed) Object.assign(env, { GH_TOKEN: token, GIT_TERMINAL_PROMPT: "0" });
  const full = command === "git" ? [...GIT_SAFE, ...(keyed ? CREDENTIAL : []), ...args] : args;
  const result = await run(command, full, { cwd, env, timeoutMs: 120_000 });
  const hidden = (text: string) => (token ? text.replaceAll(token, "[key]") : text);
  return { ...result, stdout: hidden(result.stdout), stderr: hidden(result.stderr) };
}

async function must(run: Exec, command: "git" | "gh", args: string[], cwd: string): Promise<string> {
  const result = await call(run, command, args, cwd);
  if (result.code !== 0) throw new Error(`${command} ${args.join(" ").slice(0, 80)} failed: ${result.stderr.slice(0, 500)}`);
  return result.stdout;
}

/** The pull request for this head branch in any state; an open one wins over older closed ones. */
export async function findPr(repo: string, branch: string, { allowedRepo, run = exec }: Guard): Promise<Pr | null> {
  checkRepo(repo, allowedRepo);
  const out = await must(run, "gh", ["pr", "list", "--repo", repo, "--head", branch, "--state", "all", "--json", "number,state,url"], process.cwd());
  const list: unknown = JSON.parse(out);
  const valid = (pr: any): pr is Pr =>
    Number.isInteger(pr?.number) && typeof pr.state === "string" && typeof pr.url === "string";
  if (!Array.isArray(list) || !list.every(valid)) throw new Error("unexpected answer from gh pr list");
  const pr = list.find((item) => item.state === "OPEN") ?? list[0];
  return pr ? { number: pr.number, state: pr.state, url: pr.url } : null;
}

export async function openPrOnce({
  repo,
  workdir,
  branch,
  title,
  body,
  files,
  allowedRepo,
  run = exec,
}: Guard & { repo: string; workdir: string; branch: string; title: string; body: string; files: string[] }): Promise<Pr> {
  checkRepo(repo, allowedRepo);
  if (!/^\w[\w./-]*$/.test(branch) || branch === "main") throw new Error("branch name is not allowed");
  const existing = await findPr(repo, branch, { allowedRepo, run });
  if (existing) return existing;

  const git = (...args: string[]) => must(run, "git", args, workdir);
  const origin = (await git("remote", "get-url", "--push", "origin")).trim();
  const slug = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)(.+?)(?:\.git)?\/?$/.exec(origin)?.[1];
  if (slug !== repo) throw new Error("origin does not point at the allowed repository");
  // over ssh the computer's own key would be used instead of the token
  if (token && !origin.startsWith("https://")) throw new Error("with a token, origin must be an https address");

  if ((await git("rev-parse", "--abbrev-ref", "HEAD")).trim() !== branch) {
    // the branch may already exist from an earlier attempt
    if ((await call(run, "git", ["checkout", branch], workdir)).code !== 0) await git("checkout", "-b", branch);
  }
  // only the caller's files, and only those still uncommitted after an earlier attempt
  const pending = (await changes(workdir, run)).map((change) => change.path).filter((path) => files.includes(path));
  if (pending.length) {
    await git("--literal-pathspecs", "add", "--", ...pending);
    await git("--literal-pathspecs", "commit", "-m", title, "--", ...pending);
  }
  await git("push", "origin", `refs/heads/${branch}:refs/heads/${branch}`);

  const created = await call(
    run,
    "gh",
    ["pr", "create", "--repo", repo, "--base", "main", "--head", branch, "--title", title, "--body", body],
    workdir,
  );
  const pr = await findPr(repo, branch, { allowedRepo, run });
  if (!pr) throw new Error(`no pull request after gh pr create: ${created.stderr.slice(0, 500)}`);
  return pr;
}

/** What the login can read; writes nothing. */
export async function checkAccess(repo: string, run: Exec = exec): Promise<{ ok: boolean; lines: string[] }> {
  checkRepo(repo, repo);
  const lines: string[] = [];
  let ok = true;
  /** The answer of one gh command as JSON, or undefined with the failure noted. */
  async function read(what: string, args: string[]): Promise<any> {
    try {
      const data: unknown = JSON.parse(await must(run, "gh", args, process.cwd()));
      lines.push(`works: ${what}`);
      return data;
    } catch (error) {
      ok = false;
      lines.push(`does not work: ${what}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  const found = await read("reading the repository", ["api", `repos/${repo}`]);
  const list = await read("reading pull requests", ["pr", "list", "--repo", repo, "--state", "all", "--limit", "1", "--json", "number"]);
  const number: unknown = list?.[0]?.number;
  if (Number.isInteger(number)) {
    await read(`reading the checks of pull request ${number}`, ["pr", "view", String(number), "--repo", repo, "--json", "statusCheckRollup"]);
  } else if (list) lines.push("not tried: reading checks, as there is no pull request");
  const permissions = Object.entries(found?.permissions ?? {}).filter(([, allowed]) => allowed === true).map(([name]) => name);
  lines.push(
    permissions.length
      ? `permissions GitHub reports for the account (the token may allow less): ${permissions.join(", ")}`
      : "permissions: none reported",
    "not tried: pushing and opening a pull request, as this check writes nothing",
  );
  return { ok, lines };
}

export type PrFacts = {
  state: string;
  baseRefName: string;
  headRefOid: string;
  files: { path: string; deletions: number }[];
};
type PrRef = Guard & { repo: string; number: number };

async function view({ repo, number, allowedRepo, run = exec }: PrRef, fields: string): Promise<any> {
  checkRepo(repo, allowedRepo);
  if (!Number.isInteger(number) || number <= 0) throw new Error("bad pull request number");
  const args = ["pr", "view", String(number), "--repo", repo, "--json", fields];
  return JSON.parse(await must(run, "gh", args, process.cwd()));
}

export async function viewPr(ref: PrRef): Promise<PrFacts> {
  const data = await view(ref, "files,headRefOid,baseRefName,state");
  const valid =
    typeof data?.state === "string" && typeof data.baseRefName === "string" && typeof data.headRefOid === "string" &&
    Array.isArray(data.files) &&
    data.files.every((file: any) => typeof file?.path === "string" && Number.isInteger(file.deletions));
  if (!valid) throw new Error("unexpected answer from gh pr view");
  return data;
}

/** Throws unless the pull request only adds lines to the one expected file, into main, at the expected commit. */
export function checkPr(facts: PrFacts, file: string, headSha: string): "OPEN" | "MERGED" {
  const { state, baseRefName, headRefOid, files } = facts;
  const refuse = (why: string): never => {
    throw new Error(`refusing to merge: ${why.slice(0, 300)}`);
  };
  if (files.length !== 1 || files[0]!.path !== file) refuse(`it changes ${files.map((f) => f.path).join(", ")}`);
  if (files[0]!.deletions !== 0) refuse("it deletes lines");
  if (baseRefName !== "main") refuse(`its base is ${baseRefName}`);
  if (headRefOid !== headSha) refuse(`its head is ${headRefOid}`);
  if (state !== "OPEN" && state !== "MERGED") refuse(`it is ${state}`);
  return state as "OPEN" | "MERGED";
}

export type Checks = { status: "passed" | "none" } | { status: "failed" | "timeout"; reason: string };

function readCheck(check: any): { name: string; state: "passed" | "failed" | "pending" } {
  // a commit status has context and state; a check run has name, status and conclusion
  const name = check?.name ?? check?.context;
  if (typeof name !== "string") throw new Error("unexpected check from gh pr view");
  const result = check.state ?? (check.status === "COMPLETED" ? check.conclusion : "PENDING");
  const state = ["SUCCESS", "NEUTRAL", "SKIPPED"].includes(result)
    ? "passed"
    : ["PENDING", "EXPECTED"].includes(result) ? "pending" : "failed";
  return { name, state };
}

/**
 * Waits for the pull request's checks. "none": nothing but SonarQube appeared, so CI is not enabled.
 * A pass is only believed after the grace period too, so that a check which registers late is not missed.
 */
export async function waitForChecks({
  timeoutMs = 10 * 60_000,
  graceMs = 90_000,
  sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
  ...ref
}: PrRef & { timeoutMs?: number; graceMs?: number; sleep?: (ms: number) => Promise<unknown> }): Promise<Checks> {
  checkRepo(ref.repo, ref.allowedRepo);
  const start = Date.now();
  let slept = 0;
  let seen = false;
  for (;;) {
    let checks: ReturnType<typeof readCheck>[] | undefined;
    try {
      const rollup = (await view(ref, "statusCheckRollup"))?.statusCheckRollup;
      if (Array.isArray(rollup)) checks = rollup.map(readCheck);
    } catch {
      // gh or the network failed: ask again until the time limit
    }
    // counting the sleeps too keeps the limit true when sleep is replaced
    const elapsed = Math.max(Date.now() - start, slept);
    if (checks) {
      const failed = checks.find((check) => check.state === "failed");
      if (failed) return { status: "failed", reason: `the check "${failed.name.slice(0, 100)}" failed` };
      seen ||= checks.some((check) => !/sonar/i.test(check.name));
      if (elapsed >= graceMs) {
        if (!seen) return { status: "none" };
        if (checks.length && checks.every((check) => check.state === "passed")) return { status: "passed" };
      }
    }
    if (elapsed >= timeoutMs) {
      return { status: "timeout", reason: `the checks did not finish within ${timeoutMs / 60_000} minutes` };
    }
    const wait = Math.min(10_000, timeoutMs - elapsed);
    await sleep(wait);
    slept += wait;
  }
}

export async function mergePr({
  repo,
  number,
  headSha,
  allowedRepo,
  run = exec,
}: Guard & { repo: string; number: number; headSha: string }): Promise<void> {
  checkRepo(repo, allowedRepo);
  if (!Number.isInteger(number) || number <= 0 || !/^[0-9a-f]{40}$/.test(headSha)) {
    throw new Error("bad pull request number or commit");
  }
  const args = ["pr", "merge", String(number), "--repo", repo, "--squash", "--match-head-commit", headSha];
  const merged = await call(run, "gh", args, process.cwd());
  if (merged.code === 0) return;
  const view = await call(run, "gh", ["pr", "view", String(number), "--repo", repo, "--json", "state"], process.cwd());
  if (view.code === 0 && JSON.parse(view.stdout)?.state === "MERGED") return;
  throw new Error(`gh pr merge failed: ${merged.stderr.slice(0, 500)}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { check: { type: "boolean" }, run: { type: "string" } } });
    if (!values.check) throw new Error("usage: node src/github.ts --check --run <name>");
    const { RASHOMON_GITHUB_TOKEN: given = "" } = process.env;
    delete process.env.RASHOMON_GITHUB_TOKEN;
    useGithubToken(given);
    console.log(given ? "using RASHOMON_GITHUB_TOKEN" : "RASHOMON_GITHUB_TOKEN is not set: using the computer's own GitHub login");
    const repo = (loadRun(values.run).config as { target?: { repo?: unknown } } | null)?.target?.repo;
    if (typeof repo !== "string") throw new Error("config: target.repo must be owner/name");
    const { ok, lines } = await checkAccess(repo);
    console.log(lines.join("\n"));
    process.exitCode = ok ? 0 : 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
