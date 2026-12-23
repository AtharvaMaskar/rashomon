// Compares two swarm designs out of "apart" (ours, moved by the map when stuck), "guided" (ours, sees all inputs,
// moved after every call) and "together" (shares everything, moves itself).
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { isObject } from "./boundaries.ts";
import { ANGLES, moveTeam, newMap, nextSquare, record, regionKey, type Angle, type MapState, type Square } from "./map.ts";
import { loadExcerpts } from "./rules.ts";
import { loadRun } from "./runs.ts";
import { createScout } from "./scout.ts";
import { HMRC, type TargetFn } from "./targets/hmrc.ts";
import type { Json } from "./types.ts";

const SWARMS = ["apart", "together", "guided"] as const;
type Swarm = (typeof SWARMS)[number];
const FIRST_TEST: Swarm[] = ["apart", "together"];
const NAMES: Record<Swarm, string> = {
  apart: "apart (ours, first design)",
  together: "together (ordinary)",
  guided: "guided (ours, second design)",
};
const TEAMS = ["red", "green", "blue"];
const CALLS = 20;
const RUNS = 3;
/** What `--test` runs: the designs and the folder under runs/ that holds its records. */
export const TESTS: Record<string, { designs: Swarm[]; folder: string }> = {
  "1": { designs: FIRST_TEST, folder: "basin-comparison" },
  "2": { designs: ["guided", "together"], folder: "swarm-comparison-2" },
};
const WAITS = [5_000, 20_000];

export type Scout = ReturnType<typeof createScout>;
type CallId = Square & { time: string; swarm: Swarm; run: number; call: number; team: string };
export type SuggestionLine = CallId & { input: Json; key: string | null; isNew: boolean };
/** Closes a call. A call without this line did not finish and is done again. */
export type CallLine = CallId & { status: "ok" | "failed"; next?: Square };
export type Line = SuggestionLine | CallLine;

const isCall = (line: Line): line is CallLine => "status" in line;
const callName = ({ swarm, run, call }: CallId) => `${swarm}|${run}|${call}`;

function parseLine(text: string): Line | undefined {
  try {
    const line: unknown = JSON.parse(text);
    if (!isObject(line)) return undefined;
    const { swarm, run, call, team, targetId, angle, status, key, isNew } = line;
    const ok =
      (SWARMS as readonly unknown[]).includes(swarm) &&
      Number.isInteger(run) &&
      Number.isInteger(call) &&
      TEAMS.includes(team as string) &&
      typeof targetId === "string" &&
      (ANGLES as readonly unknown[]).includes(angle) &&
      (status === "ok" ||
        status === "failed" ||
        ((key === null || typeof key === "string") && typeof isNew === "boolean" && "input" in line));
    return ok ? (line as unknown as Line) : undefined;
  } catch {
    return undefined; // a line cut off by a stop
  }
}

/** The lines of finished calls. Anything else is removed from the file, so it cannot be counted twice. */
function loadLines(file: string): Line[] {
  if (!existsSync(file)) return [];
  const all = readFileSync(file, "utf8").split("\n").flatMap((text) => parseLine(text) ?? []);
  const finished = new Set(all.filter(isCall).map(callName));
  const lines = all.filter((line) => finished.has(callName(line)));
  writeFileSync(`${file}.tmp`, toJsonl(lines));
  renameSync(`${file}.tmp`, file);
  return lines;
}

const toJsonl = (lines: Line[]) => lines.map((line) => `${JSON.stringify(line)}\n`).join("");

type RunState = {
  map: MapState;
  tried: Record<string, string[]>;
  shared: string[];
  at: Record<string, Square>;
};

