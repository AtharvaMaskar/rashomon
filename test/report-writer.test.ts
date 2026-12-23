import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { scriptedModel } from "@future-agi/omega-core/testing";
import { readLog, runNight, type NightState } from "../src/night.ts";
import { createWriter, guard, reportRun, type Writer } from "../src/report-writer.ts";
import { facts, type Writing } from "../src/report.ts";
import { createSpend, type Cost } from "../src/spend.ts";
import { fakeDeps, finished, makeConfig } from "./fixtures/night.ts";

const answer = {
  model: "m",
  status: "answer" as const,
  value: 12_570.4,
  excerpt: 1,
  quote: "The allowance is £12,570.40",
  reason: "<img src=x> | [click](http://evil) `tick`\n# heading",
};

/** A night with one open question, one matched case and many without a rule. */
async function night(t: TestContext, writer?: Writer) {
  const root = mkdtempSync(join(tmpdir(), "rashomon-writer-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const config = makeConfig(root);
  let n = 0;
  const { deps } = fakeDeps({ writer });
  const run = () =>
    runNight(config, {
      ...deps,
      runCase: async (args) => {
        await deps.runCase(args);
        const status = (["question", "checked"] as const)[n++] ?? "gap";
        return finished(args, { status, answers: [answer, answer, answer], real: { status: "value", value: 1 } });
      },
    });
  const state = await run();
  const report = () => readFileSync(join(root, "state/report.md"), "utf8");
  const events = (name: string) => readLog(config.logFile).filter((e) => e.event === name);
  return { root, config, state, run, report, events };
}

const factsOf = (state: NightState) => facts(state, [], { totalUsd: 1, limitUsd: 10 }, []);
const question = (state: NightState) => state.results.find((r) => r.status === "question")!.id;

const good = (caseId: string, more: Partial<Writing> = {}): Writing => ({
  opening: "The crew checked the code. One case is a question. It waits for you.",
  findings: [{ caseId, title: "Which amount is right", story: "The readers disagree.", whyItMatters: "Tax.", whatToDo: "Answer it." }],
  confirmed: "No tests were added.",
  unknown: "The rules left some cases open.",
  tomorrow: "Answer the question.",
  ...more,
});

/** Replies in turn, each from the facts in the prompt, and keeps the prompts. */
function scripted(...replies: ((caseId: string) => unknown)[]) {
  const prompts: string[] = [];
  const writer: Writer = async ({ prompt, onCost }) => {
    prompts.push(prompt);
    onCost({ source: "claude", model: "claude-opus-5-6", usd: 0.1 });
    const id = /"caseId":"(\w+)"[^}]*"status":"needs your answer"/.exec(prompt)![1]!;
    return replies[Math.min(prompts.length, replies.length) - 1]!(id);
  };
  return { writer, prompts };
}

test("a number not in the facts is caught, asked again, and then our own words are used", async (t) => {
  const { writer, prompts } = scripted((id) => good(id, { confirmed: "We saved £987,654." }));
  const { report, config, events } = await night(t, writer);
  assert.equal(prompts.length, 2);
  assert.match(prompts[1]!, /confirmed has numbers that are not in the facts: 987654/);
  assert.match(report(), /Written by our program: the writer's version was not available or did not pass its checks\./);
  assert.doesNotMatch(report(), /987/);
  assert.equal(events("writer: refused").length, 2);
  assert.equal(createSpend(config.spendFile, 10).total(), 0.2);
});

test("a good second try is used, and markup from a model stays text", async (t) => {
  const { writer } = scripted(
    () => ({}),
    (id) => good(id, { confirmed: "<b>Nothing</b> was [added]." }),
  );
  const { report } = await night(t, writer);
  const [text, exact] = report().split("<details>");
  assert.match(text!, /The words are by a Claude model; the facts, tables and links are by our program\./);
  assert.ok(text!.includes("\\<b\\>Nothing\\</b\\> was \\[added\\]."));
  assert.ok(text!.includes("because `<img src=x> \\| [click](http://evil) 'tick' # heading` |"));
  assert.doesNotMatch(report(), /^# heading/m);
  assert.match(exact!, /```+json\n\{/);
});

test("a restart does not call the writer again", async (t) => {
  const { writer, prompts } = scripted((id) => good(id));
  const { run, report, config } = await night(t, writer);
  const first = report();
  await run();
  assert.equal(prompts.length, 1);
  assert.match(report(), /Which amount is right/);
  assert.match(first, /Which amount is right/);
  assert.equal(createSpend(config.spendFile, 10).total(), 0.1);
});

test("the guard refuses unknown and missing cases, links, words and lengths", async (t) => {
  const { state } = await night(t);
  const data = factsOf(state);
  const id = question(state);
  assert.deepEqual(guard(good(id), data), []);
  const said = (value: unknown) => guard(value, data).join("\n");
  assert.match(said(good("ffffffffffff")), /"ffffffffffff" is unknown[^]*needs a finding/);
  assert.match(said(good(id, { findings: [] })), new RegExp(`case ${id} needs a finding`));
  const twice = good(id);
  assert.match(said({ ...twice, findings: [...twice.findings, ...twice.findings] }), /repeated/);
  for (const [text, fault] of [
    ["See www.example.org today.", /has a link/],
    ["It was verified.", /"verified"/],
    ["It is proven.", /"proven"/],
    ["There were ninety.", /not in the facts: 90/],
    ["About 5k was lost.", /short form/],
    ["a".repeat(2000), /longer than/],
  ] as const) {
    assert.match(said(good(id, { confirmed: text })), fault);
  }
  assert.match(said(good(id, { opening: "Quiet." })), /3 to 5 sentences/);
});

test("amounts may be rounded, grouped, or set apart within one case", async (t) => {
  const { root, state } = await night(t);
  const record = JSON.parse(readFileSync(join(root, "state/cases", question(state), "outcome.json"), "utf8"));
  const data = facts(state, [record], { totalUsd: 1, limitUsd: 10 }, []);
  const text = "The code gives 1. The readers say 12,570.4, or 12,570. The gap is 12,569.4.";
  assert.deepEqual(guard(good(question(state), { confirmed: text }), data), []);
});

test("counts add up to all cases", async (t) => {
  const { state } = await night(t);
  const data = factsOf(state);
  const grouped = data.noRule.reduce((sum, g) => sum + g.count, 0);
  assert.ok(grouped > 0);
  assert.equal(data.cases.length + grouped, data.counts.cases);
  const { testsAdded, matchedNoTestAdded, needsApproval, needsAnswer, noRule, failed, fromScouts, fromEdgeRules } = data.counts;
  assert.equal(testsAdded + matchedNoTestAdded + needsApproval + needsAnswer + noRule + failed, data.counts.cases);
  assert.equal(fromScouts + fromEdgeRules, data.counts.cases);
});

test("without money or network the report is ours, and writing it again leaves the original", async (t) => {
  const { root, config, state, report } = await night(t);
  const original = report();
  const to = join(root, "state/report-new.md");
  const again = (writer: Writer, limit: number) =>
    reportRun({
      state,
      stateDir: config.stateDir,
      log: [],
      spend: createSpend(config.spendFile, limit),
      writer,
      note: () => {},
      to,
    });
  let calls = 0;
  await again(async () => ++calls, 0.01);
  assert.equal(calls, 0);
  await again(async () => {
    calls++;
    throw new TypeError("fetch failed", { cause: Object.assign(new Error("x"), { code: "ENOTFOUND" }) });
  }, 10);
  assert.equal(calls, 1);
  assert.match(readFileSync(to, "utf8"), /did not pass its checks/);
  assert.equal(report(), original);
  assert.equal(existsSync(join(root, "state/writer.json")), false);
});

test("the writer's call is priced", async () => {
  const reply = good("abc");
  const provider = scriptedModel({
    id: "scripted",
    turns: [{ content: JSON.stringify(reply), usage: { inputTokens: 1_000_000, outputTokens: 100_000 } }],
  });
  const costs: Cost[] = [];
  const writer = createWriter({ providers: [provider] });
  assert.deepEqual(await writer({ prompt: "facts", maxTokens: 100, onCost: (c) => costs.push(c) }), reply);
  assert.deepEqual(costs, [{ source: "claude", model: "claude-opus-5-6", usd: 6 }]);
});
