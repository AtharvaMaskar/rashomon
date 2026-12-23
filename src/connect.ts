// Prepares a run from a GitHub repository: `node src/connect.ts --run <name>`.
import { cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isObject } from "./boundaries.ts";
import { sandboxed } from "./case-workflow.ts";
import { exec, type Exec } from "./exec.ts";
import { parseConfig, type Config } from "./night.ts";
import { loadRun, NIGHT_DIR } from "./runs.ts";
import { runTarget } from "./run-target.ts";
import { GIT_SAFE, pickEnv } from "./tirion.ts";

export type ConnectDeps = { run: Exec; cloneUrl: (repo: string) => string; runTarget: typeof runTarget };

const MINUTE = 60_000;
/** git's tree with nothing in it. */
const EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904";

/** Fills in the run's paths, commit and changed files, and returns the settings written back. */
export async function connect(name: string | undefined, nightDir = NIGHT_DIR, replaced: Partial<ConnectDeps> = {}): Promise<Config> {
  const deps: ConnectDeps = { run: exec, cloneUrl: (repo) => `https://github.com/${repo}.git`, runTarget, ...replaced };
  const loaded = loadRun(name, nightDir);
  const raw = loaded.config;
  if (!isObject(raw) || !isObject(raw.target)) throw new Error("the settings need a target object");
  const { repo, modulePath } = raw.target;
  if (typeof repo !== "string" || !/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error("target.repo must be owner/name");
  const commitAs = raw.commitAs;
  if (!isObject(commitAs) || typeof commitAs.name !== "string" || !commitAs.name || typeof commitAs.email !== "string") {
    throw new Error("the settings need commitAs { name, email }");
  }
  const { name: userName, email } = commitAs;
  if (!/^[^\s@]+@users\.noreply\.github\.com$/.test(email)) {
    throw new Error("commitAs.email must end in @users.noreply.github.com, so no private address is published");
  }

  const root = resolve(nightDir, loaded.name);
  const dir = join(root, "target");
  const paths = {
    targetSrcDir: dir,
    surveyDir: join(root, "survey"),
    stateDir: join(root, "state"),
    logFile: join(root, "log.jsonl"),
    spendFile: join(root, "spend.jsonl"),
  };
  // the rest of the settings is checked before anything is downloaded
  parseConfig({ ...raw, ...paths, target: { ...raw.target, dir, commit: "0".repeat(40) } });
  const module = resolve(dir, modulePath as string);
  const within = relative(dir, module);
  if (!within || within === ".." || within.startsWith(`..${sep}`) || isAbsolute(within)) {
    throw new Error("target.modulePath must be a path inside the repository");
  }

  if (existsSync(root)) throw new Error(`${root} already exists; a run is never overwritten`);
  mkdirSync(root);
  try {
    // no key is in any of these: the variables are picked by name
    const env = { ...pickEnv("PATH", "HOME", "TMPDIR", "LANG", "XDG_CONFIG_HOME"), GIT_TERMINAL_PROMPT: "0" };
    const must = async (command: string, args: string[], cwd: string, more: Record<string, string> = {}) => {
      const ran = await deps.run(command, args, { cwd, env: { ...env, ...more }, timeoutMs: 15 * MINUTE });
      if (ran.code !== 0) throw new Error(`${command} failed: ${(ran.stderr || ran.stdout).slice(-500)}`);
      return ran.stdout;
    };
    const git = (cwd: string, ...args: string[]) => must("git", [...GIT_SAFE, ...args], cwd);

    await git(root, "clone", "--single-branch", "--branch", "main", "--no-tags", deps.cloneUrl(repo), dir);
    const commit = (await git(dir, "rev-parse", "HEAD")).trim();
    await git(dir, "config", "user.name", userName);
    await git(dir, "config", "user.email", email);
    const newest = Number(await git(dir, "show", "-s", "--format=%ct", "HEAD"));
    const before = (await git(dir, "rev-list", "-1", "--first-parent", `--before=@${newest - 86_400}`, "HEAD")).trim();
    const changedFiles = (await git(dir, "diff", "--name-only", "--no-renames", "-z", before || EMPTY_TREE, "HEAD"))
      .split("\0")
      .filter(Boolean);

    const has = (file: string) => existsSync(join(dir, file));
    const manager = has("package-lock.json") || has("npm-shrinkwrap.json") ? "npm" : has("yarn.lock") ? "yarn" : undefined;
    if (!manager) throw new Error("the repository has no package-lock.json or yarn.lock");
    const install = manager === "npm"
      ? ["ci", "--ignore-scripts", "--no-audit", "--no-fund"]
      : ["install", "--frozen-lockfile", "--ignore-scripts"];
    // ponytail: the install runs outside the sandbox, as it needs the network; the repository's .npmrc is trusted.
    // YARN_IGNORE_PATH: a .yarnrc must not put the repository's own program in yarn's place.
    await must(manager, install, dir, { YARN_IGNORE_PATH: "1" });

    const manifest: unknown = JSON.parse(readFileSync(join(dir, "package.json"), "utf8"));
    if (isObject(manifest) && isObject(manifest.scripts) && typeof manifest.scripts.build === "string") {
      const temp = await mkdtemp(join(tmpdir(), "rashomon-build-"));
      try {
        const command = [manager, "run", "build"];
        const ran = await sandboxed(deps.run, { workdir: dir, temp, writeWork: true, command, timeoutMs: 10 * MINUTE });
        if (ran.code !== 0) throw new Error(`the build failed: ${(ran.stderr || ran.stdout).slice(-500)}`);
      } finally {
        await rm(temp, { recursive: true, force: true });
      }
    }

    // no function has this name, so the answer "not an exported function" means the module loaded
    const probe = "__rashomon_load_check";
    const result = await deps.runTarget({ modulePath: module, fn: probe, input: null });
    if (result.status !== "value" && !(result.status === "error" && result.message === `${probe} is not an exported function`)) {
      throw new Error(`target.modulePath does not load: ${result.status === "error" ? result.message.slice(0, 500) : "it timed out"}`);
    }

    cpSync(dir, paths.surveyDir, { recursive: true, verbatimSymlinks: true });

    const config = parseConfig({ ...raw, ...paths, target: { ...raw.target, dir, commit }, changedFiles });
    const file = join(nightDir, `${loaded.name}.json`);
    writeFileSync(`${file}.tmp`, `${JSON.stringify(config, null, 2)}\n`);
    renameSync(`${file}.tmp`, file);
    return config;
  } catch (error) {
    // the folder is this call's own: left behind, it would stop the next try
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { run: { type: "string" } } });
    const config = await connect(values.run);
    console.log(`connected ${config.target.repo} at ${config.target.commit}`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
