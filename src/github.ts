import { exec, type Exec } from "./exec.ts";
import { changes, pickEnv } from "./tirion.ts";

export type Pr = { number: number; state: string; url: string };
type Guard = { allowedRepo: string; run?: Exec };

function checkRepo(repo: string, allowedRepo: string): void {
  if (repo !== allowedRepo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("repository is not allowed");
}

function call(run: Exec, command: "git" | "gh", args: string[], cwd: string) {
  const env = pickEnv("PATH", "HOME", "TMPDIR", "LANG", "XDG_CONFIG_HOME", "SSH_AUTH_SOCK", "GH_CONFIG_DIR", "GH_TOKEN", "GITHUB_TOKEN");
  return run(command, args, { cwd, env, timeoutMs: 120_000 });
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
