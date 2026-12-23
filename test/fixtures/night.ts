// A night with a fake case and a short clock. Run directly, it is the child of the watchdog test.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { caseId } from "../../src/case-id.ts";
import type { CaseRecord } from "../../src/case-workflow.ts";
import { runNight, type Config, type NightDeps, type RunCase } from "../../src/night.ts";
import { newSurvey } from "../../src/survey.ts";
import type { TargetFn } from "../../src/targets/hmrc.ts";

export const TARGETS: TargetFn[] = ["one", "two", "three", "four", "five"].map((id) => ({
  id,
  fn: id,
  signature: `${id}(input: { income: number }): number`,
  sourceFile: "src/tax.ts",
  field: "",
  params: { income: { kind: "number", limits: [100] } },
  base: { income: 50 },
}));

export function makeConfig(root: string, more: Partial<Config> = {}): Config {
  mkdirSync(join(root, "source/src"), { recursive: true });
  writeFileSync(join(root, "source/src/tax.ts"), "// code\n");
  return {
    target: { repo: "me/fork", projectKey: "me_fork", dir: join(root, "target"), modulePath: "dist/tax.js", commit: "a".repeat(40) },
    stateDir: join(root, "state"),
    logFile: join(root, "log.jsonl"),
    spendFile: join(root, "spend.jsonl"),
    limitUsd: 10,
    hours: 1,
    publish: false,
    targetSrcDir: join(root, "source"),
    surveyDir: join(root, "survey"),
    seed: 1,
    ...more,
  };
}

/** A case that finished, saved where runCase saves it. */
export function finished(args: Parameters<RunCase>[0], more: Partial<CaseRecord> = {}): CaseRecord {
  const identity = { targetCommit: args.target.commit, fn: args.fn.fn, input: args.input, field: args.fn.field };
  const done: CaseRecord = {
    case: { id: caseId(identity), ...identity },
    status: "checked",
    reason: "publishing is off",
    answers: [],
    real: { status: "value", value: 1 },
    ...more,
  };
  const dir = join(args.stateDir, done.case.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "outcome.json"), JSON.stringify(done));
  return done;
}

/** A clock that only moves when the night sleeps or a fake says so. */
export function fakeDeps(replaced: Partial<NightDeps> = {}) {
  const clock = { at: 1_000_000 };
  const deps: NightDeps = {
    targets: TARGETS,
    now: () => clock.at,
    sleep: async (ms) => void (clock.at += ms),
    rulesFor: () => [],
    hasRules: () => true,
    scout: async () => [],
    runTarget: async () => ({ status: "value", value: 1 }),
    surveyStep: async () => ({ ...newSurvey(), done: true }),
    online: async () => true,
    runCase: async (args) => {
      clock.at += 10 * 60_000;
      return finished(args);
    },
    ...replaced,
  };
  return { clock, deps };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // the folder it is started in: no path comes from an argument
  const root = process.cwd();
  const effects = join(root, "effects");
  let skipped = 0;
  await runNight(makeConfig(root), {
    ...fakeDeps().deps,
    now: () => Date.now() + skipped,
    runCase: async (args) => {
      const first = !existsSync(effects);
      appendFileSync(effects, `${JSON.stringify(args.input)} ${args.fn.fn}\n`);
      // the first try never returns: the test kills the process here
      if (first) await new Promise(() => setInterval(() => {}, 1000));
      skipped += 2 * 3_600_000;
      return finished(args);
    },
  });
  if (!readFileSync(join(root, "state/report.md"), "utf8")) process.exit(1);
  process.exit(0);
}
