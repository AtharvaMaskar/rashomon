// A tiny target repository and fake outside effects. Run directly, it is the child of the crash test.
import { execFileSync } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runCase, type Deps, type Fn, type Target } from "../../src/case-workflow.ts";

export const SOURCE = `export function tax({ income }: { income: number }) {
  return band(income);
}
function band(amount: number) {
  return amount * 0.2;
}
`;
export const FIXED = SOURCE.replace("amount * 0.2", "amount * 0.25");
export const INPUT = { income: 12345 };
export const REAL = 2469;
export const FN: Fn = { fn: "tax", signature: "tax(input: { income: number }): number", sourceFile: "src/tax.ts", field: "" };
const RULES = `# Tax

## \`tax(input)\`

Tax is one fifth of income.

## Formatting and rounding output

For example, an income of 12345 gives 2469.
`;

// only the system's own folders, never the PATH of the environment
const env = { ...process.env, PATH: "/usr/bin:/bin" };

export function makeTarget(root: string): Target {
  const dir = join(root, "target");
  mkdirSync(join(dir, "src"), { recursive: true });
  mkdirSync(join(dir, "node_modules"));
  writeFileSync(join(dir, "node_modules/installed"), "");
  writeFileSync(join(dir, ".gitignore"), "node_modules/\n");
  writeFileSync(join(dir, "src/tax.ts"), SOURCE);
  writeFileSync(join(dir, "RULES.md"), RULES);
  const git = (...args: string[]) => execFileSync("git", args, { cwd: dir, env, encoding: "utf8" }).trim();
  git("init", "-q");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@users.noreply.github.com");
  git("add", ".");
  git("-c", "commit.gpgsign=false", "commit", "-q", "-m", "target");
  return {
    repo: "me/fork",
    projectKey: "me_fork",
    dir,
    modulePath: "dist/tax.js",
    commit: git("rev-parse", "HEAD"),
    rulesFile: "RULES.md",
  };
}

export const effects = (root: string): string[] => {
  const file = join(root, "effects");
  return existsSync(file) ? readFileSync(file, "utf8").trim().split("\n") : [];
};

/** Each call adds a line to the effects file; those named in `hang` (comma separated) never return. */
export function fakes(root: string, hang?: string): Deps {
  const effect = async (line: string) => {
    appendFileSync(join(root, "effects"), `${line}\n`);
    if (hang?.split(",").includes(line)) await new Promise(() => setInterval(() => {}, 1000));
  };
  const pr = { number: 7, state: "OPEN", url: "https://github.com/me/fork/pull/7" };
  return {
    runTarget: async ({ modulePath }) => {
      // a rebuilt planted bug: the result changes unless the code that computes it is intact
      if (modulePath === join(root, "mutant.js")) {
        const source = readFileSync(modulePath, "utf8");
        const intact = source.includes("return band(income)") && source.includes("amount * 0.2;");
        return { status: "value", value: intact ? REAL : 1 };
      }
      await effect("run_target");
      return { status: "value", value: REAL };
    },
    ask: async (index) => {
      await effect(`ask ${index + 1}`);
      return { model: `model-${index + 1}`, status: "answer", value: REAL, excerpt: 1, quote: "one fifth", reason: "" };
    },
    writeTest: async ({ workdir, expectedFile }) => {
      await effect("write_test");
      mkdirSync(dirname(join(workdir, expectedFile)), { recursive: true });
      writeFileSync(join(workdir, expectedFile), "// a test\n");
      return { ok: true, files: [expectedFile], costNote: "" };
    },
    writeFix: async ({ workdir, sourceFile, expectedFile }) => {
      await effect("write_fix");
      writeFileSync(join(workdir, sourceFile), FIXED);
      writeFileSync(join(workdir, expectedFile), "// a test\n");
      return { ok: true, files: [sourceFile, expectedFile], costNote: "" };
    },
    // For a match: passes on the real code, and only a bug in the helper makes it fail.
    // With the fix in place it passes; a fix's test then fails on the original.
    runJest: async (workdir, file) => {
      await effect(file ? "jest" : "suite");
      const source = readFileSync(join(workdir, FN.sourceFile), "utf8");
      const fixing = effects(root).includes("write_fix");
      return {
        passed: source === (fixing ? FIXED : SOURCE),
        assertionFailed: fixing ? source === SOURCE : !source.includes("amount * 0.2"),
        detail: "",
      };
    },
    format: async () => {},
    buildMutant: ({ source }) => {
      writeFileSync(join(root, "mutant.js"), source);
      return join(root, "mutant.js");
    },
    stopLeftover: async () => false,
    viewPr: async () => ({
      state: "OPEN",
      baseRefName: "main",
      headRefOid: readFileSync(join(root, "head"), "utf8"),
      files: [{ path: readFileSync(join(root, "added"), "utf8"), deletions: 0 }],
    }),
    waitForChecks: async () => ({ status: "passed" }),
    openPrOnce: async ({ workdir, files, title }) => {
      if (!effects(root).includes("pr created")) {
        const git = (...args: string[]) => execFileSync("git", args, { cwd: workdir, env });
        git("add", "--", ...files);
        git("-c", "commit.gpgsign=false", "commit", "-q", "-m", title);
        writeFileSync(join(root, "head"), String(git("rev-parse", "HEAD")).trim());
        writeFileSync(join(root, "added"), files.find((path) => path.endsWith(".test.ts"))!);
        await effect("pr created");
      }
      return pr;
    },
    waitForGate: async () => {
      await effect("gate");
      return "OK";
    },
    mergePr: async () => effect("merge"),
  };
}

export const options = (root: string, target: Target) => ({
  target,
  fn: FN,
  input: INPUT,
  stateDir: join(root, "state"),
  logFile: join(root, "log.jsonl"),
  publish: true,
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  // started in the case's folder, so no path comes from an argument
  const root = process.cwd();
  const hang = process.argv[2]!;
  const target = JSON.parse(readFileSync(join(root, "target.json"), "utf8"));
  await runCase({ ...options(root, target), deps: fakes(root, hang) });
}
