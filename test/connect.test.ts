import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test, type TestContext } from "node:test";
import { connect } from "../src/connect.ts";
import { exec, type Exec } from "../src/exec.ts";

const NOREPLY = "crew@users.noreply.github.com";
// the newest commit is at this time, in seconds; the others are so many hours before it
const NEWEST = 1_800_000_000;

/** A local repository standing in for GitHub, a night folder, and a run's settings in it. */
function setup(t: TestContext, settings: object = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "rashomon-connect-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const upstream = join(root, "upstream");
  const night = join(root, "night");
  mkdirSync(upstream);
  mkdirSync(night);
  const git = (hours: number, ...args: string[]) => {
    const date = `@${NEWEST - hours * 3600} +0000`;
    const env = { PATH: "/usr/bin:/bin", HOME: root, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date };
    return execFileSync("git", args, { cwd: upstream, env, encoding: "utf8" }).trim();
  };
  git(0, "init", "-q", "-b", "main");
  git(0, "config", "user.name", "Upstream");
  git(0, "config", "user.email", "up@users.noreply.github.com");
  const commit = (hours: number, files: Record<string, string>) => {
    for (const [file, content] of Object.entries(files)) {
      mkdirSync(dirname(join(upstream, file)), { recursive: true });
      writeFileSync(join(upstream, file), content);
    }
    git(hours, "add", ".");
    git(hours, "commit", "-q", "-m", "c");
  };
  // the build also tries to plant a file in .git, which the sandbox refuses
  const build = `const fs = require("node:fs");
fs.mkdirSync("dist", { recursive: true });
fs.writeFileSync("dist/tax.js", "exports.tax = () => 1;\\n");
try { fs.writeFileSync(".git/planted", ""); } catch {}
`;
  commit(300, {
    "package.json": JSON.stringify({ name: "lib", scripts: { build: "node build.js" } }),
    "package-lock.json": "{}",
    ".gitignore": "dist/\nnode_modules/\n",
    "build.js": build,
    "src/old.ts": "1\n",
  });
  commit(30, { "src/older.ts": "1\n" });
  commit(2, { "src/new.ts": "1\n" });
  commit(0, { "src/tax.ts": "1\n" });

  const file = join(night, "lib.json");
  const config = {
    target: { repo: "me/lib", projectKey: "me_lib", modulePath: "dist/tax.js" },
    commitAs: { name: "Crew", email: NOREPLY },
    limitUsd: 1,
    hours: 1,
    publish: false,
    seed: 1,
    ...settings,
  };
  writeFileSync(file, JSON.stringify(config));

  const children: { command: string; args: string[]; env: Record<string, string | undefined> }[] = [];
  const run: Exec = async (command, args, options) => {
    children.push({ command, args, env: options.env });
    // no install: it would reach for the registry
    if (command === "npm") return { code: 0, stdout: "", stderr: "", timedOut: false };
    return exec(command, args, options);
  };
  const deps = { run, cloneUrl: () => upstream };
  const head = () => git(0, "rev-parse", "HEAD");
  return { root, night, file, children, deps, head };
}

test("connect prepares a run and keeps every key from its children", async (t) => {
  const { night, file, children, deps, head } = setup(t);
  const keys = ["ANTHROPIC_API_KEY", "RASHOMON_GITHUB_TOKEN", "GH_TOKEN"];
  const before = keys.map((key) => process.env[key]);
  for (const key of keys) process.env[key] = "not-a-real-key";
  t.after(() => keys.forEach((key, i) => (before[i] === undefined ? delete process.env[key] : (process.env[key] = before[i]))));

  const config = await connect("lib", night, deps);
  const run = join(night, "lib");
  assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), config);
  assert.equal(config.target.commit, head());
  assert.equal(config.target.dir, join(run, "target"));
  assert.equal(config.targetSrcDir, join(run, "target"));
  assert.deepEqual(
    [config.surveyDir, config.stateDir, config.logFile, config.spendFile],
    ["survey", "state", "log.jsonl", "spend.jsonl"].map((name) => join(run, name)),
  );
  assert.deepEqual(config.changedFiles, ["src/new.ts", "src/tax.ts"]);
  assert.ok(existsSync(join(run, "survey/dist/tax.js")));
  assert.ok(!existsSync(join(run, "target/.git/planted")));
  const gitConfig = readFileSync(join(run, "target/.git/config"), "utf8");
  assert.ok(gitConfig.includes("name = Crew") && gitConfig.includes(`email = ${NOREPLY}`));
  const install = children.find((child) => child.command === "npm")!;
  assert.deepEqual(install.args.slice(0, 2), ["ci", "--ignore-scripts"]);
  assert.ok(children.some((child) => child.command === "/usr/bin/sandbox-exec" && child.args.includes("build")));
  for (const child of children) assert.ok(!JSON.stringify(child).includes("not-a-real-key"));
  assert.ok(!readdirSync(night).some((name) => name.endsWith(".tmp")));

  const written = readFileSync(file, "utf8");
  const count = children.length;
  await assert.rejects(connect("lib", night, deps), /already exists/);
  assert.equal(children.length, count);
  assert.equal(readFileSync(file, "utf8"), written);
});

test("a private address is refused before anything is downloaded", async (t) => {
  const { night, children, deps } = setup(t, { commitAs: { name: "Crew", email: "me@example.com" } });
  await assert.rejects(connect("lib", night, deps), /noreply/);
  assert.equal(children.length, 0);
  assert.ok(!existsSync(join(night, "lib")));
});

test("a module that does not load leaves the settings as they were and no run folder", async (t) => {
  const { night, file, deps } = setup(t);
  const before = readFileSync(file, "utf8");
  const failing = { ...deps, runTarget: async () => ({ status: "error" as const, message: "Cannot find module" }) };
  await assert.rejects(connect("lib", night, failing), /does not load: Cannot find module/);
  assert.equal(readFileSync(file, "utf8"), before);
  assert.ok(!existsSync(join(night, "lib")));
});
