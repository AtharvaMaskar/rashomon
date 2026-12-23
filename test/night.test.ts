import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { scriptedModel } from "@future-agi/omega-core/testing";
import { createScout } from "../src/scout.ts";
import { metered, parseConfig, readLog, runNight, type NightDeps } from "../src/night.ts";
import { createSpend, type Cost } from "../src/spend.ts";
import { newSurvey } from "../src/survey.ts";
import { fakeDeps, finished, makeConfig, TARGETS } from "./fixtures/night.ts";

function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "rashomon-night-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const events = (name: string) => readLog(join(root, "log.jsonl")).filter((e) => e.event === name);
  const report = () => readFileSync(join(root, "state/report.md"), "utf8");
  return { root, events, report };
}

test("a night runs cases until the hours are up and writes progress and the report", async (t) => {
  const { root, events, report } = setup(t);
  const state = await runNight(makeConfig(root), fakeDeps().deps);
  assert.equal(state.results.length, 6);
  assert.equal(events("started").length, 1);
  assert.equal(events("finished").length, 1);
  const progress = JSON.parse(readFileSync(join(root, "state/progress.json"), "utf8"));
  assert.deepEqual(progress.counts, { checked: 6 });
  assert.ok(progress.events.length <= 20);
  assert.match(report(), /## Done\n- case /);
});

test("the spending limit survives a restart", async (t) => {
  const { root, events } = setup(t);
  const config = makeConfig(root);
  createSpend(config.spendFile, 10).add({ source: "claude", model: "m", usd: 9.5 });
  let cases = 0;
  const { deps } = fakeDeps({ runCase: async (args) => (cases++, finished(args)) });
  const first = await runNight(config, deps);
  assert.equal(cases, 0);
  assert.equal(events("idle: waiting for budget").length, 1);
  assert.equal(events("idle ended").length, 1);
  const again = await runNight(config, deps);
  assert.equal(cases, 0);
  assert.equal(again.startedAt, first.startedAt);
  assert.equal(events("restarted").length, 1);
});

test("spending ahead of time sends work to the survey", async (t) => {
  const { root, events } = setup(t);
  const order: string[] = [];
  const { clock, deps } = fakeDeps();
  const state = await runNight(makeConfig(root), {
    ...deps,
    runCase: async (args) => {
      args.onCost({ source: "claude", model: "m", usd: 4 });
      order.push("case");
      return finished(args);
    },
    surveyStep: async (survey) => {
      clock.at += 6 * 60_000;
      order.push("survey");
      const bug = { file: "src/tax.ts", fns: ["one"], label: "line 1", outcome: "missed" as const };
      return { ...survey, results: [...survey.results, bug] };
    },
  });
  // 4 dollars is above 10 * 0 + 2: the next paid case waits until more than a fifth of the hour has passed
  assert.deepEqual(order.slice(0, 5), ["case", "survey", "survey", "survey", "case"]);
  assert.equal(events("survey").length, state.survey.results.length);
  // none starts once less than the reserve is left
  assert.equal(order.filter((what) => what === "case").length, 3);
});

test("a stuck team is moved and logged", async (t) => {
  const { root, events } = setup(t);
  const seen: string[][] = [];
  const { clock, deps } = fakeDeps({
    scout: async ({ target, tried }) => {
      clock.at += 10 * 60_000; // once the boundaries run out, only scouts move the clock
      seen.push(tried);
      return [{ input: target.base, reason: "again" }];
    },
  });
  const state = await runNight(makeConfig(root, { hours: 20 }), deps);
  assert.ok(events("repeat").length >= 5);
  assert.ok(events("stuck").length >= 1);
  const [move] = events("move");
  assert.notDeepEqual(move!.from, move!.to);
  assert.ok(Object.keys(state.map.squares).length > 4);
  assert.ok(seen.some((tried) => tried.length > 0));
});

test("three errors make a failed case and the night goes on", async (t) => {
  const { root, events, report } = setup(t);
  let bad = "";
  const waits: number[] = [];
  const { clock, deps } = fakeDeps();
  const runCase: NightDeps["runCase"] = async (args) => {
    const key = JSON.stringify([args.fn.fn, args.input]);
    bad ||= key;
    if (key === bad) throw new Error("boom\n# not a heading [x](http://e)");
    return deps.runCase(args);
  };
  const state = await runNight(makeConfig(root), {
    ...deps,
    runCase,
    sleep: async (ms) => void (waits.push(ms), (clock.at += ms)),
  });
  assert.deepEqual(waits.slice(0, 2), [30_000, 60_000]);
  assert.equal(events("case error").length, 3);
  assert.equal(state.results[0]!.status, "failed");
  assert.ok(state.results.length > 1);
  const wrong = report().split("## Went wrong")[1]!.split("## Not checked")[0]!;
  assert.match(wrong, /- case .*`boom # not a heading \[x\]\(http:\/\/e\)`/);
  assert.ok(!report().includes("\n# not"));
});

test("a step that runCase reports as failed is tried again", async (t) => {
  const { root } = setup(t);
  let calls = 0;
  const { deps } = fakeDeps();
  const state = await runNight(makeConfig(root, { hours: 0.1 }), {
    ...deps,
    runCase: async (args) => (++calls === 1 ? finished(args, { status: "failed", real: null }) : deps.runCase(args)),
  });
  assert.equal(calls, 2);
  assert.deepEqual(state.results.map((r) => r.status), ["checked"]);
});

test("the report asks at most five questions", async (t) => {
  const { root, report } = setup(t);
  const { clock, deps } = fakeDeps();
  const answer = { model: "m", status: "answer" as const, value: 2, excerpt: 1, quote: "a rule", reason: "" };
  await runNight(makeConfig(root), {
    ...deps,
    runCase: async (args) => {
      clock.at += 7 * 60_000;
      return finished(args, { status: "question", reason: "split", answers: [answer, answer, answer] });
    },
  });
  const asked = report().split("## Needs your answer")[1]!.split("## Went wrong")[0]!;
  assert.equal(asked.match(/^- case /gm)!.length, 5);
  assert.equal(asked.match(/the code returned `1`/g)!.length, 5);
  assert.match(asked, /quoting `a rule`/);
  assert.match(asked, /And 4 more\./);
  const headings = report().match(/^## .*/gm);
  assert.deepEqual(headings, [
    "## Done",
    "## Needs your approval",
    "## Needs your answer",
    "## Went wrong",
    "## Not checked",
    "## Numbers",
  ]);
});

test("an error outside a case does not end the night", async (t) => {
  const { root, events } = setup(t);
  const { deps } = fakeDeps({
    scout: async () => {
      throw new Error("scout down");
    },
    surveyStep: async () => ({ ...newSurvey(), done: true }),
  });
  const state = await runNight(makeConfig(root), deps);
  assert.ok(events("error").some((e) => e.reason === "scout down"));
  assert.ok(state.results.length > 1);
});

test("scout replies are priced", async () => {
  const provider = scriptedModel({
    id: "scripted",
    turns: [{ content: '{"suggestions":[]}', usage: { inputTokens: 1_000_000, outputTokens: 100_000 } }],
  });
  const costs: Cost[] = [];
  const suggest = createScout({ providers: [metered(provider, (cost) => costs.push(cost))], model: "scripted" });
  await suggest({ target: TARGETS[0]!, angle: "money", rules: "", code: "", tried: [] });
  assert.deepEqual(costs.map((c) => c.usd), [5.25]);
});

test("a bad config is refused", (t) => {
  const { root } = setup(t);
  const config = makeConfig(root);
  assert.deepEqual(parseConfig(config), config);
  for (const bad of [{ limitUsd: "10" }, { hours: 0 }, { seed: 1.5 }, { publish: "yes" }, { target: {} }]) {
    assert.throws(() => parseConfig({ ...config, ...bad }), /config/);
  }
});