/** Takes one finished call into the run, both live and when starting again. Returns isNew for each suggestion. */
function apply(
  state: RunState,
  swarm: Swarm,
  { team, targetId, angle, time, next }: CallId & { next?: Square },
  suggestions: { input: Json; key: string | null }[],
): boolean[] {
  let moved = false;
  const news = suggestions.map(({ input, key }) => {
    const result = record(state.map, { team, targetId, angle, key, at: time });
    state.map = result.state;
    const text = `${targetId} ${JSON.stringify(input)}`;
    state.shared.push(`${team} | ${angle} | ${text}`);
    if (swarm === "apart" && result.moved) {
      moved = true;
      state.tried[team] = [];
    }
    if (!moved) state.tried[team]!.push(text);
    return result.isNew;
  });
  if (swarm === "guided") {
    // record() may have moved the team within this call; choose from the square the call was made on.
    state.map = moveTeam(state.map, team, { targetId, angle });
    const to = nextSquare(state.map, team);
    state.map = moveTeam(state.map, team, to);
    state.at[team] = to;
  } else if (swarm === "apart") {
    const holder = state.map.teams[team]!;
    // The rest of the call was made on the old square, so it does not count against the new one.
    if (moved) holder.dry = 0;
    state.at[team] = { targetId: holder.targetId, angle: holder.angle };
  } else if (next) state.at[team] = next;
  return news;
}

function sharedText(targets: TargetFn[], earlier: string[]): string {
  return [
    "All teams see what every team has suggested.",
    `Functions (targetId):\n${targets.map((t) => t.id).join("\n")}`,
    `Angles: ${ANGLES.join(", ")}`,
    `Earlier suggestions of all teams (team | angle | function input):\n${earlier.join("\n") || "(nothing yet)"}`,
    "In the field next, choose the function (targetId) and angle that you will work on in your next turn.",
  ].join("\n\n");
}

export async function basinRun({
  out,
  suggest,
  code,
  rules,
  targets = HMRC,
  calls = CALLS,
  runs = RUNS,
  designs = FIRST_TEST,
  sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
}: {
  out: string;
  suggest: Scout;
  code: (target: TargetFn) => string;
  rules: (target: TargetFn) => string;
  targets?: TargetFn[];
  calls?: number;
  runs?: number;
  designs?: Swarm[];
  sleep?: (ms: number) => Promise<unknown>;
}) {
  mkdirSync(out, { recursive: true });
  const file = join(out, "suggestions.jsonl");
  const lines = loadLines(file);
  // Otherwise another comparison's summary would be overwritten and its calls passed off as fresh ones.
  if (lines.some((l) => !designs.includes(l.swarm))) throw new Error("the out folder holds another comparison");

  async function runSwarm(swarm: Swarm) {
    for (let run = 1; run <= runs; run++) {
      const map = newMap(TEAMS, targets);
      const state: RunState = { map, tried: {}, shared: [], at: {} };
      for (const team of TEAMS) {
        state.tried[team] = [];
        state.at[team] = { targetId: map.teams[team]!.targetId, angle: map.teams[team]!.angle };
      }
      for (let call = 1; call <= calls; call++) {
        const done = lines.filter((l) => l.swarm === swarm && l.run === run && l.call === call);
        const end = done.find(isCall);
        if (end) {
          apply(state, swarm, end, done.filter((l): l is SuggestionLine => !isCall(l)));
          continue;
        }
        const team = TEAMS[(call - 1) % TEAMS.length]!;
        const { targetId, angle } = state.at[team]!;
        const target = targets.find((t) => t.id === targetId)!;
        const args = {
          target,
          angle: angle as Angle,
          rules: rules(target),
          code: code(target),
          tried: [...state.tried[team]!],
          // Each shared line is "team | angle | function input"; only the last part is passed on.
          triedByAll: swarm === "guided" ? state.shared.map((line) => line.split(" | ").slice(2).join(" | ")) : undefined,
          shared: swarm === "together" ? sharedText(targets, state.shared) : undefined,
        };

        let status: CallLine["status"] = "failed";
        let found: { input: Json; key: string | null }[] = [];
        let next: Square | undefined;
        for (let attempt = 0; status === "failed" && attempt <= WAITS.length; attempt++) {
          if (attempt) await sleep(WAITS[attempt - 1]!);
          // ponytail: invalid inputs are counted before the valid ones of the same call, not in the reply's order.
          const invalid: typeof found = [];
          next = undefined;
          try {
            const valid = await suggest({
              ...args,
              onInvalid: (bad) => invalid.push({ input: bad.input, key: null }),
              onNext: (square) => {
                if (args.shared !== undefined && targets.some((t) => t.id === square.targetId)) next = square;
              },
            });
            found = [...invalid, ...valid.map(({ input }) => ({ input, key: regionKey(target, input) }))];
            status = "ok";
          } catch (error) {
            // Only the error's name: a message from the network could quote a request and its key.
            console.error(`${swarm} run ${run} call ${call} failed: ${error instanceof Error ? error.name : "error"}`);
          }
        }
        if (status === "failed") next = undefined;

        const id: CallId = { time: new Date().toISOString(), swarm, run, call, team, targetId, angle };
        const news = apply(state, swarm, { ...id, next }, found);
        const added: Line[] = [
          ...found.map((s, i) => ({ ...id, ...s, isNew: news[i]! })),
          { ...id, status, ...(next ? { next } : {}) },
        ];
        appendFileSync(file, toJsonl(added));
        lines.push(...added);
      }
    }
  }

  await Promise.all(designs.map(runSwarm));
  const counted = lines.filter((l) => l.run <= runs && l.call <= calls);
  const summary = { callsPerRun: calls, runsPerSwarm: runs, ...summarise(counted, designs) };
  writeFileSync(join(out, "summary.json"), `${JSON.stringify(summary, null, 2)}\n`);
  writeFileSync(join(out, "summary.md"), toMarkdown(summary));
  return summary;
}

