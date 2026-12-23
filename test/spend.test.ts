import assert from "node:assert/strict";
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createSpend } from "../src/spend.ts";

test("totals survive a restart and a line cut by a crash", (t) => {
  const root = mkdtempSync(join(tmpdir(), "rashomon-spend-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, "spend.jsonl");
  createSpend(file, 5).add({ source: "claude", model: "m", usd: 1.5 });
  appendFileSync(file, '{"source":"clau');
  const spend = createSpend(file, 5);
  assert.equal(spend.total(), 1.5);
  spend.add({ source: "tirion", model: "m", usd: 2 });
  assert.equal(createSpend(file, 5).total(), 3.5);
  assert.equal(spend.canSpend(1), true);
  assert.equal(spend.canSpend(1.5), false);
  assert.throws(() => spend.add({ source: "claude", model: "m", usd: NaN }));

  writeFileSync(file, 'junk\n{"source":"claude","model":"m","usd":1}\n');
  assert.throws(() => createSpend(file, 5), /line 1/);
});
