// A read-only page over the night's state files and the swarm comparison. Served on 127.0.0.1 only.
import { randomBytes } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isObject } from "./boundaries.ts";
import { ANGLES } from "./map.ts";
import { readLog } from "./night.ts";
import { loadRun } from "./runs.ts";
import { HMRC } from "./targets/hmrc.ts";

/** The file's text, or null when it cannot be read. */
function text(file: string): string | null {
  try {
    return readFileSync(file, "utf8");
  } catch {
    return null;
  }
}

/** The file's JSON object, or null when it is missing, half written or not an object. */
function object(file: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(text(file) ?? "");
    return isObject(value) ? value : null;
  } catch {
    return null;
  }
}

/** Calls of the comparison, without the inputs. A line cut off mid-write is left out. */
function suggestions(file: string) {
  const all = text(file);
  if (all === null) return null;
  return all.split("\n").flatMap((line) => {
    try {
      const value: unknown = JSON.parse(line);
      if (!isObject(value)) return [];
      const { swarm, run, call, targetId, angle, isNew, status } = value;
      return [{ swarm, run, call, targetId, angle, isNew, status }];
    } catch {
      return [];
    }
  });
}

function cases(state: string) {
  let names: string[];
  try {
    names = readdirSync(state, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort();
  } catch {
    return []; // no case has started
  }
  return names.flatMap((id) => {
    const file = join(state, id, "outcome.json");
    return existsSync(file) ? [{ id, record: object(file), source: object(join(state, id, "source.json")) }] : [];
  });
}

const LOG_FIELDS = ["at", "event", "step", "caseId", "team", "function", "angle", "status", "ok", "pid", "secondsSinceLast"];
const MAX_LOG = 4000;

/** A log line cut down to what the town needs. A scout round becomes one line for each team. */
function reduce(entry: Record<string, unknown>): Record<string, unknown>[] {
  if (entry.event === "swarm round" && isObject(entry.teams)) {
    const { teams, ...rest } = entry;
    return Object.entries(teams).flatMap(([team, square]) => (isObject(square) ? reduce({ ...rest, team, ...square }) : []));
  }
  const to = isObject(entry.to) ? entry.to : {};
  const full: Record<string, unknown> = {
    ...entry,
    function: to.targetId ?? entry.targetId ?? entry.function,
    angle: to.angle ?? entry.angle,
  };
  const kept = LOG_FIELDS.filter((key) => ["string", "number", "boolean"].includes(typeof full[key]));
  return [Object.fromEntries(kept.map((key) => [key, full[key]]))];
}

/** The night's log: restarts since it first started, and the latest events. progress.json only changes between cases. */
function night(logFile: string | undefined) {
  if (!logFile || !existsSync(logFile)) {
    return { restarts: null, events: null, log: [], logTotal: 0, kills: { n: 0, recovered: 0 } };
  }
  // ponytail: reads the whole log on every request; fine for one night's log.
  const all = readLog(logFile);
  const mine = all.slice(all.findLastIndex((e) => e.event === "started") + 1);
  const kills = all.flatMap((e, i) => (e.event === "watchdog: deliberate kill (chaos)" ? [i] : []));
  const back = all.findLastIndex((e) => e.event === "restarted" || e.event === "finished");
  return {
    restarts: mine.filter((e) => e.event === "restarted").length,
    events: all.slice(-20),
    log: all.flatMap(reduce).slice(-MAX_LOG),
    logTotal: all.length,
    kills: { n: kills.length, recovered: kills.filter((i) => i < back).length },
  };
}

/** The case the night is on, which has no outcome file yet. */
function current(state: string) {
  const now = object(join(state, "night.json"))?.current;
  if (!isObject(now) || typeof now.id !== "string" || typeof now.targetId !== "string") return null;
  const { id, targetId, input, origin } = now;
  return { id, targetId, input, origin };
}

/** `functions` and `project` are set for a run with its own settings. */
export type Extra = { logFile?: string; witness?: string; functions?: { id: string; fn: string }[]; project?: string };

/** `comparisons` are the swarm tests' folders, in order: Test 1, Test 2, Test 4. Test 3 is the witness comparison. */
export function data(state: string, comparisons: string[], { logFile, witness, functions, project }: Extra = {}) {
  const targets = functions ?? HMRC;
  return {
    ...night(logFile),
    witness: witness ? object(join(witness, "summary.json")) : null,
    functions: targets.map((target) => target.id),
    names: Object.fromEntries(targets.map((target) => [target.id, target.fn])),
    project: project ?? null,
    current: current(state),
    angles: ANGLES,
    progress: object(join(state, "progress.json")),
    cases: cases(join(state, "cases")),
    report: text(join(state, "report.md")),
    tests: comparisons.flatMap((folder, i) => {
      const n = i < 2 ? i + 1 : i + 2;
      const summary = object(join(folder, "summary.json"));
      // Test 4 is listed only once it has a summary
      return n > 2 && !summary ? [] : [{ n, summary, suggestions: suggestions(join(folder, "suggestions.jsonl")) }];
    }),
  };
}

export function createPage(state: string, comparisons: string[], extra: Extra = {}): Server {
  const html = readFileSync(new URL("./page.html", import.meta.url), "utf8");
  const server = createServer((request, response) => {
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    const send = (code: number, type: string, body: string | Buffer, headers: Record<string, string> = {}) => {
      response.writeHead(code, {
        "Content-Type": `${type}; charset=utf-8`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'",
        ...headers,
      });
      response.end(body);
    };
    // Another site's name pointing at this machine must not read the data.
    const host = request.headers.host;
    if (host !== `127.0.0.1:${port}` && host !== `localhost:${port}`) return send(403, "text/plain", "wrong host\n");
    if (request.method === "GET" && request.url === "/") {
      const nonce = randomBytes(16).toString("base64");
      return send(200, "text/html", html.replaceAll("__NONCE__", nonce), {
        "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'nonce-${nonce}'; connect-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      });
    }
    const art = /^\/town\/((?:map|folk|windmill|campfire|waterfall)\.png|(?:upheaval_pro|vcr_osd_mono)\.ttf)$/.exec(request.url ?? "")?.[1];
    if (request.method === "GET" && art) {
      return send(200, art.endsWith(".ttf") ? "font/ttf" : "image/png", readFileSync(new URL(`./town/${art}`, import.meta.url)));
    }
    if (request.method === "GET" && request.url === "/data") {
      return send(200, "application/json", JSON.stringify(data(state, comparisons, extra)));
    }
    if (request.method === "GET" && request.url === "/log.jsonl" && extra.logFile && existsSync(extra.logFile)) {
      return send(200, "application/x-ndjson", readFileSync(extra.logFile), { "Content-Disposition": 'attachment; filename="log.jsonl"' });
    }
    send(404, "text/plain", "not found\n");
  });
  return server;
}

const folder = (name: string) => fileURLToPath(new URL(`../runs/${name}`, import.meta.url));

/** The repository's first two swarm tests, in order; main adds Test 4. */
export const COMPARISONS = ["basin-comparison", "swarm-comparison-2"].map(folder);

/** What data() reads for one run: the local page and src/live.ts both build from this. */
export function sources(run: string): [state: string, comparisons: string[], extra: Extra] {
  const config = loadRun(run).config;
  const { stateDir: state, logFile, functions, target } = (isObject(config) ? config : {}) as Record<string, unknown>;
  if (typeof state !== "string" || !state) throw new Error("config: stateDir must be a non-empty string");
  return [state, [...COMPARISONS, folder("swarm-comparison-4")], {
    logFile: typeof logFile === "string" ? logFile : undefined,
    witness: folder("witness-comparison"),
    ...ownSettings(functions, target),
  }];
}

/** A run with its own functions: their ids, and the project's name from its repository. */
function ownSettings(functions: unknown, target: unknown): Pick<Extra, "functions" | "project"> {
  if (!Array.isArray(functions)) return {};
  const own = functions.flatMap((f) =>
    isObject(f) && typeof f.id === "string" && typeof f.fn === "string" ? [{ id: f.id, fn: f.fn }] : []);
  const repo = isObject(target) && typeof target.repo === "string" ? target.repo : "";
  return { functions: own, project: repo.split("/").pop() || "this project" };
}

function main() {
  const { values } = parseArgs({ options: { run: { type: "string" }, port: { type: "string" } } });
  const port = Number(values.port ?? 4173);
  if (!values.run || !Number.isInteger(port) || port < 0 || port > 65535) {
    throw new Error("usage: node src/page.ts --run <name> [--port n]");
  }
  const server = createPage(...sources(values.run));
  server.listen(port, "127.0.0.1", () => {
    const address = server.address();
    console.log(`http://127.0.0.1:${typeof address === "object" && address ? address.port : port}/`);
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