const MEASURES = [
  ["calls", "successful calls"],
  ["valid", "valid suggestions"],
  ["regions", "different regions"],
  ["squares", "squares touched"],
  ["repeatShare", "share of repeats"],
  ["topFunctionShare", "share in the most used function"],
  ["functions", "functions visited"],
] as const;
type Measures = Record<(typeof MEASURES)[number][0], number>;

function measure(lines: Line[]): Measures {
  const suggestions = lines.filter((l): l is SuggestionLine => !isCall(l));
  const valid = suggestions.filter((s) => s.key !== null);
  const perFunction = new Map<string, number>();
  for (const s of suggestions) perFunction.set(s.targetId, (perFunction.get(s.targetId) ?? 0) + 1);
  return {
    calls: lines.filter((l) => isCall(l) && l.status === "ok").length,
    valid: valid.length,
    regions: new Set(valid.map((s) => s.key)).size,
    squares: new Set(suggestions.map((s) => `${s.targetId}|${s.angle}`)).size,
    repeatShare: valid.length ? valid.filter((s) => !s.isNew).length / valid.length : 0,
    topFunctionShare: suggestions.length ? Math.max(...perFunction.values()) / suggestions.length : 0,
    functions: perFunction.size,
  };
}

export function summarise(lines: Line[], designs: Swarm[] = FIRST_TEST) {
  const of = (swarm: Swarm) => {
    const mine = lines.filter((l) => l.swarm === swarm);
    const runs = [...new Set(mine.map((l) => l.run))]
      .sort((a, b) => a - b)
      .map((run) => ({ run, ...measure(mine.filter((l) => l.run === run)) }));
    const mean = Object.fromEntries(
      MEASURES.map(([name]) => [name, runs.reduce((sum, r) => sum + r[name], 0) / (runs.length || 1)]),
    ) as Measures;
    return { mean, runs };
  };
  const swarms: Partial<Record<Swarm, ReturnType<typeof of>>> = Object.fromEntries(designs.map((d) => [d, of(d)]));
  const successful = designs.map((d) => swarms[d]!.runs.reduce((sum, r) => sum + r.calls, 0));
  const status = new Set(successful).size === 1 ? "complete" : "incomplete";
  return { status, swarms };
}

