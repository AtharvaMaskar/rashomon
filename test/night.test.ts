import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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
      args.onCost!({ source: "claude", model: "m", usd: 4 });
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
  const { clock, deps } = fakeDeps({
    scout: async ({ target }) => {
      clock.at += 10 * 60_000; // once the boundaries run out, only scouts move the clock
      return Array(5).fill({ input: target.base, reason: "again" });
    },
  });
  const state = await runNight(makeConfig(root, { hours: 20 }), deps);
  assert.ok(events("repeat").length >= 5);
  assert.ok(events("stuck").length >= 1);
  const [move] = events("move");
  assert.notDeepEqual(move!.from, move!.to);
  assert.ok(Object.keys(state.map.squares).length > 4);
});

test("after each scout call the team moves on, and scouts see every team's latest inputs", async (t) => {
  const { root, events } = setup(t);
  const seen: { tried: string[]; triedByAll: string[] }[] = [];
  let income = 1000;
  const { clock, deps } = fakeDeps({
    scout: async ({ tried, triedByAll }) => {
      clock.at += 60_000;
      seen.push({ tried, triedByAll: triedByAll! });
      return Array.from({ length: 5 }, () => ({ input: { income: income++ }, reason: "secret reason" }));
    },
  });
  // cases take no time here, so the clock moves with the scouts alone
  await runNight(makeConfig(root), { ...deps, runCase: async (args) => finished(args) });
  const moves = events("next square");
  assert.equal(moves.length, events("scout").length);
  for (const move of moves) assert.notDeepEqual(move.from, move.to);
  // the second team sees what the first one suggested, inputs only
  assert.deepEqual(seen[1]!.tried, []);
  assert.equal(seen[1]!.triedByAll.length, 5);
  assert.match(seen[1]!.triedByAll[0]!, /^\w+ \{"income":1000\}$/);
  assert.equal(seen.at(-1)!.triedByAll.length, 150);
  assert.ok(seen.at(-1)!.triedByAll.at(-1)!.includes(String(income - 6)));
});

test("a case that kills the process every time is given up after 6 starts", async (t) => {
  const { root } = setup(t);
  const stateFile = join(root, "state/night.json");
  let snapshot = "";
  const { deps } = fakeDeps();
  await runNight(makeConfig(root, { hours: 0.1 }), {
    ...deps,
    runCase: async (args) => {
      snapshot ||= readFileSync(stateFile, "utf8"); // what a kill here would leave behind
      return deps.runCase(args);
    },
  });
  const left = JSON.parse(snapshot);
  assert.equal(left.current.starts, 1);

  for (const [starts, status, runs] of [[5, "checked", 1], [6, "failed", 0]] as const) {
    writeFileSync(stateFile, JSON.stringify({ ...left, current: { ...left.current, starts } }));
    let ran = 0;
    const again = await runNight(makeConfig(root, { hours: 0.1 }), {
      ...deps,
      runCase: async (args) => {
        if (JSON.stringify(args.input) === JSON.stringify(left.current.input)) ran++;
        return deps.runCase(args);
      },
    });
    assert.equal(again.results.find((r) => r.id === left.current.id)!.status, status);
    assert.equal(ran, runs);
  }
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

test("the report groups untried squares, shortens rule gaps and names the models", async (t) => {
  const { root, report } = setup(t);
  const { clock, deps } = fakeDeps();
  await runNight(makeConfig(root, { hours: 3 }), {
    ...deps,
    runCase: async (args) => ((clock.at += 7 * 60_000), finished(args, { status: "gap", reason: "no rule" })),
    scout: async () => {
      throw new Error("no scouts"); // leaves every square untried
    },
  });
  const notChecked = report().split("## Not checked")[1]!.split("## Numbers")[0]!;
  assert.equal(notChecked.match(/no written rule found/g)!.length, 15);
  assert.match(notChecked, /- and \d+ more with no written rule/);
  assert.match(notChecked, /- never tried: one, angles money, time, people, order\n/);
  assert.match(report(), /differ only in a combined total/);
  assert.match(report(), /claude-opus-5-6, claude-sonnet-5-6, claude-fable-5-2/);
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
  assert.deepEqual(costs.map((c) => c.usd), [3.5]);
});

test("a bad config is refused", (t) => {
  const { root } = setup(t);
  const config = makeConfig(root);
  assert.deepEqual(parseConfig(config), config);
  for (const bad of [{ limitUsd: "10" }, { hours: 0 }, { seed: 1.5 }, { publish: "yes" }, { target: {} }]) {
    assert.throws(() => parseConfig({ ...config, ...bad }), /config/);
  }
});
