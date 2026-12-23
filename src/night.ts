// One night of cases: boundary inputs and scouts while the budget allows, the free survey while it does not.
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { boundaryInputs, isObject } from "./boundaries.ts";
import { caseId } from "./case-id.ts";
import { runCase, type CaseRecord, type Target } from "./case-workflow.ts";
import { checkSettings, loadDocuments, type CustomFn, type DocumentSetting, type UsedDocument } from "./documents.ts";
import { isOdd } from "./compare.ts";
import { useGithubToken } from "./github.ts";
import { log, type LogEntry } from "./log.ts";
import { coverage, moveTeam, newMap, nextSquare, record, regionKey, type Angle, type MapState } from "./map.ts";
import { createWriter, loadRecords, reportRun, WRITER_HOLD_USD, type Writer } from "./report-writer.ts";
import { tally, writeReport } from "./report.ts";
import { hasRules, rulesFor, yearAndCountry } from "./rule-library.ts";
import { loadRun } from "./runs.ts";
import { runTarget } from "./run-target.ts";
import { CHAOS_MOVES, checkSuggestion, createScout, SCOUT_MODEL, UNKNOWN_USD, type ChaosMove, type ScoutArgs, type Suggestion } from "./scout.ts";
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
  /** A project's own functions and rule documents: both or neither. Without them, the HMRC library. */
  functions?: CustomFn[];
  documents?: DocumentSetting[];
  /** Files changed on main in the day before the commit, as connect.ts saved them. */
  changedFiles?: string[];
};

export type RunCase = typeof runCase;

export type NightDeps = {
  runCase: RunCase;
  scout: (
    args: ScoutArgs & { onInvalid: (bad: { why: string }) => void; onCost: (cost: Cost) => void },
  ) => Promise<Suggestion[]>;
  surveyStep: typeof surveyStep;
  runTarget: typeof runTarget;
  rulesFor: typeof rulesFor;
  hasRules: typeof hasRules;
  targets: TargetFn[];
  now: () => number;
  sleep: (ms: number) => Promise<unknown>;
  /** Whether GitHub and Anthropic can both be reached. */
  online: () => Promise<boolean>;
  /** For the rule documents; tests replace them. */
  fetch?: typeof globalThis.fetch;
  documentsDir?: string;
  /** Writes the words of the morning report; without one the report is our program's own. */
  writer?: Writer;
};

/** Where a case came from. `why` is the scout's own reason. */
export type CaseSource = { source: "swarm" | "boundary"; team?: string; angle?: Angle; move?: ChaosMove["id"]; why?: string };
type Work = { targetId: string; input: Json; origin: CaseSource };
export type NightState = {
  startedAt: number;
  finishedAt?: number;
  map: MapState;
  /** Swarm rounds done, which turns the chaos moves; older state files have none. */
  rounds?: number;
  /** Swarm cases started since the last boundary case. */
  swarmSinceBoundary: number;
  /** The last round left nothing waiting: one boundary case goes before the next. */
  dryRound: boolean;
  boundaryPos: number;
  boundaryTotal: number;
  /** Suggestions and boundary inputs left out for want of rules, counted by "function year". */
  unheld?: Record<string, number>;
  /** The rule documents of a run that has its own, and the functions they say nothing about. */
  documents?: UsedDocument[];
  noRules?: string[];
  /** Regions the boundary cases have used; they belong to no team's square. */
  boundaryKeys: string[];
  /** Every team's latest suggested inputs. */
  triedByAll: string[];
  queue: Work[];
  /** `starts` is saved before each run, so a case that kills the process is counted. */
  current: (Work & { id: string; attempts: number; starts: number }) | null;
  idleSince: number | null;
  survey: SurveyState;
  results: {
    id: string;
    targetId: string;
    status: CaseRecord["status"];
    outcome?: CaseRecord["outcome"];
    reason: string;
    prUrl?: string;
    origin: CaseSource;
  }[];
};

