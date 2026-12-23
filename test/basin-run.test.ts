import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { basinRun, rulesFor, summarise, toMarkdown, type Line, type Scout } from "../src/basin-run.ts";
import { buildScoutPrompt, type ScoutArgs } from "../src/scout.ts";
import { HMRC } from "../src/targets/hmrc.ts";

function folder(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "basin-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const read = (out: string): any[] =>
  readFileSync(join(out, "suggestions.jsonl"), "utf8").trim().split("\n").map((text) => JSON.parse(text));

// Always the same two inputs per function, so "apart" soon gets stuck and is moved.
function fake(seen: ScoutArgs[] = []): Scout {
  return async ({ onInvalid, onNext, ...args }) => {
    seen.push(args);
    onInvalid?.({ input: { marker: seen.length }, reason: "bad", why: "bad" });
    onNext?.({ targetId: HMRC[3]!.id, angle: "order" });
    return [{ input: { ...args.target.base }, reason: "same again" }];
  };
}

const go = (out: string, suggest: Scout, extra: object = {}) =>
  basinRun({ out, suggest, code: () => "CODE", rules: () => "RULES", calls: 9, runs: 2, sleep: async () => {}, ...extra });

test("both swarms get the same calls and starting squares, and apart sees only its own inputs", async (t) => {
  const out = folder(t);
  const seen: ScoutArgs[] = [];
  const summary = await go(out, fake(seen));
  assert.equal(summary.status, "complete");
  const lines = read(out);
  const ends = lines.filter((l) => l.status);
  const of = (swarm: string) => ends.filter((l) => l.swarm === swarm);
  assert.equal(of("apart").length, 18);
  assert.equal(of("together").length, 18);
  const start = (swarm: string) => of(swarm).slice(0, 3).map((l) => [l.team, l.targetId, l.angle]);
  assert.deepEqual(start("apart"), start("together"));

  // The marker is the number of the call that made the input, so it shows whose input a prompt holds.
  const teamOf = new Map(lines.filter((l) => l.input?.marker).map((l) => [l.input.marker, l.team]));
  const teams = ["red", "green", "blue"];
  seen.forEach((args, i) => {
    if (args.shared !== undefined) return;
    const own = teamOf.get(i + 1)!;
    assert.ok(teams.includes(own));
    for (const [, marker] of args.tried.join("\n").matchAll(/"marker":(\d+)/g)) {
      assert.equal(teamOf.get(Number(marker)), own);
    }
  });
  // apart was moved and started its list again; together went where it asked to.
  assert.ok(seen.some((a, i) => i > 8 && a.shared === undefined && a.tried.length === 0));
  assert.deepEqual([of("together")[3].targetId, of("together")[3].angle], [HMRC[3]!.id, "order"]);
  const last = seen.filter((a) => a.shared !== undefined).at(-1)!.shared!;
  for (const team of teams) assert.ok(last.includes(`${team} | `), team);
});

test("starting again repeats no call and ends like an unbroken run", async (t) => {
  const whole = folder(t);
  await go(whole, fake());
  const halved = folder(t);
  const lines = read(whole);
  const kept = lines.filter((l) => l.run === 1 && l.call <= 5);
  // Plus what a stop in the middle of a write leaves behind: a suggestion without its end, and half a line.
  const unfinished = lines.find((l) => l.run === 1 && l.call === 6 && !l.status);
  writeFileSync(join(halved, "suggestions.jsonl"), [...kept, unfinished].map((l) => `${JSON.stringify(l)}\n`).join(""));
  appendFileSync(join(halved, "suggestions.jsonl"), '{"swarm":"apart"');

  const seen: ScoutArgs[] = [];
  await go(halved, fake(seen));
  assert.equal(seen.length, 36 - 10);
  // The marker differs, because the new fake counts its calls from one.
  const plain = (all: any[]) =>
    all.map(({ time, input, ...l }) => JSON.stringify(l)).sort();
  assert.deepEqual(plain(read(halved)), plain(lines));

  await go(halved, async () => assert.fail("a finished call was repeated"));
});

test("a failing call is tried three times, recorded as failed and makes the summary incomplete", async (t) => {
  const out = folder(t);
  let attempts = 0;
  const waits: number[] = [];
  const summary = await go(
    out,
    async (args) => {
      if (args.shared !== undefined) return [];
      attempts++;
      throw new Error("down");
    },
    { calls: 1, runs: 1, sleep: async (ms: number) => waits.push(ms) },
  );
  assert.equal(attempts, 3);
  assert.equal(waits.length, 2);
  assert.equal(read(out).find((l) => l.swarm === "apart").status, "failed");
  assert.equal(summary.status, "incomplete");
  assert.match(readFileSync(join(out, "summary.md"), "utf8"), /incomplete/);
});

test("summary counts are right and the text names together when it wins", () => {
  const id = { time: "t", run: 1, call: 1, team: "red", angle: "money" } as const;
  const s = (swarm: "apart" | "together", targetId: string, key: string | null, isNew: boolean): Line => ({
    ...id, swarm, targetId, input: {}, key, isNew,
  });
  const end = (swarm: "apart" | "together"): Line => ({ ...id, swarm, targetId: "a", status: "ok" });
  const summary = summarise([
    s("apart", "a", "k1", true),
    s("apart", "a", "k1", false),
    s("apart", "a", null, false),
    s("apart", "b", "k1", false),
    end("apart"),
    s("together", "a", "k1", true),
    s("together", "b", "k2", true),
    end("together"),
  ]);
  assert.deepEqual(summary.swarms.apart!.runs, [
    { run: 1, calls: 1, valid: 3, regions: 1, squares: 2, repeatShare: 2 / 3, topFunctionShare: 3 / 4, functions: 2 },
  ]);
  assert.equal(summary.swarms.together!.mean.regions, 2);
  const text = toMarkdown({ callsPerRun: 1, runsPerSwarm: 1, ...summary });
  assert.ok(
    text.includes(
      "On average, apart (ours, first design) and together (ordinary) reached 1 and 2 different regions, had 66.7% and 0.0% repeats and visited 2 and 2 functions, in that order.",
    ),
  );
  assert.match(text, /Three runs are a demonstration, not statistical proof\./);
  assert.match(text, /1 calls per swarm per run, 1 runs/);
});

test("guided visits a new square each call, never another team's, and sees all inputs but no reasons", async (t) => {
  const out = folder(t);
  const seen: ScoutArgs[] = [];
  const summary = await go(out, fake(seen), { designs: ["guided"], calls: 20, runs: 1 });
  assert.equal(summary.swarms.guided!.mean.squares, 20);
  assert.match(readFileSync(join(out, "summary.md"), "utf8"), /guided \(ours, second design\)/);

  const ends = read(out).filter((l) => l.status);
  assert.equal(new Set(ends.map((l) => `${l.targetId}|${l.angle}`)).size, 20);
  assert.ok(ends.every((l) => l.next === undefined));
  // Another team holds the square it will use at its next turn, which is among the two calls before or after.
  for (let i = 0; i < ends.length; i++) {
    const near = ends.slice(i, i + 3).map((l) => `${l.targetId}|${l.angle}`);
    assert.equal(new Set(near).size, near.length);
  }

  // Call 4 is red's second turn: it sees the green and blue inputs.
  const fourth = seen[3]!;
  assert.equal(fourth.shared, undefined);
  for (const marker of [1, 2, 3]) assert.ok(fourth.triedByAll!.some((l) => l.endsWith(`{"marker":${marker}}`)), String(marker));
  const prompt = buildScoutPrompt(fourth);
  assert.ok(prompt.includes("## Already tried by every team\n"));
  assert.ok(!prompt.includes("## Already tried\n"));
  assert.ok(!prompt.includes("same again"));
  assert.ok(fourth.triedByAll!.every((l) => !/red|green|blue| \| /.test(l)));

  // Starting again replays the same moves.
  await go(out, async () => assert.fail("a finished call was repeated"), { designs: ["guided"], calls: 20, runs: 1 });
  await assert.rejects(go(out, fake()), /another comparison/);
});

test("the first test's saved calls still give the same numbers", () => {
  const saved = readFileSync(new URL("../runs/basin-comparison/suggestions.jsonl", import.meta.url), "utf8");
  const { swarms } = summarise(saved.trim().split("\n").map((text) => JSON.parse(text) as Line));
  assert.equal(swarms.apart!.mean.regions.toFixed(2), "85.67");
  assert.equal(swarms.together!.mean.regions, 85);
});

test("every HMRC target has written rules", () => {
  for (const target of HMRC) assert.ok(rulesFor(target).length > 500, target.id);
});
