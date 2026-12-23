import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import type { Json, RunResult } from "../src/types.ts";
import { buildPrompt } from "../src/witness.ts";
import { makeCases, summarise, toMarkdown, witnessRun, type Ask, type Line, type Model } from "../src/witness-run.ts";

const target = async ({ fn }: { fn: string }): Promise<RunResult> => ({
  status: "value",
  value: fn === "calculateIncomeTax" ? { total: 123.45 } : 123.45,
});

type Seen = { model: Model; prompt: string; sealed: string; name: string };

/** Each answer carries a mark of its own call, so a test can tell which answers a prompt holds. */
function fake(usd = 0) {
  const seen: Seen[] = [];
  const ask: Ask = async (model, prompt, request, onUsd) => {
    const name = `mark-${seen.length}-end`;
    seen.push({ model, prompt, sealed: buildPrompt(request), name });
    onUsd(usd);
    return { model, status: "answer", value: 1, excerpt: 1, quote: "q", reason: name };
  };
  return { seen, ask };
}

function folder(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "witness-run-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

const run = (out: string, ask: Ask, more: Partial<Parameters<typeof witnessRun>[0]> = {}) =>
  witnessRun({ out, modulePath: "unused", ask, target, sleep: async () => {}, ...more });

const read = (out: string): Line[] =>
  readFileSync(join(out, "answers.jsonl"), "utf8").trim().split("\n").map((l) => JSON.parse(l));

const count = <T>(items: T[], key: (item: T) => unknown) => {
  const counts: Record<string, number> = {};
  for (const item of items) counts[String(key(item))] = (counts[String(key(item))] ?? 0) + 1;
  return counts;
};

test("cases are the same for the same seed and spread evenly", async () => {
  const cases = await makeCases(1);
  assert.deepEqual(await makeCases(1), cases);
  assert.notDeepEqual(await makeCases(2), cases);
  assert.equal(cases.length, 60);
  assert.deepEqual(Object.values(count(cases, (c) => `${c.fn} ${c.input.taxYear}`)), Array(12).fill(5));
  const b = cases.filter((c) => c.groupB);
  assert.deepEqual(Object.values(count(b, (c) => c.fn)), [5, 5, 5, 5]);
  assert.deepEqual(Object.values(count(b, (c) => c.input.taxYear)).sort(), [6, 7, 7]);
  for (const { input } of cases) {
    for (const v of Object.values(input)) if (typeof v === "number") assert.ok(Number.isInteger(v));
    if (typeof input.profits === "number") assert.ok(input.profits <= 50000 || input.profits >= 250000);
  }
});

test("a refused case is replaced in its place", async () => {
  const plain = await makeCases(1);
  const first = JSON.stringify(plain[0]!.input);
  const cases = await makeCases(1, async (c) => JSON.stringify(c.input) !== first);
  assert.notDeepEqual(cases[0]!.input, plain[0]!.input);
  assert.deepEqual(cases.slice(1), plain.slice(1));
});

test("sealed requests hold no other answer, shared ones exactly the other two and no model name", async (t) => {
  const { seen, ask } = fake();
  const out = folder(t);
  await run(out, ask, { atOnce: 1 });
  assert.equal(seen.length, 80 * 6);
  for (let start = 0; start < seen.length; start += 6) {
    const calls = seen.slice(start, start + 6);
    for (const call of calls.slice(0, 3)) assert.equal(call.prompt, call.sealed);
    calls.slice(3).forEach((call, slot) => {
      assert.ok(call.prompt.startsWith(`${call.sealed}\n\nAnswers from two other witnesses`));
      assert.ok(call.prompt.endsWith("Weigh them, then give your own answer."));
      const others = calls.slice(0, 3).filter((_, i) => i !== slot).map((c) => c.name);
      assert.deepEqual(call.prompt.match(/mark-\d+-end/g), others);
      assert.doesNotMatch(call.prompt.slice(call.sealed.length), /claude|haiku|opus|sonnet|fable/i);
    });
  }
  const lines = read(out);
  assert.deepEqual(count(lines, (l) => l.group), { A: 360, B: 120 });
  assert.equal((lines[0] as any).correct, 123.45);
  assert.equal((lines[0] as any).isCorrect, false);
});

test("stopping and starting repeats no call", async (t) => {
  const out = folder(t);
  await run(out, fake().ask);
  const all = readFileSync(join(out, "answers.jsonl"), "utf8").trim().split("\n");
  // Stopped part way through a line.
  writeFileSync(join(out, "answers.jsonl"), `${all.slice(0, 100).join("\n")}\n`);
  appendFileSync(join(out, "answers.jsonl"), all[100]!.slice(0, 20));
  const second = fake();
  await run(out, second.ask);
  assert.equal(second.seen.length, 380);
  const names = read(out).map((l) => `${l.group}|${l.case}|${l.round}|${l.witness}`);
  assert.equal(new Set(names).size, 480);
  assert.equal(names.length, 480);
  const third = fake();
  await run(out, third.ask);
  assert.equal(third.seen.length, 0);
});

test("a call failing three times leaves its case out for good", async (t) => {
  t.mock.method(console, "error", () => {});
  const out = folder(t);
  let calls = 0;
  const good = fake().ask;
  const summary = await run(
    out,
    async (...args) => {
      if (++calls <= 3) throw new TypeError("secret");
      return good(...args);
    },
    { atOnce: 1 },
  );
  assert.deepEqual(summary.groups.A.failed, ["case-01"]);
  assert.equal(summary.groups.A.cases, 59);
  assert.equal((read(out)[0] as any).failed, "TypeError");
  assert.doesNotMatch(readFileSync(join(out, "answers.jsonl"), "utf8"), /secret/);
  const again = fake();
  await run(out, again.ask);
  assert.equal(again.seen.length, 0);
});

test("the limit stops new cases", async (t) => {
  const out = folder(t);
  const { seen, ask } = fake(0.05);
  const summary = await run(out, ask, { limitUsd: 1, atOnce: 1 });
  // Fake calls cost far more than the reserve, so the last case passes the limit; it is still finished whole.
  assert.equal(seen.length % 6, 0);
  assert.ok(seen.length > 0 && summary.spentUsd < 1.3);
  assert.ok(summary.notRun.A > 0);
  assert.match(readFileSync(join(out, "summary.md"), "utf8"), /incomplete/);
  const again = fake(0.05);
  await run(out, again.ask, { limitUsd: summary.spentUsd });
  assert.equal(again.seen.length, 0);
});

/** Six cases of group A and B; `wrong` says which answers are 2 instead of the correct 1. null is no answer. */
function lines(values: Record<"sealed" | "shared", (number | null)[][]>): Line[] {
  return (["A", "B"] as const).flatMap((group) =>
    (["sealed", "shared"] as const).flatMap((round) =>
      values[round].flatMap((three, c) =>
        three.map((value, witness): Line => ({
          time: "", group, case: `case-0${c + 1}`, input: { n: c } as Json, round, witness, model: "m",
          answer:
            value === null
              ? { model: "m", status: "not-enough-information", reason: "" }
              : { model: "m", status: "answer", value, excerpt: 1, quote: "q", reason: "" },
          correct: 1,
          isCorrect: value === 1,
        })),
      ),
    ),
  );
}

const firstSentence = (markdown: string) => markdown.split("\n\n")[1]!;

test("the summary counts a made-up example, in both directions", () => {
  const few = [[2, 2, 3], [1, 1, null]];
  const many = [[2, 2, 2], [2, 2, 2]];
  const up = summarise(lines({ sealed: [[2, 2, 2], [2, 2, 3], [1, 1, null]], shared: [[2, 2, 2], [2, 2, 2], [1, 1, 1]] }));
  assert.deepEqual(up.groups.A.rounds.sealed, {
    allSameWrong: { count: 1, of: 3 },
    pairsSameWrong: { count: 4, of: 9 },
    correct: { count: 2, of: 9 },
    notEnough: { count: 1, of: 9 },
  });
  assert.deepEqual(up.groups.A.rounds.shared.allSameWrong, { count: 2, of: 3 });
  assert.deepEqual(up.against.map((a) => `${a.case} ${a.round}`), ["case-01 sealed", "case-01 shared", "case-02 shared"]);
  assert.match(firstSentence(toMarkdown(up)), /33\.3% \(1 of 3\) sealed and 66\.7% \(2 of 3\) shared, so higher when shared/);

  const down = toMarkdown(summarise(lines({ sealed: many, shared: few })));
  assert.match(firstSentence(down), /group A .*100\.0% \(2 of 2\) sealed and 0\.0% \(0 of 2\) shared, so lower when shared.*group B /);

  const unclear = summarise(lines({ sealed: few, shared: many }));
  assert.equal(unclear.groups.B.couldNotTell, true);
  assert.match(firstSentence(toMarkdown(unclear)), /could not tell \(only 3 sealed.*could not tell/);
});
