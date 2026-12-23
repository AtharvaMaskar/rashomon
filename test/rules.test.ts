import assert from "node:assert/strict";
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

test("drops only an excerpt with every input number and the real result", () => {
  const excerpt = (text: string): Excerpt => ({ source: "README.md", heading: "h", text });
  const giveaway = excerpt("An income of £50,000 gives a tax of £7,486.00.");
  const partial = excerpt("An income of £50,000 is taxed at 20%.");
  const result = { status: "value", value: { total: 7486 } } as const;
  assert.deepEqual(dropGiveaways([giveaway, partial], { income: 50000 }, result, "total"), [partial]);
  assert.deepEqual(dropGiveaways([giveaway], { income: "50000" }, result, "total"), [giveaway]);
  assert.deepEqual(dropGiveaways([giveaway], { income: 50000 }, { status: "timeout" }, "total"), [giveaway]);
});
