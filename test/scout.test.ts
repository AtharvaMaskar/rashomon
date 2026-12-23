import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { test } from "node:test";
import { functionModel, scriptedModel } from "@future-agi/omega-core/testing";
import { boundaryInputs } from "../src/boundaries.ts";
import {
  buildPlainPrompt,
  buildScoutPrompt,
  CHAOS_MOVES,
  checkSuggestion,
  createPlainScout,
  createScout,
  type ScoutArgs,
} from "../src/scout.ts";
import { HMRC } from "../src/targets/hmrc.ts";

const target = HMRC.find((t) => t.id === "calculateIncomeTax:cumulative")!;
const args: ScoutArgs = { target, angle: "time", rules: "RULES", code: "CODE", tried: ["month 1"] };

test("every HMRC base input passes checkSuggestion, and ids are unique", () => {
  for (const t of HMRC) assert.deepEqual(checkSuggestion(t, t.base), { ok: true, input: t.base }, t.id);
  assert.equal(new Set(HMRC.map((t) => t.id)).size, HMRC.length);
});

test("boundary inputs of every HMRC target only use declared params", () => {
  for (const t of HMRC) {
    for (const input of boundaryInputs(t)) {
      const checked = checkSuggestion(t, input);
      // Dropping a required param is never generated, so every input is acceptable.
      assert.equal(checked.ok, true, `${t.id} ${JSON.stringify(input)}`);
    }
  }
});

test("bad suggestions are rejected", () => {
  const base = target.base as { cumulativePaye: object };
  const paye = (extra: object) => ({ ...base, cumulativePaye: { ...base.cumulativePaye, ...extra } });
  for (const input of [
    { ...base, surprise: 1 },
    paye({ surprise: 1 }),
    { ...base, constructor: 1 },
    { ...base, "cumulativePaye.monthNumber": 1 },
    { ...base, country: "Mars" },
    paye({ monthNumber: "6" }),
    paye({ monthNumber: Infinity }),
    paye({ monthNumber: 2e9 }),
    { taxYear: "2025/26" },
    [],
    null,
  ]) {
    assert.equal(checkSuggestion(target, input).ok, false, JSON.stringify(input));
  }
});

test("the prompt has no shared section unless given", () => {
  const prompt = buildScoutPrompt(args);
  for (const text of ["RULES", "CODE", "month 1", "Your angle is time"]) assert.ok(prompt.includes(text), text);
  assert.ok(!prompt.includes("## shared"));
  assert.ok(buildScoutPrompt({ ...args, shared: "from others" }).includes("## shared\nfrom others"));
});

test("inputs tried by every team replace the team's own list", () => {
  const prompt = buildScoutPrompt({ ...args, triedByAll: ["from anyone"] });
  assert.ok(prompt.includes("## Already tried by every team\nfrom anyone"));
  assert.ok(!prompt.includes("month 1"));
  assert.ok(buildScoutPrompt({ ...args, triedByAll: [] }).includes("## Already tried by every team\n(nothing yet)"));
});

test("the guided prompt is byte for byte the one test 2 used", () => {
  const made = {
    id: "f",
    fn: "f",
    signature: "f(input: { n: number }): number",
    sourceFile: "f.ts",
    field: "",
    params: { n: { kind: "number" as const, limits: [1] } },
    base: { n: 2 },
  };
  const prompts = (["money", "time", "people", "order"] as const).map((angle) =>
    buildScoutPrompt({ target: made, angle, rules: "RULES", code: "CODE", tried: ["own"], triedByAll: ["a", "b"] }),
  );
  assert.equal(createHash("sha256").update(prompts.join("\0")).digest("hex"), "b4a6b6614efa22f9d35f2118a5c774429ae20f8cd818101b8e6f5b971bf899f4");
});

