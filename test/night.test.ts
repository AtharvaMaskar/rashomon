import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { functionModel, scriptedModel } from "@future-agi/omega-core/testing";
import { CHAOS_MOVES, createScout } from "../src/scout.ts";
import { parseConfig, readLog, runNight, type NightDeps } from "../src/night.ts";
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
  assert.match(report(), /^# Rashomon night report, \d{4}-\d\d-\d\d\n\nWritten by our program: /);
  assert.match(report(), /6 matched with no test added/);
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

test("after each scout round the teams move on, and scouts see every team's latest inputs", async (t) => {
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
  // one round's teams all see the same; the next round sees what they suggested, inputs only
  assert.deepEqual(seen[1]!.tried, []);
  assert.deepEqual(seen[3]!.triedByAll, []);
  assert.equal(seen[4]!.triedByAll.length, 20);
  assert.match(seen[4]!.triedByAll[0]!, /^\w+ \{"income":1000\}$/);
  assert.equal(seen.at(-1)!.triedByAll.length, 150);
  assert.ok(seen.at(-1)!.triedByAll.at(-1)!.includes(String(income - 21)));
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
  assert.deepEqual(waits.slice(0, 2), [60_000, 300_000]);
  assert.equal(events("case error").length, 3);
  assert.equal(state.results[0]!.status, "failed");
  assert.ok(state.results.length > 1);
  const wrong = report().split("## What went wrong")[1]!.split("## Tomorrow")[0]!;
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

test("the report shows every question with each witness's answer", async (t) => {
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
  const asked = report().split("## Needs your answer")[1]!.split("## Added to the code")[0]!;
  assert.equal(asked.match(/^### /gm)!.length, 9);
  assert.equal(asked.match(/\| The code gives \| `£1` \|/g)!.length, 9);
  assert.match(asked, /\| The quoted rule \| `a rule` from `not recorded` \|/);
  const headings = report().match(/^## .*/gm);
  assert.deepEqual(headings, [
    "## Needs your approval",
    "## Needs your answer",
    "## Added to the code",
    "## The rules don't say",
    "## What went wrong",
    "## Tomorrow",
    "## The numbers",
  ]);
});

test("the report groups untried squares and rule gaps and names the models", async (t) => {
  const { root, report } = setup(t);
  const { clock, deps } = fakeDeps();
  await runNight(makeConfig(root, { hours: 3 }), {
    ...deps,
    runCase: async (args) => ((clock.at += 7 * 60_000), finished(args, { status: "gap", reason: "no rule" })),
    scout: async () => {
      throw new Error("no scouts"); // leaves every square untried
    },
  });
  const unsaid = report().split("## The rules don't say")[1]!.split("## What went wrong")[0]!;
  assert.match(unsaid, /- `one`: \d+ with no written rule, for example case /);
  const notChecked = report().split("Not checked:")[1]!.split("<details>")[0]!;
  assert.match(notChecked, /- never tried: one, angles money, time, people, order\n/);
  assert.match(report(), /differ only in a combined total/);
  assert.match(report(), /claude-opus-5-6, claude-sonnet-5-6, claude-fable-5-2/);
});

test("cases without held rules are neither queued nor run, and are logged and counted", async (t) => {
  const { root, events, report } = setup(t);
  const { deps } = fakeDeps();
  const rules: string[] = [];
  const state = await runNight(makeConfig(root), {
    ...deps,
    targets: TARGETS.map((target) => ({
      ...target,
      params: { ...target.params, taxYear: { kind: "choice" as const, values: ["2022/23", "2025/26"] } },
      base: { income: 50, taxYear: "2025/26" },
    })),
    hasRules: (_target, input) => (input as { taxYear?: string }).taxYear !== "2022/23",
    scout: async (args) => (rules.push(args.rules), [{ input: { income: 7, taxYear: "2022/23" }, reason: "old" }]),
    runCase: async (args) => {
      assert.notEqual((args.input as { taxYear?: string }).taxYear, "2022/23");
      return deps.runCase(args);
    },
  });
  assert.ok(state.results.every((r) => r.origin.source === "boundary"));
  assert.match(rules[0]!, /tax years: 2025\/26\.$/);
  const left = events("no rules held");
  assert.ok(left.some((e) => e.team === "team-1" && e.year === "2022/23" && e.country === "England/NI/Wales"));
  assert.ok(left.some((e) => e.team === "boundary"));
  assert.equal(Object.values(state.unheld!).reduce((a, b) => a + b), left.length);
  assert.match(report(), new RegExp(`Not checked:\\n\\n- ${left.length} suggested or boundary cases left out, no rules held: \\w+ 2022/23: \\d`));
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

test("a scout that never answers is given up after 5 minutes, at a guessed price", { timeout: 10_000 }, async (t) => {
  const { root, events } = setup(t);
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let calls = 0;
  const { clock, deps } = fakeDeps({
    scout: () => {
      if (++calls % 4 === 0) {
        setImmediate(() => {
          clock.at += 5 * 60_000;
          t.mock.timers.tick(5 * 60_000);
        });
      }
      return new Promise<never>(() => {});
    },
  });
  const config = makeConfig(root, { hours: 0.1 });
  await runNight(config, deps);
  assert.equal(events("scout").filter((e) => e.failed).length, calls);
  assert.ok(calls >= 4);
  assert.ok(Math.abs(createSpend(config.spendFile, 10).total() - calls * 0.05) < 1e-9);
  assert.equal(events("finished").length, 1);
});

test("a 10-minute outage costs no case its attempts", async (t) => {
  const { root, events } = setup(t);
  const { clock, deps } = fakeDeps();
  const back = clock.at + 10 * 60_000;
  const down = () => clock.at < back;
  const state = await runNight(makeConfig(root), {
    ...deps,
    online: async () => !down(),
    runCase: async (args) => {
      if (down()) throw new Error("fetch failed");
      return deps.runCase(args);
    },
    scout: async () => {
      if (down()) throw new Error("fetch failed");
      return [];
    },
  });
  assert.equal(events("waiting for the network").length, 1);
  assert.equal(events("case error").length, 0);
  assert.ok(state.results.length > 0);
  assert.ok(state.results.every((r) => r.status === "checked"));
});

test("a network still down when the night ends ends the night", async (t) => {
  const { root, events } = setup(t);
  const { deps } = fakeDeps({
    online: async () => false,
    scout: async () => spread(),
    runCase: async () => {
      throw new Error("fetch failed");
    },
  });
  const state = await runNight(makeConfig(root), deps);
  assert.equal(events("waiting for the network").length, 1);
  assert.equal(state.results.length, 1);
  assert.match(state.results[0]!.reason, /network was down/);
});

test("a case given up after its pull request was opened keeps the link", async (t) => {
  const { root } = setup(t);
  const url = "https://github.com/me/fork/pull/7";
  const { deps } = fakeDeps();
  const state = await runNight(makeConfig(root, { hours: 0.1 }), {
    ...deps,
    runCase: async (args) => {
      const { case: theCase } = finished({ ...args, stateDir: join(root, "elsewhere") });
      writeFileSync(join(args.stateDir, theCase.id, "open_pr.json"), JSON.stringify({ url }));
      throw new Error("gate: no answer");
    },
  });
  assert.equal(state.results[0]!.status, "failed");
  assert.equal(state.results[0]!.prUrl, url);
});

test("a failed scout call is guessed at unless the API refused it or was never reached", async () => {
  const cost = async (error: Error) => {
    const provider = functionModel({
      id: "scripted",
      respond: () => {
        throw error;
      },
    });
    const costs: Cost[] = [];
    const suggest = createScout({ providers: [provider], model: "scripted", onCost: (c) => costs.push(c) });
    await assert.rejects(suggest({ target: TARGETS[0]!, angle: "money", rules: "", code: "", tried: [] }));
    return costs.map((c) => c.usd);
  };
  assert.deepEqual(await cost(new Error("the stream was cut")), [0.05]);
  assert.deepEqual(await cost(Object.assign(new Error("refused"), { status: 529 })), []);
  const refused = Object.assign(new Error("connect"), { code: "ECONNREFUSED" });
  assert.deepEqual(await cost(new TypeError("fetch failed", { cause: refused })), []);
});

test("scout replies are priced", async () => {
  const provider = scriptedModel({
    id: "scripted",
    turns: [{ content: '{"suggestions":[]}', usage: { inputTokens: 1_000_000, outputTokens: 100_000 } }],
  });
  const costs: Cost[] = [];
  const suggest = createScout({ providers: [provider], model: "scripted", onCost: (cost) => costs.push(cost) });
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

/** A suggestion for each of five different regions. */
const spread = () => [50, 200, 100, 0, -1].map((income) => ({ input: { income }, reason: "why this" }));
const readState = (root: string) => JSON.parse(readFileSync(join(root, "state/night.json"), "utf8"));
/** In the first round each team has its own angle, in team order. */
const FIRST = ["money", "time", "people", "order"];

/** Scouts that all wait for each other and then answer in the order given. */
function together(order: number[], answer: (team: number) => ReturnType<typeof spread>, clock: { at: number }) {
  const waiting: (() => void)[] = [];
  return (async ({ angle, onCost }) => {
    const team = FIRST.indexOf(angle);
    onCost({ source: "claude", model: "m", usd: 0.01 });
    await new Promise<void>((resolve) => {
      waiting[team] = resolve;
      if (waiting.filter(Boolean).length === 4) {
        const release = waiting.splice(0);
        order.forEach((i, n) => setTimeout(release[i]!, n * 5));
      }
    });
    clock.at += 1000;
    return answer(team);
  }) satisfies NightDeps["scout"];
}

/** One round only: the first case ends the night. */
async function oneRound(root: string, order: number[], answer: (team: number) => ReturnType<typeof spread>) {
  const { clock, deps } = fakeDeps();
  let before: ReturnType<typeof readState>;
  await runNight(makeConfig(root), {
    ...deps,
    scout: together(order, answer, clock),
    runCase: async (args) => {
      before = readState(root);
      clock.at += 3_600_000;
      return finished(args);
    },
  });
  return before!;
}

test("the four calls overlap, and the answers are applied in team order", { timeout: 10_000 }, async (t) => {
  const one = setup(t);
  const two = setup(t);
  const forward = await oneRound(one.root, [0, 1, 2, 3], spread);
  const reverse = await oneRound(two.root, [3, 2, 1, 0], spread);
  assert.deepEqual(reverse, forward);
  // taken in turns: the first case is team 1's, and the others follow one team at a time
  assert.equal(forward.current.origin.team, "team-1");
  assert.deepEqual(forward.queue.slice(0, 4).map((w: any) => w.origin.team), ["team-2", "team-3", "team-4", "team-1"]);
  assert.equal(two.events("swarm round").length, 1);
  assert.deepEqual(Object.keys(two.events("swarm round")[0]!.teams as object), ["team-1", "team-2", "team-3", "team-4"]);
  const calls = two.events("scout");
  assert.deepEqual(calls.map((e) => e.team), ["team-1", "team-2", "team-3", "team-4"]);
  const latestStart = Math.max(...calls.map((e) => Date.parse(String(e.began))));
  assert.ok(calls.every((e) => Date.parse(String(e.ended)) > latestStart));
});

test("one failed call does not lose the others'", { timeout: 10_000 }, async (t) => {
  const { root, events } = setup(t);
  const state = await oneRound(root, [0, 1, 2, 3], (team) => {
    if (team === 1) throw new Error("team down");
    return spread();
  });
  assert.equal(state.queue.length, 14);
  assert.ok(events("error").some((e) => e.team === "team-2" && e.reason === "team down"));
  assert.equal(events("scout").filter((e) => e.failed).length, 1);
});

test("a round cut off by a kill runs again: nothing is added twice and the spending stays", async (t) => {
  // the abandoned round would hold its real 5-minute timer
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { root, events } = setup(t);
  const config = makeConfig(root);
  const { clock, deps } = fakeDeps();
  let answered = 0;
  let cut = () => {};
  const threeAnswered = new Promise<void>((resolve) => (cut = resolve));
  // never awaited: the fourth call never returns, so nothing more is written, as after a kill
  void runNight(config, {
    ...deps,
    scout: async ({ angle, onCost }) => {
      onCost({ source: "claude", model: "m", usd: 0.01 });
      if (angle === "order") return new Promise<never>(() => {});
      if (++answered === 3) cut();
      return spread();
    },
  });
  await threeAnswered;
  t.mock.timers.reset();
  assert.deepEqual(readState(root).queue, []);
  assert.equal(createSpend(config.spendFile, 10).total(), 0.04);

  const again = await oneRound(root, [0, 1, 2, 3], spread);
  const inputs = [again.current, ...again.queue].map((w: any) => `${w.targetId} ${w.input.income}`);
  assert.equal(inputs.length, 20);
  assert.equal(new Set(inputs).size, 20);
  assert.equal(events("swarm round").length, 2);
  assert.ok(Math.abs(createSpend(config.spendFile, 10).total() - 0.08) < 1e-9);
});

test("a round waits until the money for four calls fits", async (t) => {
  const { root, events } = setup(t);
  const config = makeConfig(root);
  createSpend(config.spendFile, 10).add({ source: "claude", model: "m", usd: 8.2 });
  const later = fakeDeps({ scout: async () => spread() });
  later.clock.at = 0;
  await runNight(config, later.deps);
  assert.ok(events("swarm round").length >= 1);

  // 0.3 is left under the limit beside the writer's 0.5: less than four calls, though more than nothing
  const tight = setup(t);
  const other = makeConfig(tight.root);
  createSpend(other.spendFile, 10).add({ source: "claude", model: "m", usd: 9.2 });
  await runNight(other, fakeDeps().deps);
  assert.equal(tight.events("swarm round").length, 0);
});

test("four swarm cases, then one boundary case, and a new round once none waits", async (t) => {
  const { root, events } = setup(t);
  let income = 0;
  const ran: string[] = [];
  const { deps } = fakeDeps();
  const state = await runNight(makeConfig(root, { hours: 5 }), {
    ...deps,
    scout: async () => spread().map((s) => ({ ...s, input: { income: s.input.income + income++ / 1000 } })),
    runCase: async (args) => deps.runCase(args),
  });
  for (const e of events("case finished")) ran.push(e.source === "swarm" ? String(e.team) : "boundary");
  assert.deepEqual(ran.slice(0, 10), [
    "team-1", "team-2", "team-3", "team-4", "boundary",
    "team-1", "team-2", "team-3", "team-4", "boundary",
  ]);
  assert.ok(state.queue.length < 24);
});

test("each case keeps where it came from across a restart, and the report sets the two side by side", async (t) => {
  const { root, events, report } = setup(t);
  const stateFile = join(root, "state/night.json");
  let snapshot = "";
  const { deps } = fakeDeps({ scout: async () => spread() });
  await runNight(makeConfig(root, { hours: 0.1 }), {
    ...deps,
    runCase: async (args) => {
      snapshot ||= readFileSync(stateFile, "utf8"); // what a kill here would leave behind
      return deps.runCase(args);
    },
  });
  writeFileSync(stateFile, snapshot);
  const state = await runNight(makeConfig(root), {
    ...deps,
    runCase: async (args) => ({ ...(await deps.runCase(args)), outcome: "match" }),
  });
  const origin = { source: "swarm", team: "team-1", angle: "money", move: "extreme", why: "why this" };
  const first = state.results[0]!;
  assert.deepEqual(first.origin, origin);
  assert.deepEqual(JSON.parse(readFileSync(join(root, "state/cases", first.id, "source.json"), "utf8")), origin);
  const line = events("case finished").findLast((e) => e.caseId === first.id)!;
  assert.deepEqual({ source: line.source, team: line.team, angle: line.angle, move: line.move, why: line.why }, origin);
  const boundary = state.results.find((r) => r.origin.source === "boundary")!;
  assert.deepEqual(boundary.origin, { source: "boundary" });
  const count = (source: string) => state.results.filter((r) => r.origin.source === source).length;
  assert.ok(report().includes(`| cases | ${count("swarm")} | ${count("boundary")} |`), report());
  const progress = JSON.parse(readFileSync(join(root, "state/progress.json"), "utf8"));
  assert.equal(progress.bySource.boundary.cases, count("boundary"));
});

test("each round turns the chaos moves, no two teams share one, and a restart goes on from there", async (t) => {
  const { root, events } = setup(t);
  const stateFile = join(root, "state/night.json");
  const asked: string[] = [];
  const night = async () => {
    const { deps } = fakeDeps({
      scout: async ({ chaos }) => {
        asked.push(chaos!.id);
        return [];
      },
    });
    // every round finds nothing, so a 10-minute boundary case follows each one
    await runNight(makeConfig(root, { hours: 0.3 }), deps);
  };
  await night();
  const before = readState(root).rounds;
  assert.ok(before >= 2);
  // a later start, with the night's hours not yet used up
  writeFileSync(stateFile, JSON.stringify({ ...readState(root), startedAt: 1_000_000 }));
  await night();
  assert.ok(readState(root).rounds > before);

  const ids = CHAOS_MOVES.map((m) => m.id);
  const logged = events("scout").map((e) => e.move);
  assert.deepEqual(logged, asked);
  for (let round = 0; round * 4 < logged.length; round++) {
    const moves = logged.slice(round * 4, round * 4 + 4);
    assert.deepEqual(moves, [0, 1, 2, 3].map((team) => ids[(round + team) % 5]), `round ${round}`);
    assert.equal(new Set(moves).size, 4);
  }
});

test("a state file without a round count still loads", async (t) => {
  const { root, events } = setup(t);
  await runNight(makeConfig(root, { hours: 0.05 }), fakeDeps().deps);
  const { rounds, ...old } = readState(root);
  writeFileSync(join(root, "state/night.json"), JSON.stringify({ ...old, startedAt: 1_000_000 }));
  const count = events("scout").length;
  await runNight(makeConfig(root, { hours: 0.05 }), fakeDeps().deps);
  assert.equal(events("scout")[count]!.move, "extreme");
});

test("functions changed today come first: the first squares and the boundary order", async (t) => {
  const targets = TARGETS.map((target) => (target.id === "four" ? { ...target, sourceFile: "src/new.ts" } : target));
  const night = async (more: object) => {
    const { root, events, report } = setup(t);
    const config = makeConfig(root, more);
    writeFileSync(join(root, "source/src/new.ts"), "// new\n");
    const { deps } = fakeDeps();
    await runNight(config, { ...deps, targets });
    const teams = events("swarm round")[0]!.teams as Record<string, { targetId: string }>;
    const cases = events("case finished").map((e) => readState(root).results.find((r: any) => r.id === e.caseId).targetId);
    return { first: teams["team-1"]!.targetId, cases, logged: events("changed today"), report: report() };
  };
  const changed = await night({ changedFiles: ["src/new.ts", "README.md"] });
  assert.equal(changed.first, "four");
  assert.deepEqual(changed.cases.slice(0, 3), ["four", "four", "four"]);
  assert.deepEqual(changed.logged.map((e) => e.functions), [["four"]]);
  assert.match(changed.report, /^Changed today, checked first: `four`\.$/m);

  const plain = await night({});
  assert.equal(plain.first, "one");
  assert.deepEqual(plain.logged, []);
  assert.doesNotMatch(plain.report, /Changed today/);
  assert.throws(() => parseConfig({ ...makeConfig(setup(t).root), changedFiles: "src/new.ts" }), /changedFiles/);
});

test("suspicious suggestions go first, at most 4 tried at once, and the order survives a restart", async (t) => {
  const { root, events } = setup(t);
  const { clock, deps } = fakeDeps();
  let running = 0;
  let most = 0;
  const runTarget: NightDeps["runTarget"] = async ({ fn, input }) => {
    most = Math.max(most, ++running);
    await new Promise((resolve) => setTimeout(resolve, 2));
    running--;
    const { income } = input as { income: number };
    if (fn === "two" && income === 200) return { status: "error", message: "boom" };
    if (fn === "three" && income === -1) return { status: "value", value: -1 };
    if (fn === "four" && income === 50) return { status: "timeout" };
    return { status: "value", value: 1 };
  };
  let saved: ReturnType<typeof readState>;
  await runNight(makeConfig(root), {
    ...deps,
    runTarget,
    scout: together([0, 1, 2, 3], spread, clock),
    runCase: async (args) => {
      saved = readState(root); // what a kill here would leave behind
      clock.at += 3_600_000;
      return finished(args);
    },
  });
  assert.equal(most, 4);
  const name = (work: any) => `${work.targetId} ${work.input.income}`;
  const order = [saved!.current, ...saved!.queue].map(name);
  const turns = [50, 200, 100, 0, -1].flatMap((income) => ["one", "two", "three", "four"].map((id) => `${id} ${income}`));
  const odd = ["four 50", "two 200", "three -1"];
  assert.deepEqual(order, [...odd, ...turns.filter((what) => !odd.includes(what))]);
  assert.deepEqual(
    events("looks suspicious").map((e) => [e.team, e.why]),
    [["team-4", "it timed out"], ["team-2", "it threw: boom"], ["team-3", "the result is odd"]],
  );
  assert.equal(events("looks suspicious")[0]!.caseId, saved!.current.id);

  writeFileSync(join(root, "state/night.json"), JSON.stringify(saved));
  const ran: string[] = [];
  // its own clock, back within the night's hour
  const later = fakeDeps();
  await runNight(makeConfig(root), {
    ...later.deps,
    runCase: async (args) => {
      ran.push(`${args.fn.fn} ${(args.input as { income: number }).income}`);
      return later.deps.runCase(args);
    },
  });
  // four swarm cases, then a boundary case in its usual place, then the saved order goes on
  assert.deepEqual([...ran.slice(0, 4), ran[5]], order.slice(0, 5));
});

test("the GitHub token is in no log line, and its absence is said", async (t) => {
  const token = "not-a-real-token";
  const said = async (githubToken: string) => {
    const { root, events } = setup(t);
    await runNight(makeConfig(root, { hours: 0.1 }), fakeDeps().deps, { githubToken });
    assert.ok(!readFileSync(join(root, "log.jsonl"), "utf8").includes(token));
    return events("using the computer's own GitHub login").length;
  };
  assert.equal(await said(token), 0);
  assert.equal(await said(""), 1);
});
