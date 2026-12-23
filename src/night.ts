// One night of cases: boundary inputs and scouts while the budget allows, the free survey while it does not.
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createProviderFromModel, type ModelProvider } from "@future-agi/omega-core";
import { boundaryInputs, isObject } from "./boundaries.ts";
import { caseId } from "./case-id.ts";
import { runCase, type CaseRecord, type Target } from "./case-workflow.ts";
import { log, type LogEntry } from "./log.ts";
import { coverage, moveTeam, newMap, nextSquare, record, regionKey, type MapState } from "./map.ts";
import { writeReport } from "./report.ts";
import { rulesFor } from "./rule-library.ts";
import { loadRun } from "./runs.ts";
import { checkSuggestion, createScout, type ScoutArgs, type Suggestion } from "./scout.ts";
import { createSpend, type Cost } from "./spend.ts";
import { missedLines, newSurvey, restore, surveyStep, type SurveyState } from "./survey.ts";
import { HMRC, type TargetFn } from "./targets/hmrc.ts";
import type { Json } from "./types.ts";

export type Config = {
  target: Target;
  stateDir: string;
  logFile: string;
  spendFile: string;
  limitUsd: number;
  hours: number;
  publish: boolean;
  /** The folder that each function's sourceFile is relative to; the scouts read code here. */
  targetSrcDir: string;
  /** A separate built copy of the target that only the survey changes. */
  surveyDir: string;
  seed: number;
};

export type RunCase = typeof runCase;

export type NightDeps = {
  runCase: RunCase;
  scout: (
    args: ScoutArgs & { onInvalid: (bad: { why: string }) => void; onCost: (cost: Cost) => void },
  ) => Promise<Suggestion[]>;
  surveyStep: typeof surveyStep;
  rulesFor: typeof rulesFor;
  targets: TargetFn[];
  now: () => number;
  sleep: (ms: number) => Promise<unknown>;
};

type Work = { targetId: string; input: Json; source: string };
export type NightState = {
  startedAt: number;
  finishedAt?: number;
  map: MapState;
  turn: "boundary" | "scout";
  boundaryPos: number;
  boundaryTotal: number;
  /** Regions the boundary cases have used; they belong to no team's square. */
  boundaryKeys: string[];
  teamPos: number;
  /** Every team's latest suggested inputs. */
  triedByAll: string[];
  queue: Work[];
  /** `starts` is saved before each run, so a case that kills the process is counted. */
  current: (Work & { id: string; attempts: number; starts: number }) | null;
  idleSince: number | null;
  survey: SurveyState;
  results: { id: string; targetId: string; status: CaseRecord["status"]; reason: string; prUrl?: string; source: string }[];
};

const TEAMS = ["team-1", "team-2", "team-3", "team-4"];
const SCOUT_MODEL = "claude-sonnet-5-6";
const MINUTE = 60_000;
const MAX_STARTS = 6;
const MAX_TRIED = 150;

// ponytail: a fixed price, every input token at the cache-write rate, so the spend is never under-counted.
const PRICE = { input: 2.5, output: 10 };

/** Reports the price of every reply the provider gives. */
export function metered(provider: ModelProvider, onCost: (cost: Cost) => void): ModelProvider {
  const generate = provider.generate.bind(provider);
  provider.generate = async (request) => {
    const response = await generate(request);
    const count = (n: unknown) => (typeof n === "number" && n > 0 && Number.isFinite(n) ? n : 0);
    const { inputTokens, outputTokens, reasoningTokens } = response.usage ?? {};
    const usd =
      (count(inputTokens) * PRICE.input + (count(outputTokens) + count(reasoningTokens)) * PRICE.output) / 1e6;
    onCost({ source: "claude", model: SCOUT_MODEL, usd });
    return response;
  };
  return provider;
}

function realDeps(apiKey: string): NightDeps {
  return {
    runCase,
    scout: ({ onCost, ...args }) => {
      const provider = metered(
        createProviderFromModel(`anthropic:${SCOUT_MODEL}`, { apiKey, providerDefaults: false }),
        onCost,
      );
      return createScout({ providers: [provider], model: provider.id })(args);
    },
    surveyStep,
    rulesFor,
    targets: HMRC,
    now: Date.now,
    sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
  };
}

// Temporary file, then rename: a kill mid-write leaves the previous file intact.
function save(file: string, content: string): void {
  writeFileSync(`${file}.tmp`, content);
  renameSync(`${file}.tmp`, file);
}

