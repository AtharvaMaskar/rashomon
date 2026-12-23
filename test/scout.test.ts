import assert from "node:assert/strict";
import { test } from "node:test";
import { scriptedModel } from "@future-agi/omega-core/testing";
import { boundaryInputs } from "../src/boundaries.ts";
import { buildScoutPrompt, checkSuggestion, createScout, type ScoutArgs } from "../src/scout.ts";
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
