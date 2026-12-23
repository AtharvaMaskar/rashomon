// Free work: plant one bug at a time and see whether the target's own tests notice. No AI.
import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { exec, type Exec } from "./exec.ts";
import { plantBugsInFile } from "./planted-bug.ts";
import type { TargetFn } from "./targets/hmrc.ts";
import { pickEnv } from "./tirion.ts";

export type SurveyResult = { file: string; fns: string[]; label: string; outcome: "caught" | "missed" | "unknown" };
export type SurveyState = {
  baseline: boolean;
  next: number;
  done: boolean;
  /** Why no bug could be tried at all. */
  broken?: string;
  results: SurveyResult[];
};
/** `dir` is a built copy of the target that only the survey uses. */
export type SurveyOptions = { dir: string; targets: TargetFn[]; run?: Exec };

export const newSurvey = (): SurveyState => ({ baseline: false, next: 0, done: false, results: [] });

const backup = (path: string) => `${path}.rashomon-orig`;

/** Puts back any file a killed step left with a bug in it. */
export function restore({ dir, targets }: SurveyOptions): void {
  for (const { sourceFile } of targets) {
    const path = join(dir, sourceFile);
    if (existsSync(backup(path))) renameSync(backup(path), path);
  }
}

function bugs({ dir, targets }: SurveyOptions) {
  const found = new Map<string, { file: string; fns: string[]; label: string; source: string }>();
  for (const { sourceFile: file, fn } of targets) {
    for (const { label, source } of plantBugsInFile(readFileSync(join(dir, file), "utf8"), fn)) {
      const key = `${file}\n${source}`;
      const bug = found.get(key) ?? { file, fns: [], label, source };
      if (!bug.fns.includes(fn)) bug.fns.push(fn);
      found.set(key, bug);
    }
  }
  return [...found.values()];
}

/** The target's whole jest suite with the network denied. */
async function suite(dir: string, run: Exec): Promise<SurveyResult["outcome"]> {
  const temp = await mkdtemp(join(tmpdir(), "rashomon-survey-"));
  try {
    const report = join(temp, "report.json");
    const ran = await run(
      "/usr/bin/sandbox-exec",
      [
        "-p", "(version 1)(allow default)(deny network*)",
        join(dir, "node_modules/.bin/jest"),
        "--json", `--outputFile=${report}`, "--coverage=false", "--watchman=false",
      ],
      { cwd: dir, env: pickEnv("PATH", "HOME", "TMPDIR", "LANG"), timeoutMs: 120_000 },
    );
    // a bug that makes the tests hang has been noticed
    if (ran.timedOut) return "caught";
    try {
      const { success } = JSON.parse(await readFile(report, "utf8"));
      if (success === true && ran.code === 0) return "missed";
      // ponytail: a bug that only breaks the type check also counts as caught.
      if (success === false) return "caught";
    } catch {
      // no readable report
    }
    return "unknown";
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}

export async function surveyStep(state: SurveyState, options: SurveyOptions): Promise<SurveyState> {
  const { dir, run = exec } = options;
  restore(options);
  if (state.done) return state;
  if (!state.baseline) {
    // Without a passing suite every bug would look caught.
    if ((await suite(dir, run)) !== "missed") {
      return { ...state, done: true, broken: "the target's tests do not pass without a planted bug" };
    }
    return { ...state, baseline: true };
  }
  const all = bugs(options);
  const bug = all[state.next];
  if (!bug) return { ...state, done: true };

  const path = join(dir, bug.file);
  writeFileSync(`${backup(path)}.tmp`, readFileSync(path));
  renameSync(`${backup(path)}.tmp`, backup(path));
  let outcome: SurveyResult["outcome"];
  try {
    writeFileSync(path, bug.source);
    outcome = await suite(dir, run);
  } finally {
    restore(options);
    rmSync(`${backup(path)}.tmp`, { force: true });
  }
  const { file, fns, label } = bug;
  return {
    ...state,
    next: state.next + 1,
    done: state.next + 1 >= all.length,
    results: [...state.results, { file, fns, label, outcome }],
  };
}

/** The bugs in or near `fn` that its tests did not notice. */
export const missedLines = (state: SurveyState, fn: string): string[] =>
  state.results.filter((r) => r.outcome === "missed" && r.fns.includes(fn)).map((r) => `${r.file} ${r.label}`);