test("there are five chaos moves, and each prompt asks for its own", () => {
  assert.deepEqual(CHAOS_MOVES.map((m) => m.id), ["extreme", "collision", "contradiction", "missing", "edge-jump"]);
  for (const chaos of CHAOS_MOVES) {
    const prompt = buildScoutPrompt({ ...args, chaos });
    for (const text of ["Your angle is time", chaos.name, chaos.instruction, "At least four of the five", "do settle the answer", "At most one", "name the rule"]) {
      assert.ok(prompt.includes(text), text);
    }
    assert.doesNotMatch(prompt, /nobody wrote|there is a bug|planted/i);
  }
});

test("only a chaos call changes the agent's instructions", async () => {
  let sent = "";
  const provider = functionModel({
    id: "scripted",
    respond: (request) => {
      sent = JSON.stringify(request);
      return JSON.stringify({ suggestions: [] });
    },
  });
  const suggest = createScout({ providers: [provider], model: "scripted" });
  await suggest(args);
  assert.ok(sent.includes("You look for inputs where a calculation may rest on a decision that no written rule makes."));
  await suggest({ ...args, chaos: CHAOS_MOVES[0] });
  assert.ok(!sent.includes("no written rule makes"));
  assert.ok(sent.includes("may not do what its written rules say"));
});

test("the plain prompt describes every function and keeps to neutral words", () => {
  const prompt = buildPlainPrompt({ target, rules: "R", code: "C", ids: HMRC.map((t) => t.id), board: [] });
  for (const t of HMRC) assert.match(prompt, new RegExp(`^${t.id}: \\S`, "m"), t.id);
  assert.doesNotMatch(prompt, /repeat|region|basin|comparison|already tried|angle|agree|explore|\bstay/i);
});

test("a plain reply is checked like a guided one, and its message is cut to 600 characters", async () => {
  const reply = {
    suggestions: [...Array(6).fill({ input: target.base, reason: "r" })],
    message: "m".repeat(700),
    nextFunction: "nope",
  };
  const provider = scriptedModel({ id: "scripted", turns: [JSON.stringify(reply)] });
  const suggest = createPlainScout({ providers: [provider], model: "scripted" });
  const got = await suggest({ target, rules: "R", code: "C", ids: [target.id], board: [] });
  assert.equal(got.suggestions.length, 5);
  assert.equal(got.message.length, 600);
  assert.equal(got.nextFunction, "nope");
});

test("next is passed on only with shared and only when it is on the known list", async () => {
  const good = { targetId: target.id, angle: "order" };
  const run = async (next: object | undefined, shared?: string) => {
    const provider = scriptedModel({ id: "scripted", turns: [JSON.stringify({ suggestions: [], next })] });
    const suggest = createScout({ providers: [provider], model: "scripted" });
    const got: object[] = [];
    await suggest({ ...args, shared, onNext: (n) => got.push(n) });
    return got;
  };
  assert.deepEqual(await run(good, "others"), [good]);
  assert.deepEqual(await run(undefined, "others"), []);
  assert.deepEqual(await run({ ...good, targetId: "nope" }, "others"), []);
  assert.deepEqual(await run({ ...good, angle: "nope" }, "others"), []);
  // Without shared, next is not part of the asked output.
  await run(good).then(
    (got) => assert.deepEqual(got, []),
    () => {},
  );
});

test("suggest returns valid inputs and reports invalid ones separately", async () => {
  const suggestions = [
    { input: target.base, reason: "good" },
    { input: { ...target.base, surprise: true }, reason: "bad" },
  ];
  const provider = scriptedModel({ id: "scripted", turns: [JSON.stringify({ suggestions })] });
  const suggest = createScout({ providers: [provider], model: "scripted" });
  const invalid: string[] = [];
  const valid = await suggest({ ...args, onInvalid: (bad) => invalid.push(bad.reason) });
  assert.deepEqual(valid, [suggestions[0]]);
  assert.deepEqual(invalid, ["bad"]);
});
