// A public, view-only copy of the page's data, pushed to the live-data branch. It only reads the run.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { exec } from "./exec.ts";
import { data, sources } from "./page.ts";
import { NIGHT_DIR } from "./runs.ts";

const REMOTE = "https://github.com/AtharvaMaskar/rashomon.git";
const BRANCH = "live-data";
const NAME = "AtharvaMaskar";
const EMAIL = "96943578+AtharvaMaskar@users.noreply.github.com";
const README = "Snapshots of a Rashomon run, written by src/live.ts for the view-only page.\n";

async function git(cwd: string, args: string[]): Promise<string> {
  const env: NodeJS.ProcessEnv = {
    ...process.env,
    GIT_TERMINAL_PROMPT: "0",
    GIT_AUTHOR_NAME: NAME,
    GIT_AUTHOR_EMAIL: EMAIL,
    GIT_COMMITTER_NAME: NAME,
    GIT_COMMITTER_EMAIL: EMAIL,
  };
  // git needs no API key, and an inherited GIT_DIR would point it at another repository
  for (const key of ["ANTHROPIC_API_KEY", "SONARQUBE_API_KEY", "RASHOMON_GITHUB_TOKEN", "GIT_DIR", "GIT_WORK_TREE", "GIT_INDEX_FILE"]) delete env[key];
  const quiet = ["-c", "core.hooksPath=/dev/null", "-c", "commit.gpgsign=false"];
  const done = await exec("git", [...quiet, ...args], { cwd, env, timeoutMs: 60_000 });
  if (done.timedOut) throw new Error(`git ${args.find((a) => !a.startsWith("-"))} took over 60 seconds`);
  if (done.code !== 0) throw new Error(done.stderr.trim() || `git ended with ${done.code}`);
  return done.stdout;
}

/** The crew is a clone of a clone: origin is followed through local folders until it names the public repository. */
export async function resolveOrigin(repo: string): Promise<string> {
  let dir = repo;
  for (let hop = 0; hop < 5; hop++) {
    const url = (await git(dir, ["remote", "get-url", "origin"])).trim();
    if (/^(https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)AtharvaMaskar\/rashomon(\.git)?\/?$/.test(url)) {
      return REMOTE;
    }
    dir = resolve(dir, url.replace(/^file:\/\//, ""));
    if (!existsSync(dir)) break;
  }
  throw new Error(`this repository was not cloned from ${REMOTE}; nothing is published`);
}

/** Why the text must not be published, never quoting it; null when it may be. */
export function forbidden(text: string, keys: (string | undefined)[]): string | null {
  if (/\/(Users|home)\//.test(text)) return "a home folder path";
  if (keys.some((key) => key && text.includes(key))) return "the value of an API key";
  if (text.includes("sk-ant")) return 'the text "sk-ant"';
  // the lookbehind tries each run of characters once, so a long one cannot stall the match
  const addresses = text.match(/(?<![\p{L}\p{N}._%+-])[\p{L}\p{N}._%+-]+@(?:[\p{L}\p{N}-]+\.)+\p{L}{2,}/gu) ?? [];
  return addresses.some((a) => !a.toLowerCase().endsWith("@users.noreply.github.com")) ? "an e-mail address" : null;
}

/** One ordinary commit of the files on top of the branch, then a push. Unpushed commits go with the next one. */
async function snapshot(dir: string, remote: string, text: string, at: string, log: Buffer | null): Promise<void> {
  mkdirSync(dir, { recursive: true });
  if (!existsSync(join(dir, ".git"))) await git(dir, ["init", "-q"]);
  // named outright, so that a broken clone never makes git use the repository around it
  const own = (...args: string[]) => git(dir, [`--git-dir=${join(dir, ".git")}`, `--work-tree=${dir}`, ...args]);
  // ponytail: one live.ts per night folder; a lock found here was left by a git that was killed.
  rmSync(join(dir, ".git", "index.lock"), { force: true });
  await own("symbolic-ref", "HEAD", `refs/heads/${BRANCH}`);
  if ((await own("ls-remote", remote, `refs/heads/${BRANCH}`)).trim()) {
    await own("fetch", "-q", remote, `refs/heads/${BRANCH}`);
    const ahead = await own("merge-base", "--is-ancestor", "FETCH_HEAD", "HEAD").then(() => true, () => false);
    // ponytail: if someone else pushed to the branch, snapshots not yet pushed are dropped.
    if (!ahead) await own("reset", "-q", "--soft", "FETCH_HEAD");
  }
  writeFileSync(join(dir, "data.json"), text);
  writeFileSync(join(dir, "README.md"), README);
  if (log) writeFileSync(join(dir, "log.jsonl"), log);
  await own("read-tree", "--empty");
  await own("add", "-f", "data.json", "README.md", ...(log ? ["log.jsonl"] : []));
  await own("commit", "-q", "-m", `Snapshot ${at}`);
  await own("push", "-q", remote, `HEAD:refs/heads/${BRANCH}`);
}

export type Live = {
  build: () => { progress: Record<string, unknown> | null };
  /** The whole log file, or null when there is none. */
  log?: () => Buffer | null;
  /** The publisher's own clone. */
  dir: string;
  remote: string;
  minutes: number;
  keys?: (string | undefined)[];
  sleep?: (ms: number) => Promise<unknown>;
  say?: (message: string) => void;
};

/** Publishes at each tick, and returns once a snapshot of the finished run has been pushed. */
export async function live({
  build,
  log = () => null,
  dir,
  remote,
  minutes,
  keys = [],
  sleep = (ms) => new Promise((done) => setTimeout(done, ms)),
  say = console.log,
}: Live): Promise<void> {
  for (;;) {
    try {
      const built = build();
      const publishedAt = new Date().toISOString();
      let whole = log();
      // the same rules as for the data; a refused log leaves the data to go out alone
      const refused = whole && forbidden(whole.toString("utf8"), keys);
      if (refused) {
        say("the log is not published: it holds something that must not be public");
        whole = null;
      }
      const text = JSON.stringify({ ...built, publishedAt, logAvailable: whole !== null });
      const why = forbidden(text, keys);
      if (why) say(`not published: the data holds ${why}`);
      else {
        await snapshot(dir, remote, text, publishedAt, whole);
        say(`published ${publishedAt}`);
        if (typeof built.progress?.finishedAt === "number") return;
      }
    } catch (error) {
      say(`not published, trying again at the next tick: ${error instanceof Error ? error.message : String(error)}`);
    }
    await sleep(minutes * 60_000);
  }
}

async function main() {
  const { values } = parseArgs({ options: { run: { type: "string" }, minutes: { type: "string" } } });
  const minutes = Number(values.minutes ?? 5);
  if (!values.run || !(minutes >= 3 && minutes <= 1440)) {
    throw new Error("usage: node src/live.ts --run <name> [--minutes <n>], n from 3 to 1440");
  }
  const from = sources(values.run);
  await live({
    build: () => data(...from),
    log: () => {
      const file = from[2].logFile;
      return file && existsSync(file) ? readFileSync(file) : null;
    },
    dir: join(NIGHT_DIR, "live-data"),
    remote: await resolveOrigin(fileURLToPath(new URL("..", import.meta.url))),
    minutes,
    keys: [process.env.ANTHROPIC_API_KEY, process.env.SONARQUBE_API_KEY, process.env.RASHOMON_GITHUB_TOKEN],
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
