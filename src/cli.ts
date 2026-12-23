import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { runCase } from "./case-workflow.ts";

// Taken out of the environment before anything is spawned.
const { ANTHROPIC_API_KEY: anthropicKey = "", SONARQUBE_API_KEY: sonarToken = "" } = process.env;
delete process.env.ANTHROPIC_API_KEY;
delete process.env.SONARQUBE_API_KEY;

const USAGE =
  "usage: node src/cli.ts case --target <target.json> --fn <fn.json> --input '<json>' --state <dir> --log <file> [--publish]";

try {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      target: { type: "string" },
      fn: { type: "string" },
      input: { type: "string" },
      state: { type: "string" },
      log: { type: "string" },
      publish: { type: "boolean", default: false },
    },
  });
  const { target, fn, input, state, log, publish } = values;
  if (positionals.join(" ") !== "case" || !target || !fn || input === undefined || !state || !log) {
    throw new Error(USAGE);
  }
  if (!anthropicKey) throw new Error("ANTHROPIC_API_KEY is not set");
  if (publish && !sonarToken) throw new Error("SONARQUBE_API_KEY is not set");

  const done = await runCase({
    target: JSON.parse(readFileSync(target, "utf8")),
    fn: JSON.parse(readFileSync(fn, "utf8")),
    input: JSON.parse(input),
    stateDir: state,
    logFile: log,
    publish,
    anthropicKey,
    sonarToken,
  });
  console.log(`case ${done.case.id}: ${done.status}`);
  console.log(done.reason);
  if (done.real) console.log(`code: ${JSON.stringify(done.real)}`);
  for (const answer of done.answers) {
    console.log(`${answer.model}: ${answer.status === "answer" ? JSON.stringify(answer.value) : answer.status}`);
  }
  if (done.prUrl) console.log(done.prUrl);
  process.exitCode = done.status === "failed" ? 1 : 0;
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
