import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { forbidden, live, resolveOrigin } from "../src/live.ts";

const git = (cwd: string, ...args: string[]) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

/** A bare repository stands in for GitHub. */
function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "live-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const remote = join(root, "remote.git");
  git(root, "init", "-q", "--bare", remote);
  return { root, remote, dir: join(root, "night", "live-data") };
}

const running = { progress: { finishedAt: null } };
const finished = { progress: { finishedAt: 1 } };
const subjects = (remote: string) => git(remote, "log", "--format=%s", "live-data").split("\n");

test("two ticks give two commits of two files, and the finished run's snapshot ends it", async (t) => {
  const { remote, dir } = setup(t);
  const builds = [running, finished];
  const waits: number[] = [];
  await live({ build: () => builds.shift()!, dir, remote, minutes: 3, say: () => {}, sleep: async (ms) => waits.push(ms) });
  assert.deepEqual(waits, [180_000]);
  assert.equal(subjects(remote).length, 2);
  for (const subject of subjects(remote)) assert.match(subject, /^Snapshot \d{4}-\d\d-\d\dT[\d:.]+Z$/);
  assert.equal(git(remote, "ls-tree", "--name-only", "live-data"), "README.md\ndata.json");
  assert.equal(git(remote, "show", "live-data:README.md").split("\n").length, 1);
  const published = JSON.parse(git(remote, "show", "live-data:data.json"));
  assert.equal(published.progress.finishedAt, 1);
  assert.equal(subjects(remote)[0], `Snapshot ${published.publishedAt}`);
  const who = "AtharvaMaskar 96943578+AtharvaMaskar@users.noreply.github.com";
  assert.equal(git(remote, "log", "-1", "--format=%an %ae|%cn %ce", "live-data"), `${who}|${who}`);

  // a new clone adds to the history instead of replacing it
  rmSync(dir, { recursive: true });
  await live({ build: () => finished, dir, remote, minutes: 3, say: () => {} });
  assert.equal(subjects(remote).length, 3);
});

test("a secret-like text is not published", async (t) => {
  const { remote, dir } = setup(t);
  const builds = [{ progress: { finishedAt: 1, why: "/Users/someone/x" } }, finished];
  const said: string[] = [];
  await live({
    build: () => builds.shift()!,
    dir,
    remote,
    minutes: 3,
    say: (m) => said.push(m),
    sleep: async () => assert.ok(!existsSync(dir)),
  });
  assert.equal(said[0], "not published: the data holds a home folder path");
  assert.equal(subjects(remote).length, 1);
});

test("the whole log goes out beside the data, and one with a secret is held back", async (t) => {
  const { remote, dir } = setup(t);
  const said: string[] = [];
  const run = (log: string) =>
    live({ build: () => finished, log: () => Buffer.from(log), dir, remote, minutes: 3, say: (m) => said.push(m) });
  const files = () => git(remote, "ls-tree", "--name-only", "live-data");
  const published = () => JSON.parse(git(remote, "show", "live-data:data.json"));

  await run('{"event":"started"}\n');
  assert.equal(files(), "README.md\ndata.json\nlog.jsonl");
  assert.equal(execFileSync("git", ["show", "live-data:log.jsonl"], { cwd: remote, encoding: "utf8" }), '{"event":"started"}\n');
  assert.equal(published().logAvailable, true);

  await run('{"reason":"sk-ant-planted"}\n');
  assert.equal(said.at(-2), "the log is not published: it holds something that must not be public");
  assert.equal(files(), "README.md\ndata.json");
  assert.equal(published().logAvailable, false);
});

test("what may not be published", () => {
  const keys = ["key-one", undefined, ""];
  for (const text of ["/Users/a", "/home/a", "x key-one x", "sk-ant-123", "mail a.b+c@example.co.uk now"]) {
    assert.ok(forbidden(text, keys), text);
  }
  for (const text of ["Users and homes", "1+a@users.noreply.github.com", "@future-agi/omega-core@1.9.0", "a".repeat(200_000)]) {
    assert.equal(forbidden(text, keys), null, text.slice(0, 50));
  }
});

test("a failed push does not end it, and its snapshot goes with the next one", async (t) => {
  const { remote, dir } = setup(t);
  const said: string[] = [];
  const run = (sleep: () => Promise<void>) =>
    live({ build: () => finished, dir, remote, minutes: 3, say: (m) => said.push(m), sleep });

  // the remote refuses the first push: the finished run's snapshot is not yet out, so it goes on
  const hook = join(remote, "hooks", "pre-receive");
  writeFileSync(hook, "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  await run(async () => rmSync(hook));
  assert.match(said[0]!, /^not published, trying again at the next tick: /);
  assert.equal(subjects(remote).length, 2);

  // no network at all: the remote is not there
  renameSync(remote, `${remote}.away`);
  said.length = 0;
  await run(async () => renameSync(`${remote}.away`, remote));
  assert.match(said[0]!, /^not published, trying again at the next tick: /);
  assert.equal(subjects(remote).length, 3);
});

test("origin is followed through local clones to the public repository and nothing else", async (t) => {
  const { root } = setup(t);
  const [project, crew] = [join(root, "project"), join(root, "crew")];
  for (const dir of [project, crew]) git(root, "init", "-q", dir);
  git(crew, "remote", "add", "origin", project);
  git(project, "remote", "add", "origin", "git@github.com:AtharvaMaskar/rashomon");
  assert.equal(await resolveOrigin(crew), "https://github.com/AtharvaMaskar/rashomon.git");
  for (const other of ["https://github.com/someone/rashomon.git", "https://github.com/AtharvaMaskar/rashomon-other"]) {
    git(project, "remote", "set-url", "origin", other);
    await assert.rejects(resolveOrigin(crew), /nothing is published/, other);
  }
});
