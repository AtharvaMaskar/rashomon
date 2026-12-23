// Keeps the night running: starts night.ts again after any end that is not success.
import { spawn } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { log } from "./log.ts";
import { loadRun } from "./runs.ts";

export type WatchOptions = {
  script: string;
  args: string[];
  logFile: string;
  /** Minutes; the child is killed at a random time in this range. */
  killEvery?: [number, number];
  signal?: AbortSignal;
  restartMs?: number;
  longWaitMs?: number;
  quickMs?: number;
};

export async function watch({
  script,
  args,
  logFile,
  killEvery,
  signal = new AbortController().signal,
  restartMs = 5000,
  longWaitMs = 300_000,
  quickMs = 60_000,
}: WatchOptions): Promise<void> {
  const note = (event: string, details: object = {}) => {
    try {
      log(logFile, { event: `watchdog: ${event}`, ...details });
    } catch (error) {
      console.error(`watchdog: the log could not be written: ${error instanceof Error ? error.name : "error"}`);
    }
  };
  let quick = 0;
  while (!signal.aborted) {
    const started = Date.now();
    const child = spawn(process.execPath, [script, ...args], { stdio: "inherit" });
    note("child started", { pid: child.pid });
    let chaos = false;
    let kill: NodeJS.Timeout | undefined;
    if (killEvery) {
      const [min, max] = killEvery;
      kill = setTimeout(() => {
        chaos = true;
        note("deliberate kill (chaos)", { pid: child.pid });
        child.kill("SIGKILL");
      }, (min + Math.random() * (max - min)) * 60_000);
    }
    let force: NodeJS.Timeout | undefined;
    // ponytail: only the night itself is stopped; a jest or Tirion it started runs on to its own time limit.
    const stop = () => {
      child.kill("SIGTERM");
      force = setTimeout(() => child.kill("SIGKILL"), 10_000);
    };
    signal.addEventListener("abort", stop, { once: true });
    const [code, killed] = await new Promise<[number | null, string | null]>((done) => {
      child.once("exit", (code, killed) => done([code, killed]));
      child.once("error", () => done([null, null]));
    });
    clearTimeout(kill);
    clearTimeout(force);
    signal.removeEventListener("abort", stop);
    note("child ended", { code, signal: killed });
    if (code === 0 || signal.aborted) return;

    if (!chaos) quick = Date.now() - started < quickMs ? quick + 1 : 0;
    const wait = quick >= 5 ? longWaitMs : restartMs;
    if (quick >= 5) {
      note("five quick ends in a row, waiting", { seconds: wait / 1000 });
      quick = 0;
    }
    await sleep(wait, undefined, { signal }).catch(() => {});
  }
}

export function parseKillEvery(text: string): [number, number] {
  const found = /^(\d+(?:\.\d+)?)-(\d+(?:\.\d+)?)$/.exec(text);
  const range: [number, number] = [Number(found?.[1]), Number(found?.[2])];
  if (!found || !(range[0] > 0 && range[1] >= range[0])) throw new Error("--kill-every needs <min>-<max> minutes");
  return range;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { run: { type: "string" }, "kill-every": { type: "string" } } });
    if (!values.run) throw new Error("usage: node src/watchdog.ts --run <name> [--kill-every <min>-<max>]");
    const { name, config } = loadRun(values.run);
    const logFile = (config as { logFile?: unknown } | null)?.logFile;
    if (typeof logFile !== "string" || !logFile) throw new Error("config: logFile must be a non-empty string");
    const stop = new AbortController();
    for (const signal of ["SIGTERM", "SIGINT"] as const) process.on(signal, () => stop.abort());
    await watch({
      script: fileURLToPath(new URL("./night.ts", import.meta.url)),
      args: ["--run", name],
      logFile,
      signal: stop.signal,
      ...(values["kill-every"] ? { killEvery: parseKillEvery(values["kill-every"]) } : {}),
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
