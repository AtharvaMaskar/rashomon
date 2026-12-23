import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { dropGiveaways, loadExcerpts } from "../src/rules.ts";
import type { Excerpt } from "../src/types.ts";

const readme = `# Tax

Amounts are in pounds.

## Installation

npm i tax

## \`calculateTax(income)\`

Tax is 20%.

\`\`\`sh
# not a heading
\`\`\`

### Allowance

The first £12,570 is free.

## \`calculateTaxCredit()\`

Other.

## Formatting and rounding output

Round to pence.

## Licence

MIT
`;

test("keeps the introduction, the function's section and the rounding section word for word", () => {
  const excerpts = loadExcerpts(readme, "README.md", "calculateTax");
  assert.deepEqual(
    excerpts.map((e) => e.heading),
    ["Tax", "`calculateTax(income)`", "Formatting and rounding output"],
  );
  assert.equal(excerpts[0]!.text, "# Tax\n\nAmounts are in pounds.");
  assert.match(excerpts[1]!.text, /# not a heading[\s\S]*£12,570 is free\.$/);
  for (const e of excerpts) assert.ok(readme.includes(e.text));
});

const library = readFileSync(join(import.meta.dirname, "../rules/hmrc/library-readme.md"), "utf8");
const insurance = () => loadExcerpts(library, "library README", "calculateEmployeeNationalInsurance");
const textOf = (excerpts: Excerpt[]) => excerpts.map((e) => e.text).join("\n");
const fencesClosed = (excerpts: Excerpt[]) => {
  for (const e of excerpts) assert.equal((e.text.match(/^```/gm)?.length ?? 0) % 2, 0, e.text);
};

test("a result of 0 does not cost the whole section", () => {
  const input = { taxYear: "2025/26", grossAnnualIncome: 30000, niCategory: "Z" };
  const left = dropGiveaways(insurance(), input, { status: "value", value: 0 }, "");
  assert.match(textOf(left), /\| Weekly +\| £242 a week/);
  assert.match(textOf(left), /niCategory\?: NICategory, +\/\/ defaults to "A"/);
});

test("the line showing the case's own result goes; the rest stays word for word in whole fences", () => {
  const all = insurance();
  const left = dropGiveaways(all, { grossAnnualIncome: 30000 }, { status: "value", value: 1393.28 }, "");
  assert.doesNotMatch(textOf(left), /1393\.28/);
  assert.match(textOf(left), /1393\.92[\s\S]*1394\.40/);
  fencesClosed(left);
  assert.ok(left.length > all.length);
  for (const e of left) {
    // apart from a fence line added to reopen or close one
    const inner = e.text.replace(/^```\w*\n|\n```$/g, "");
    assert.ok(all.some((o) => o.source === e.source && o.heading === e.heading && o.text.includes(inner)), e.text);
  }
});

test("two neighbouring groups in one fence are removed together, but not two paragraphs", () => {
  const excerpt = (text: string): Excerpt => ({ source: "s", heading: "h", text });
  const result = { status: "value", value: 7 } as const;
  const fenced = excerpt("Before.\n\n```ts\nf(1_000);\n\n// 7\n\nother();\n```\n\nAfter.");
  assert.deepEqual(
    dropGiveaways([fenced], { income: 1000 }, result, "").map((e) => e.text),
    ["Before.", "```ts\nother();\n```\n\nAfter."],
  );
  const prose = excerpt("Pay £1,000.\n\nIt costs £7.");
  assert.deepEqual(dropGiveaways([prose], { income: 1000 }, result, ""), [prose]);
  const list = excerpt("- pay £1,000\n\n- costs £7");
  assert.deepEqual(dropGiveaways([list], { income: 1000 }, result, ""), []);
});

test("drops only a block with every input number and the real result", () => {
  const excerpt = (text: string): Excerpt => ({ source: "README.md", heading: "h", text });
  const giveaway = excerpt("An income of £50,000 gives a tax of £7,486.00.");
  const partial = excerpt("An income of £50,000 is taxed at 20%.");
  const result = { status: "value", value: { total: 7486 } } as const;
  assert.deepEqual(dropGiveaways([giveaway, partial], { income: 50000 }, result, "total"), [partial]);
  assert.deepEqual(dropGiveaways([giveaway], { income: "50000" }, result, "total"), [giveaway]);
  assert.deepEqual(dropGiveaways([giveaway], { income: 50000 }, { status: "timeout" }, "total"), [giveaway]);
});

test("a later worked example does not carry the case's own result on", () => {
  const input = { taxYear: "2026/27", cumulativePaye: { monthNumber: 1, cumulativeGrossIncome: 60000, cumulativeTaxPaid: 0 } };
  const all = loadExcerpts(library, "library README", "calculateIncomeTax");
  assert.match(textOf(all), /16041/);
  for (const given of [input, { ...input, personalAllowance: 12570 }]) {
    const left = dropGiveaways(all, given, { status: "value", value: { total: 16041 } }, "total");
    assert.doesNotMatch(textOf(left), /16,?041/);
    fencesClosed(left);
  }
});
