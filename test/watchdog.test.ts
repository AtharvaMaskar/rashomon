import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { fileURLToPath } from "node:url";
import { readLog } from "../src/night.ts";
import { parseKillEvery, watch } from "../src/watchdog.ts";

function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "rashomon-watch-"));
  const stop = new AbortController();
  t.after(() => {
    stop.abort();
    rmSync(root, { recursive: true, force: true });
  });
  const logFile = join(root, "log.jsonl");
  const events = (name: string) => readLog(logFile).filter((e) => e.event === name);
  const until = async (ready: () => boolean) => {
    while (!ready()) await new Promise((done) => setTimeout(done, 25));
  };
  return { root, logFile, stop, events, until };
}

test("a night killed in a case restarts, finishes that case and counts it once", { timeout: 60_000 }, async (t) => {
  const { root, logFile, stop, events, until } = setup(t);
  const script = fileURLToPath(new URL("./fixtures/night.ts", import.meta.url));
  // the child works in the folder it inherits
  const before = process.cwd();
  process.chdir(root);
  t.after(() => process.chdir(before));
  const watching = watch({ script, args: [], logFile, signal: stop.signal, restartMs: 50 });
  const effects = () => {
    try {
      return readFileSync(join(root, "effects"), "utf8").trim().split("\n");
    } catch {
      return [];
    }
  };
  await until(() => effects().length === 1);
  process.kill(events("started")[0]!.pid as number, "SIGKILL");
  await watching;

  assert.equal(events("restarted").length, 1);
  assert.equal(events("finished").length, 1);
  assert.equal(effects().length, 2);
  assert.equal(effects()[0], effects()[1]);
  const state = JSON.parse(readFileSync(join(root, "state/night.json"), "utf8"));
  assert.equal(state.results.length, 1);
});

test("five quick ends in a row make it wait, and stopping ends it", { timeout: 60_000 }, async (t) => {
  const { root, logFile, stop, events, until } = setup(t);
  const script = join(root, "fail.mjs");
  writeFileSync(script, "process.exit(1);\n");
  const watching = watch({ script, args: [], logFile, signal: stop.signal, restartMs: 1, longWaitMs: 600_000 });
  await until(() => events("watchdog: five quick ends in a row, waiting").length === 1);
  stop.abort();
  await watching;
  assert.equal(events("watchdog: child started").length, 5);
});

test("a log that cannot be written does not end the watchdog", { timeout: 60_000 }, async (t) => {
  const { root, stop } = setup(t);
  const script = join(root, "ok.mjs");
  writeFileSync(script, "process.exit(0);\n");
  const printed = t.mock.method(console, "error", () => {});
  await watch({ script, args: [], logFile: join(root, "missing/log.jsonl"), signal: stop.signal });
  // the child was started and its end awaited
  assert.equal(printed.mock.callCount(), 2);
  assert.match(String(printed.mock.calls[0]!.arguments[0]), /Error$/);
});

test("stopping kills a running child", { timeout: 60_000 }, async (t) => {
  const { root, logFile, stop, events, until } = setup(t);
  const script = join(root, "hang.mjs");
  writeFileSync(script, "setInterval(() => {}, 1000);\n");
  const watching = watch({ script, args: [], logFile, signal: stop.signal });
  await until(() => events("watchdog: child started").length === 1);
  stop.abort();
  await watching;
  assert.equal(events("watchdog: child ended")[0]!.signal, "SIGTERM");
});

test("chaos kills the child and it is started again", { timeout: 60_000 }, async (t) => {
  const { root, logFile, stop, events, until } = setup(t);
  const script = join(root, "hang.mjs");
  writeFileSync(script, "setInterval(() => {}, 1000);\n");
  const watching = watch({ script, args: [], logFile, signal: stop.signal, restartMs: 1, killEvery: [0.001, 0.002] });
  await until(() => events("watchdog: child started").length === 2);
  stop.abort();
  await watching;
  assert.ok(events("watchdog: deliberate kill (chaos)").length >= 1);
  assert.deepEqual(parseKillEvery("10-20"), [10, 20]);
  for (const bad of ["", "5", "20-10", "0-1"]) assert.throws(() => parseKillEvery(bad));
});