export function toMarkdown(summary: ReturnType<typeof summarise> & { callsPerRun: number; runsPerSwarm: number }): string {
  const designs = Object.keys(summary.swarms) as Swarm[];
  const show = (n: number, name: string) => (name.endsWith("Share") ? `${(n * 100).toFixed(1)}%` : String(Math.round(n * 100) / 100));
  const both = (measure: keyof Measures) => designs.map((d) => show(summary.swarms[d]!.mean[measure], measure)).join(" and ");
  const result = `On average, ${designs.map((d) => NAMES[d]).join(" and ")} reached ${both("regions")} different regions, had ${both("repeatShare")} repeats and visited ${both("functions")} functions, in that order.`;
  const rows = designs.flatMap((swarm) => {
    const { mean, runs } = summary.swarms[swarm]!;
    const name = NAMES[swarm];
    return [...runs.map((r) => [name, `run ${r.run}`, r] as const), [name, "mean", mean] as const].map(
      ([name, run, values]) => `| ${name} | ${run} | ${MEASURES.map(([m]) => show(values[m], m)).join(" | ")} |`,
    );
  });
  return [
    `# ${designs.map((d) => d[0]!.toUpperCase() + d.slice(1)).join(" against ")}`,
    `${TEAMS.length} teams, ${summary.callsPerRun} calls per swarm per run, ${summary.runsPerSwarm} runs of each swarm.`,
    ...(summary.status === "incomplete"
      ? ["**This comparison is incomplete: the two swarms ended with different numbers of successful calls.**"]
      : []),
    `${result} Three runs are a demonstration, not statistical proof.${designs.includes("apart") ? " The region measure is also what our swarm uses to notice repeats, so read it beside the other measures." : ""}`,
    [
      `| swarm | run | ${MEASURES.map(([, label]) => label).join(" | ")} |`,
      `|---|---|${"---|".repeat(MEASURES.length)}`,
      ...rows,
    ].join("\n"),
  ].join("\n\n") + "\n";
}

// The GOV.UK pages behind each source file; they have no headings naming a function, so they are given whole.
const PAGES: Record<string, string[]> = {
  "src/personalAllowance.ts": ["income-tax-rates"],
  "src/incomeTax.ts": ["income-tax-rates"],
  "src/nationalInsurance.ts": [2024, 2025, 2026].map((y) => `rates-and-thresholds-for-employers-${y}-to-${y + 1}`),
  "src/studentLoan.ts": ["repaying-your-student-loan"],
  "src/corporationTax.ts": ["corporation-tax-rates", "corporation-tax-marginal-relief"],
  "src/apprenticeshipLevy.ts": [2024, 2025, 2026].map((y) => `rates-and-thresholds-for-employers-${y}-to-${y + 1}`),
  "src/dividendTax.ts": ["tax-on-dividends"],
};

export function rulesFor(target: TargetFn): string {
  const read = (name: string) => readFileSync(new URL(`../rules/hmrc/${name}.md`, import.meta.url), "utf8");
  return [
    ...loadExcerpts(read("library-readme"), "library-readme.md", target.fn).map((e) => e.text),
    ...(PAGES[target.sourceFile] ?? []).map(read),
  ].join("\n\n");
}

async function main() {
  const { values } = parseArgs({ options: { test: { type: "string" }, run: { type: "string" } } });
  const chosen = values.test === "1" || values.test === "2" ? TESTS[values.test] : undefined;
  if (!chosen || !values.run) throw new Error("usage: node src/basin-run.ts --test <1|2> --run <name>");
  const src = (loadRun(values.run).config as { targetSrcDir?: unknown } | null)?.targetSrcDir;
  if (typeof src !== "string" || !src) throw new Error("config: targetSrcDir must be a non-empty string");
  const out = fileURLToPath(new URL(`../runs/${chosen.folder}`, import.meta.url));
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("ANTHROPIC_API_KEY is not set");
  // The folder may be the package (holding src/) or src/ itself. Read all files before spending any call.
  const sources = new Map(
    HMRC.map(({ sourceFile }) => {
      const path = join(src, sourceFile);
      return [sourceFile, readFileSync(existsSync(path) ? path : join(src, basename(sourceFile)), "utf8")];
    }),
  );
  const summary = await basinRun({
    out,
    suggest: createScout({ apiKey }),
    code: (target) => sources.get(target.sourceFile)!,
    rules: rulesFor,
    designs: chosen.designs,
  });
  console.log(`${summary.status}: wrote ${join(out, "summary.md")}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