const TEAMS = ["team-1", "team-2", "team-3", "team-4"];
const MINUTE = 60_000;
const SCOUT_LIMIT = 5 * MINUTE;
const MAX_STARTS = 6;
const MAX_TRIED = 150;
const SWARM_PER_BOUNDARY = 4;
const RUNS_AT_ONCE = 4;
// ponytail: a generous guess at one scout call, held back for each before a round; a dearer call overshoots by the difference.
const CALL_USD = 0.1;

async function online(): Promise<boolean> {
  const reached = await Promise.all(
    ["https://api.github.com", "https://api.anthropic.com"].map(async (url) => {
      try {
        const reply = await fetch(url, { signal: AbortSignal.timeout(10_000) });
        await reply.body?.cancel();
        return reply.status < 500;
      } catch {
        return false;
      }
    }),
  );
  return reached.every(Boolean);
}

function realDeps(apiKey: string): NightDeps {
  return {
    runCase,
    scout: ({ onCost, ...args }) => createScout({ apiKey, onCost })(args),
    surveyStep,
    runTarget,
    rulesFor,
    hasRules,
    targets: HMRC,
    now: Date.now,
    sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
    online,
    ...(apiKey ? { writer: createWriter({ apiKey }) } : {}),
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

/** One line telling the scouts which years and countries have written rules for this function. */
function heldLine(t: TargetFn, held: NightDeps["hasRules"]): string {
  const choices = (name: string) => {
    const param = t.params[name];
    return param?.kind === "choice" ? param.values : [];
  };
  const years = choices("taxYear");
  if (!years.length) return "";
  const countries = choices("country");
  const parts = (countries.length ? countries : [undefined]).map((country) => {
    const found = years.filter((taxYear) => held(t, { taxYear, ...(country === undefined ? {} : { country }) }));
    return `${country === undefined ? "" : `${country}: `}${found.join(", ") || "none"}`;
  });
  return `Written rules are held for this function only for these tax years: ${parts.join("; ")}.`;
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
  if (value.functions !== undefined || value.documents !== undefined) checkSettings(value.functions, value.documents);
  const changed = value.changedFiles;
  if (changed !== undefined && !(Array.isArray(changed) && changed.every((file) => typeof file === "string"))) {
    throw new Error("config: changedFiles must be a list of paths");
  }
  return value as Config;
}

export async function runNight(
  config: Config,
  replaced: Partial<NightDeps> = {},
  keys: { anthropicKey?: string; sonarToken?: string; githubToken?: string } = {},
): Promise<NightState> {
  const { anthropicKey = "", sonarToken = "", githubToken = "" } = keys;
  useGithubToken(githubToken);
  const { target, logFile, publish } = config;
  const stateDir = resolve(config.stateDir);
  mkdirSync(stateDir, { recursive: true });
  const real = (dir: string) => (existsSync(dir) ? realpathSync(dir) : resolve(dir));
  if ([target.dir, config.targetSrcDir].some((dir) => real(dir) === real(config.surveyDir))) {
    throw new Error("surveyDir must be a separate copy of the target");
  }
  const stateFile = join(stateDir, "night.json");
  const restarted = existsSync(stateFile);
  const note = (event: string, details: object = {}) => log(logFile, { event, ...details });

  /** The settings' own functions and documents, read before anything is paid for. */
  async function ownRules(functions: CustomFn[], documents: DocumentSetting[]) {
    const { used, sectionsFor } = await loadDocuments(documents, {
      stateDir,
      restarted,
      documentsDir: replaced.documentsDir,
      fetch: replaced.fetch,
      onLeftOut: (id, sections) => note("rules left out", { function: id, sections }),
    });
    const targets = functions.filter((fn) => sectionsFor(fn).length);
    const deps: Partial<NightDeps> = { targets, rulesFor: (t) => sectionsFor(t as CustomFn), hasRules: () => true };
    return { deps, used, noRules: functions.filter((fn) => !targets.includes(fn)).map((fn) => fn.id) };
  }
  const own = config.functions && config.documents ? await ownRules(config.functions, config.documents) : undefined;
  const deps = { ...realDeps(anthropicKey), ...own?.deps, ...replaced };
  const byId = new Map(deps.targets.map((t) => [t.id, t]));
  const spend = createSpend(config.spendFile, config.limitUsd);
  const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

  /** Whether rules are held for the case; if not, it is logged and counted, when there is somewhere to count. */
  function held(team: string, t: TargetFn, input: Json, counts: Record<string, number> | null): boolean {
    if (deps.hasRules(t, input)) return true;
    if (counts) {
      const { year, country } = yearAndCountry(input);
      note("no rules held", { team, function: t.fn, year, country });
      counts[`${t.fn} ${year}`] = (counts[`${t.fn} ${year}`] ?? 0) + 1;
    }
    return false;
  }
  // what changed today comes first; without changedFiles both orders stay as they are
  const changed = new Set(config.changedFiles);
  const isChanged = (t: TargetFn) => Number(changed.has(t.sourceFile));
  const targets = [...deps.targets].sort((a, b) => isChanged(b) - isChanged(a));
  // boundary inputs are counted once, when the night starts
  const unheld: Record<string, number> = {};
  const boundaries = shuffle(
    deps.targets.flatMap((t) => boundaryInputs(t).map((input) => ({ targetId: t.id, input }))),
    config.seed,
  )
    .filter(({ targetId, input }) => held("boundary", byId.get(targetId)!, input, restarted ? null : unheld))
    .sort((a, b) => isChanged(byId.get(b.targetId)!) - isChanged(byId.get(a.targetId)!));

  const state: NightState = restarted
    ? JSON.parse(readFileSync(stateFile, "utf8"))
    : {
        startedAt: deps.now(),
        map: newMap(TEAMS, targets),
        swarmSinceBoundary: 0,
        dryRound: false,
        boundaryPos: 0,
        boundaryTotal: boundaries.length,
        unheld,
        boundaryKeys: [],
        triedByAll: [],
        queue: [],
        current: null,
        idleSince: null,
        survey: newSurvey(),
        results: [],
      };
  if (own) Object.assign(state, { documents: state.documents ?? own.used, noRules: own.noRules });
  const persist = () => save(stateFile, JSON.stringify(state));
  persist();
  const surveyOptions = { dir: resolve(config.surveyDir), targets: deps.targets };

  if (restarted) {
    // the watchdog's lines are written while the night is down
    const last = readLog(logFile).findLast((entry) => !entry.event.startsWith("watchdog"));
    const since = Math.max(0, Math.round((Date.now() - Date.parse(String(last?.at))) / 1000)) || 0;
    note("restarted", { pid: process.pid, secondsSinceLast: since });
  } else {
    note("started", { pid: process.pid });
    if (config.changedFiles) {
      note("changed today", { functions: [...new Set(targets.filter(isChanged).map((t) => t.fn))] });
    }
  }
  if (!githubToken) note("using the computer's own GitHub login");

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

  let offline = false;
  async function isOnline(): Promise<boolean> {
    const up = await deps.online();
    if (!up && !offline) note("waiting for the network");
    offline = !up;
    return up;
  }
  const waitForNetwork = () => deps.sleep(Math.max(1, Math.min(MINUTE, end - deps.now())));

  /** The pull request a case opened before it failed. */
  function openedPr(id: string): string | undefined {
    try {
      const { url } = JSON.parse(readFileSync(join(stateDir, "cases", id, "open_pr.json"), "utf8"));
      return typeof url === "string" ? url : undefined;
    } catch {
      return undefined;
    }
  }

  async function finishCurrent(): Promise<void> {
    const current = state.current!;
    const { id, targetId, origin } = current;
    let done: Pick<CaseRecord, "status" | "reason" | "prUrl" | "outcome">;
    current.starts++;
    persist();
    try {
      if (current.starts > MAX_STARTS) {
        throw new Error(`the case was started ${MAX_STARTS} times and never finished`);
      }
      const t = byId.get(targetId);
      if (!t) throw new Error(`unknown target: ${targetId}`);
      mkdirSync(join(stateDir, "cases", id), { recursive: true });
      save(join(stateDir, "cases", id, "source.json"), JSON.stringify(origin));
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
      let reason = message(error);
      const up = await isOnline();
      if (!up && deps.now() < end) {
        // neither a start nor an attempt: the case did not get its chance
        current.starts--;
        persist();
        await waitForNetwork();
        return;
      }
      if (up) {
        current.attempts++;
        note("case error", { caseId: id, attempt: current.attempts, reason });
        persist();
        if (current.attempts < 3 && current.starts <= MAX_STARTS) {
          await deps.sleep((current.attempts === 1 ? 1 : 5) * MINUTE);
          return;
        }
      } else reason = `the network was down when the night ended: ${reason}`;
      const prUrl = openedPr(id);
      done = { status: "failed", reason, ...(prUrl ? { prUrl } : {}) };
    }
    const { status, reason, prUrl, outcome } = done;
    const result = { id, targetId, status, reason, ...(outcome ? { outcome } : {}), ...(prUrl ? { prUrl } : {}), origin };
    state.results = [...state.results.filter((r) => r.id !== id), result];
    state.current = null;
    persist();
    note("case finished", { caseId: id, status, reason, ...origin });
  }

  /** One scout call, given up on after SCOUT_LIMIT whatever the provider does. */
  async function askScout(args: Parameters<NightDeps["scout"]>[0]): Promise<Suggestion[]> {
    let late = false;
    let paid = false;
    let timer: NodeJS.Timeout | undefined;
    const limit = new Promise<never>((_done, fail) => {
      timer = setTimeout(() => {
        late = true;
        if (!paid) args.onCost({ source: "claude", model: SCOUT_MODEL, usd: UNKNOWN_USD });
        fail(new Error("the scout did not answer within 5 minutes"));
      }, SCOUT_LIMIT);
    });
    // ponytail: what a given-up call reports afterwards is dropped; the guess stands for it.
    const counted = (cost: Cost) => {
      if (late) return;
      paid = true;
      args.onCost(cost);
    };
    try {
      return await Promise.race([deps.scout({ ...args, onCost: counted }), limit]);
    } finally {
      clearTimeout(timer);
    }
  }

  /** The four teams ask at the same time; their answers are then applied in team order, so arrival order does not matter. */
  async function swarmRound(): Promise<void> {
    const round = state.rounds ?? 0;
    const squares = TEAMS.map((team, i) => {
      const { targetId, angle } = state.map.teams[team]!;
      // more moves than teams, so no two teams have the same one
      return { team, targetId, angle, chaos: CHAOS_MOVES[(round + i) % CHAOS_MOVES.length]! };
    });
    note("swarm round", {
      teams: Object.fromEntries(squares.map(({ team, targetId, angle }) => [team, { targetId, angle }])),
    });
    const triedByAll = [...state.triedByAll];
    const calls = await Promise.all(
      squares.map(async (square) => {
        const { team, targetId, angle, chaos } = square;
        const began = new Date(deps.now()).toISOString();
        const times = () => ({ began, ended: new Date(deps.now()).toISOString() });
        try {
          const t = byId.get(targetId)!;
          const rules = [
            ...deps.rulesFor(t, t.base).map((e) => `### ${e.source}, ${e.heading}\n${e.text}`),
            own ? "" : heldLine(t, deps.hasRules),
          ].filter(Boolean).join("\n\n");
          const source = readFileSync(join(config.targetSrcDir, t.sourceFile), "utf8");
          const missed = missedLines(state.survey, t.fn);
          const code = missed.length
            ? `${source}\n\nPlanted bugs that the existing tests did not notice:\n${missed.join("\n")}`
            : source;
          const suggestions = await askScout({
            target: t,
            angle,
            chaos,
            rules,
            code,
            tried: [],
            triedByAll: [...triedByAll],
            onInvalid: ({ why }) => note("invalid suggestion", { team, why }),
            onCost,
          });
          const valid = suggestions.flatMap(({ input, reason }) => {
            const checked = checkSuggestion(t, input);
            if (!checked.ok) note("invalid suggestion", { team, why: checked.reason });
            const why = typeof reason === "string" ? reason.slice(0, 500) : "";
            return checked.ok ? [{ input: checked.input, why }] : [];
          });
          return { ...square, ...times(), t, valid };
        } catch (error) {
          note("error", { team, reason: message(error) });
          return { ...square, ...times(), failed: true as const };
        }
      }),
    );

    // a round lost to the network changes nothing and is asked again
    if (calls.every((call) => "failed" in call) && !(await isOnline())) {
      await waitForNetwork();
      return;
    }
    offline = false;

    // Nothing is saved until persist() below: a kill leaves the whole round done or not done.
    const at = deps.now();
    const found: Work[][] = [];
    for (const call of calls) {
      const { team, targetId, angle, began, ended } = call;
      const move = call.chaos.id;
      if ("failed" in call) {
        note("scout", { team, targetId, angle, move, failed: true, began, ended });
        continue;
      }
      const { t, valid } = call;
      note("scout", { team, targetId, angle, move, suggestions: valid.length, began, ended });
      const mine: Work[] = [];
      found.push(mine);
      const usable = valid.filter(({ input }) => held(team, t, input, (state.unheld ??= {})));
      // so that no team suggests them again
      const left = valid.filter((suggestion) => !usable.includes(suggestion));
      state.triedByAll = [...state.triedByAll, ...left.map(({ input }) => `${targetId} ${JSON.stringify(input)}`)].slice(-MAX_TRIED);
      // an answer with nothing usable is still a try that found nothing
      for (const suggestion of usable.length ? usable : [null]) {
        const key = suggestion === null ? null : regionKey(t, suggestion.input);
        const fresh = key !== null && !seen(key) ? key : null;
        const result = record(state.map, { team, targetId, angle, key: fresh, at });
        state.map = result.state;
        if (suggestion !== null) {
          const { input, why } = suggestion;
          const origin: CaseSource = { source: "swarm", team, angle, move, ...(why ? { why } : {}) };
          if (result.isNew) mine.push({ targetId, input, origin });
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
      // back on the square the call was made on, so that every planned move below starts from there
      state.map = moveTeam(state.map, team, { targetId, angle });
    }
    // The guided design: after every call, on to the least explored square, chosen from the one the call was made on.
    for (const call of calls) {
      if ("failed" in call) continue;
      const { team, targetId, angle } = call;
      const to = nextSquare(state.map, team);
      state.map = moveTeam(state.map, team, to);
      note("next square", { team, from: { targetId, angle }, to });
    }
    // taken in turns between the teams, with the suspicious ones in front
    const turns: Work[] = [];
    for (let i = 0; found.some((mine) => i < mine.length); i++) {
      turns.push(...found.flatMap((mine) => mine.slice(i, i + 1)));
    }
    state.queue.push(...(await suspiciousFirst(turns)));
    state.dryRound = !state.queue.length;
    state.rounds = round + 1;
    persist();

    // nothing to run at all, or every call failed: wait, so that rounds do not spin
    const nothingLeft = state.dryRound && state.boundaryPos >= boundaries.length;
    if (nothingLeft || calls.every((call) => "failed" in call)) {
      await deps.sleep(Math.max(1, Math.min(nothingLeft ? MINUTE : MINUTE / 2, end - deps.now())));
    }
  }

  /** Why the real function's answer to this input deserves an early look, if it does. */
  async function suspicion({ targetId, input }: Work): Promise<string | undefined> {
    const t = byId.get(targetId)!;
    try {
      const result = await deps.runTarget({ modulePath: resolve(target.dir, target.modulePath), fn: t.fn, input });
      if (result.status === "timeout") return "it timed out";
      if (result.status === "error") return `it threw: ${result.message.slice(0, 200)}`;
      return isOdd(result, t.field) ? "the result is odd" : undefined;
    } catch (error) {
      note("error", { reason: `trying a suggestion: ${message(error)}` });
      return undefined;
    }
  }

  async function suspiciousFirst(turns: Work[]): Promise<Work[]> {
    const why: (string | undefined)[] = [];
    let next = 0;
    const worker = async () => {
      while (next < turns.length) {
        const i = next++;
        why[i] = await suspicion(turns[i]!);
      }
    };
    await Promise.all(Array.from({ length: RUNS_AT_ONCE }, worker));
    turns.forEach(({ targetId, input, origin }, i) => {
      if (why[i] === undefined) return;
      const t = byId.get(targetId)!;
      const id = caseId({ targetCommit: target.commit, fn: t.fn, input, field: t.field });
      note("looks suspicious", { caseId: id, team: origin.team, targetId, input, why: why[i] });
    });
    return [...turns.filter((_work, i) => why[i] !== undefined), ...turns.filter((_work, i) => why[i] === undefined)];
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
      return { targetId, input, origin: { source: "boundary" } };
    }
    return undefined;
  }

  /** Swarm cases first, one boundary case after every four; a new round only once none waits. */
  function nextWork(): Work | undefined {
    const due = state.swarmSinceBoundary >= SWARM_PER_BOUNDARY || (!state.queue.length && state.dryRound);
    const boundary = due ? nextBoundary() : undefined;
    if (boundary) {
      state.swarmSinceBoundary = 0;
      state.dryRound = false;
      return boundary;
    }
    const work = state.queue.shift();
    if (work) state.swarmSinceBoundary++;
    return work;
  }

  async function step(): Promise<void> {
    if (state.current) return finishCurrent();
    const elapsed = deps.now() - state.startedAt;
    const pace = config.limitUsd * (elapsed / planned) + 2;
    // the writer's share is never spent on cases
    if (spend.canSpend(1 + WRITER_HOLD_USD) && spend.total() < pace) {
      const work = nextWork();
      if (work) {
        endIdle();
        begin(work);
        persist();
        return finishCurrent();
      }
      // A round starts on an empty queue and adds at most 20, so the queue never reaches 24.
      const round = TEAMS.length * CALL_USD;
      if (spend.canSpend(round + WRITER_HOLD_USD) && spend.total() + round <= pace) {
        endIdle();
        return swarmRound();
      }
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
        bySource: tally(state.results),
        coverage: coverage(state.map),
        // ponytail: reads the whole log each round; fine for one night's log.
        events: readLog(logFile).slice(-20),
      }),
    );
  }

  const totals = () => ({ totalUsd: spend.total(), limitUsd: config.limitUsd });
  const reportFile = join(stateDir, "report.md");
  /** Our program's short version stands in until the night ends. */
  // ponytail: reads every record and the whole log each round; fine for one night.
  function standIn(): void {
    const records = loadRecords(stateDir, state);
    save(reportFile, writeReport(state, records, totals(), readLog(logFile), null, true));
  }

  try {
    restore(surveyOptions);
  } catch (error) {
    note("error", { reason: `restoring the survey copy: ${message(error)}` });
  }
  // no function with rules: nothing to do but report it
  while (deps.targets.length && (state.current || deps.now() < end)) {
    try {
      await step();
      persist();
      progress();
      standIn();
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
    await reportRun({
      state,
      stateDir,
      log: readLog(logFile),
      spend,
      writer: deps.writer,
      note,
      to: reportFile,
      file: join(stateDir, "writer.json"),
    });
  } catch (error) {
    note("error", { reason: `report: ${message(error)}` });
    try {
      // not the stand-in, which says the night is still running
      save(reportFile, writeReport(state, loadRecords(stateDir, state), totals(), readLog(logFile)));
    } catch {
      // already logged
    }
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
  const { RASHOMON_GITHUB_TOKEN: githubToken = "" } = process.env;
  delete process.env.RASHOMON_GITHUB_TOKEN;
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
    await runNight(config, {}, { anthropicKey, sonarToken, githubToken });
    process.exit(0);
  } catch (error) {
    console.error(`the night failed (${error instanceof Error ? error.name : "error"}); see the run's log`);
    const reason = redacted(error instanceof Error ? error.message : String(error), [anthropicKey, sonarToken, githubToken]);
    log(config.logFile, { event: "night failed", reason });
    process.exit(1);
  }
}