/** Every readable line; one cut by a crash is left out. */
export function readLog(file: string): LogEntry[] {
  if (!existsSync(file)) return [];
  return readFileSync(file, "utf8")
    .split("\n")
    .flatMap((line) => {
      try {
        const entry = JSON.parse(line);
        return typeof entry?.event === "string" ? [entry as LogEntry] : [];
      } catch {
        return [];
      }
    });
}

function shuffle<T>(items: T[], seed: number): T[] {
  let a = seed >>> 0;
  // mulberry32
  const random = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

/** The message with every key replaced, for the log. */
export function redacted(message: string, keys: string[]): string {
  return keys.reduce((text, key) => (key ? text.replaceAll(key, "[key]") : text), message);
}

export function parseConfig(raw: unknown): Config {
  if (!isObject(raw)) throw new Error("the config must be an object");
  const value = raw as any;
  for (const key of ["stateDir", "logFile", "spendFile", "targetSrcDir", "surveyDir"]) {
    if (typeof value[key] !== "string" || !value[key]) throw new Error(`config: ${key} must be a non-empty string`);
  }
  for (const key of ["repo", "projectKey", "dir", "modulePath", "commit"]) {
    if (typeof value.target?.[key] !== "string" || !value.target[key]) {
      throw new Error(`config: target.${key} must be a non-empty string`);
    }
  }
  for (const key of ["limitUsd", "hours"]) {
    if (!Number.isFinite(value[key]) || value[key] <= 0) throw new Error(`config: ${key} must be a positive number`);
  }
  if (typeof value.publish !== "boolean") throw new Error("config: publish must be true or false");
  if (!Number.isInteger(value.seed)) throw new Error("config: seed must be a whole number");
  return value as Config;
}

export async function runNight(
  config: Config,
  replaced: Partial<NightDeps> = {},
  keys: { anthropicKey?: string; sonarToken?: string } = {},
): Promise<NightState> {
  const { anthropicKey = "", sonarToken = "" } = keys;
  const deps = { ...realDeps(anthropicKey), ...replaced };
  const { target, logFile, publish } = config;
  const stateDir = resolve(config.stateDir);
  mkdirSync(stateDir, { recursive: true });
  const real = (dir: string) => (existsSync(dir) ? realpathSync(dir) : resolve(dir));
  if ([target.dir, config.targetSrcDir].some((dir) => real(dir) === real(config.surveyDir))) {
    throw new Error("surveyDir must be a separate copy of the target");
  }
  const byId = new Map(deps.targets.map((t) => [t.id, t]));
  const boundaries = shuffle(
    deps.targets.flatMap((t) => boundaryInputs(t).map((input) => ({ targetId: t.id, input }))),
    config.seed,
  );
  const spend = createSpend(config.spendFile, config.limitUsd);
  const note = (event: string, details: object = {}) => log(logFile, { event, ...details });
  const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

  const stateFile = join(stateDir, "night.json");
  const restarted = existsSync(stateFile);
  const state: NightState = restarted
    ? JSON.parse(readFileSync(stateFile, "utf8"))
    : {
        startedAt: deps.now(),
        map: newMap(TEAMS, deps.targets),
        turn: "boundary",
        boundaryPos: 0,
        boundaryTotal: boundaries.length,
        boundaryKeys: [],
        teamPos: 0,
        triedByAll: [],
        queue: [],
        current: null,
        idleSince: null,
        survey: newSurvey(),
        results: [],
      };
  const persist = () => save(stateFile, JSON.stringify(state));
  persist();
  const surveyOptions = { dir: resolve(config.surveyDir), targets: deps.targets };

  if (restarted) {
    // the watchdog's lines are written while the night is down
    const last = readLog(logFile).findLast((entry) => !entry.event.startsWith("watchdog"));
    const since = Math.max(0, Math.round((Date.now() - Date.parse(String(last?.at))) / 1000)) || 0;
    note("restarted", { pid: process.pid, secondsSinceLast: since });
  } else note("started", { pid: process.pid });

  const planned = config.hours * 60 * MINUTE;
  const end = state.startedAt + planned;
  const onCost = (cost: Cost) => spend.add(cost);
  const seen = (key: string) =>
    state.boundaryKeys.includes(key) || Object.values(state.map.squares).some((square) => square.keys.includes(key));

  function endIdle(): void {
    if (state.idleSince === null) return;
    note("idle ended", { seconds: Math.round((deps.now() - state.idleSince) / 1000) });
    state.idleSince = null;
    persist();
  }

  function begin(work: Work): void {
    const t = byId.get(work.targetId)!;
    const id = caseId({ targetCommit: target.commit, fn: t.fn, input: work.input, field: t.field });
    state.current = { ...work, id, attempts: 0, starts: 0 };
  }

  async function finishCurrent(): Promise<void> {
    const current = state.current!;
    const { id, targetId, source } = current;
    let done: Pick<CaseRecord, "status" | "reason" | "prUrl">;
    current.starts++;
    persist();
    try {
      if (current.starts > MAX_STARTS) {
        throw new Error(`the case was started ${MAX_STARTS} times and never finished`);
      }
      const t = byId.get(targetId);
      if (!t) throw new Error(`unknown target: ${targetId}`);
      const ran = await deps.runCase({
        target,
        fn: { fn: t.fn, signature: t.signature, sourceFile: t.sourceFile, field: t.field },
        input: current.input,
        stateDir: join(stateDir, "cases"),
        logFile,
        publish,
        anthropicKey,
        sonarToken,
        rules: deps.rulesFor(t, current.input),
        onCost,
      });
      // a step that threw: runCase reports it without a result of the code
      if (ran.status === "failed" && ran.real === null) throw new Error(ran.reason);
      done = ran;
    } catch (error) {
      current.attempts++;
      const reason = message(error);
      note("case error", { caseId: id, attempt: current.attempts, reason });
      persist();
      if (current.attempts < 3 && current.starts <= MAX_STARTS) {
        await deps.sleep(current.attempts * 30_000);
        return;
      }
      done = { status: "failed", reason };
    }
    const { status, reason, prUrl } = done;
    const result = { id, targetId, status, reason, ...(prUrl ? { prUrl } : {}), source };
    state.results = [...state.results.filter((r) => r.id !== id), result];
    state.current = null;
    persist();
    note("case finished", { caseId: id, status, reason });
  }

  async function scout(): Promise<void> {
    const team = TEAMS[state.teamPos % TEAMS.length]!;
    state.teamPos++;
    state.turn = "boundary";
    persist();
    const { targetId, angle } = state.map.teams[team]!;
    const t = byId.get(targetId)!;
    const rules = deps.rulesFor(t, t.base).map((e) => `### ${e.source}, ${e.heading}\n${e.text}`).join("\n\n");
    const source = readFileSync(join(config.targetSrcDir, t.sourceFile), "utf8");
    const missed = missedLines(state.survey, t.fn);
    const code = missed.length
      ? `${source}\n\nPlanted bugs that the existing tests did not notice:\n${missed.join("\n")}`
      : source;
    const suggestions = await deps.scout({
      target: t,
      angle,
      rules,
      code,
      tried: [],
      triedByAll: [...state.triedByAll],
      onInvalid: ({ why }) => note("invalid suggestion", { team, why }),
      onCost,
    });
    const valid = suggestions.flatMap(({ input }) => {
      const checked = checkSuggestion(t, input);
      if (!checked.ok) note("invalid suggestion", { team, why: checked.reason });
      return checked.ok ? [checked.input] : [];
    });
    note("scout", { team, targetId, angle, suggestions: valid.length });

    // an answer with nothing usable is still a try that found nothing
    for (const input of valid.length ? valid : [null]) {
      const key = input === null ? null : regionKey(t, input);
      const fresh = key !== null && !seen(key) ? key : null;
      const result = record(state.map, { team, targetId, angle, key: fresh, at: deps.now() });
      state.map = result.state;
      if (input !== null) {
        if (result.isNew) state.queue.push({ targetId, input, source: team });
        else note("repeat", { team, targetId, key });
        state.triedByAll = [...state.triedByAll, `${targetId} ${JSON.stringify(input)}`].slice(-MAX_TRIED);
      }
      if (result.moved) {
        note("stuck", { team, reason: result.moved.reason });
        note("move", { team, from: result.moved.from, to: result.moved.to });
      } else if (!result.isNew && state.map.teams[team]!.dry >= 5) {
        note("stuck", { team, reason: "there is no free square to move to" });
      }
    }
    // The guided design: after every call, on to the least explored square, chosen from the one the call was made on.
    const from = { targetId, angle };
    state.map = moveTeam(state.map, team, from);
    const to = nextSquare(state.map, team);
    state.map = moveTeam(state.map, team, to);
    note("next square", { team, from, to });
    persist();
  }

  function nextBoundary(): Work | undefined {
    while (state.boundaryPos < boundaries.length) {
      const { targetId, input } = boundaries[state.boundaryPos++]!;
      const key = regionKey(byId.get(targetId)!, input);
      if (seen(key)) {
        note("repeat", { source: "boundary", targetId, key });
        continue;
      }
      state.boundaryKeys.push(key);
      return { targetId, input, source: "boundary" };
    }
    return undefined;
  }

  async function round(): Promise<void> {
    if (state.current) return finishCurrent();
    const elapsed = deps.now() - state.startedAt;
    const paid = spend.canSpend(1) && spend.total() < config.limitUsd * (elapsed / planned) + 2;
    if (paid) {
      endIdle();
      let work = state.queue.shift();
      if (!work && state.turn === "boundary") {
        work = nextBoundary();
        if (work) state.turn = "scout";
      }
      if (!work) return scout();
      begin(work);
      persist();
      return finishCurrent();
    }
    if (!state.survey.done) {
      endIdle();
      const before = state.survey.results.length;
      state.survey = await deps.surveyStep(state.survey, surveyOptions);
      persist();
      const bug = state.survey.results[before];
      if (bug) note("survey", { file: bug.file, bug: bug.label, outcome: bug.outcome });
      else if (state.survey.broken) note("error", { reason: `survey: ${state.survey.broken}` });
      return;
    }
    if (state.idleSince === null) {
      state.idleSince = deps.now();
      persist();
      note("idle: waiting for budget");
    }
    await deps.sleep(Math.max(1, Math.min(MINUTE, end - deps.now())));
  }

  function progress(): void {
    const counts: Record<string, number> = {};
    for (const { status } of state.results) counts[status] = (counts[status] ?? 0) + 1;
    save(
      join(stateDir, "progress.json"),
      JSON.stringify({
        startedAt: state.startedAt,
        endsAt: end,
        updatedAt: deps.now(),
        finishedAt: state.finishedAt ?? null,
        counts,
        spend: { totalUsd: spend.total(), limitUsd: config.limitUsd },
        teams: state.map.teams,
        coverage: coverage(state.map),
        // ponytail: reads the whole log each round; fine for one night's log.
        events: readLog(logFile).slice(-20),
      }),
    );
  }

  try {
    restore(surveyOptions);
  } catch (error) {
    note("error", { reason: `restoring the survey copy: ${message(error)}` });
  }
  while (state.current || deps.now() < end) {
    try {
      await round();
      persist();
      progress();
    } catch (error) {
      try {
        note("error", { reason: message(error) });
        persist();
      } catch {
        // the disk is failing: wait and try again
      }
      await deps.sleep(30_000);
    }
  }

  endIdle();
  state.finishedAt ??= deps.now();
  persist();
  try {
    const records = state.results.flatMap(({ id }) => {
      try {
        return [JSON.parse(readFileSync(join(stateDir, "cases", id, "outcome.json"), "utf8")) as CaseRecord];
      } catch {
        return []; // a case that failed three times has no outcome file
      }
    });
    const totals = { totalUsd: spend.total(), limitUsd: config.limitUsd };
    save(join(stateDir, "report.md"), writeReport(state, records, totals, readLog(logFile)));
  } catch (error) {
    note("error", { reason: `report: ${message(error)}` });
  }
  note("finished");
  progress();
  return state;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // Read before the keys, and outside the catch below: an error here may be shown in full.
  const { values } = parseArgs({ options: { run: { type: "string" } } });
  const config = parseConfig(loadRun(values.run).config);
  // Taken out of the environment before anything is spawned.
  const { ANTHROPIC_API_KEY: anthropicKey = "", SONARQUBE_API_KEY: sonarToken = "" } = process.env;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.SONARQUBE_API_KEY;
  if (!anthropicKey) {
    console.error("ANTHROPIC_API_KEY is not set");
    process.exit(1);
  }
  if (config.publish && !sonarToken) {
    console.error("SONARQUBE_API_KEY is not set");
    process.exit(1);
  }
  try {
    await runNight(config, {}, { anthropicKey, sonarToken });
    process.exit(0);
  } catch (error) {
    console.error(`the night failed (${error instanceof Error ? error.name : "error"}); see the run's log`);
    const reason = redacted(error instanceof Error ? error.message : String(error), [anthropicKey, sonarToken]);
    log(config.logFile, { event: "night failed", reason });
    process.exit(1);
  }
}
