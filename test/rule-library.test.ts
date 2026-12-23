import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { rulesFor } from "../src/rule-library.ts";
import { HMRC } from "../src/targets/hmrc.ts";

const dir = join(import.meta.dirname, "../rules/hmrc");
const files = readdirSync(dir).map((name) => readFileSync(join(dir, name), "utf8"));
const target = (id: string) => HMRC.find((t) => t.id === id)!;
const govUk = (id: string, input: { [key: string]: string | number }) =>
  rulesFor(target(id), input).filter((e) => e.source !== "library README");

test("every entry's base input gives excerpts", () => {
  for (const t of HMRC) assert.ok(rulesFor(t, t.base).length > 0, t.id);
});

// A missing table heading throws, so going through every case also checks the whole table.
test("every year and country: headings exist and every excerpt is word for word", () => {
  for (const t of HMRC) {
    for (const taxYear of ["2022/23", "2023/24", "2024/25", "2025/26", "2026/27", undefined]) {
      for (const country of ["England/NI/Wales", "Scotland", undefined]) {
        const input = { ...t.base };
        delete input.taxYear;
        if (taxYear) input.taxYear = taxYear;
        if (country) input.country = country;
        for (const e of rulesFor(t, input)) {
          assert.ok(e.text && files.some((f) => f.includes(e.text)), `${t.id}: ${e.heading}`);
        }
      }
    }
  }
});

test("a year without an employers page gets none, never another year's", () => {
  for (const t of HMRC) {
    for (const taxYear of ["2022/23", "2023/24"]) {
      const sources = rulesFor(t, { ...t.base, taxYear }).map((e) => e.source);
      assert.ok(!sources.some((s) => s.includes("rates-and-thresholds")), t.id);
    }
  }
});

test("Scotland and England get different band tables", () => {
  const bands = (country: string) => govUk("calculateIncomeTax", { taxYear: "2025/26", country }).at(-1)!;
  assert.equal(bands("Scotland").heading, "Scotland");
  assert.equal(bands("England/NI/Wales").heading, "England and Northern Ireland");
  assert.match(bands("Scotland").text, /Starter tax rate/);
  assert.doesNotMatch(bands("England/NI/Wales").text, /Starter tax rate/);
});

test("without a taxYear the library's default year is used", () => {
  const found = govUk("calculateStudentLoanRepayments", { grossAnnualIncome: 40000, studentLoanPlanNo: 2 });
  assert.deepEqual(
    found.map((e) => e.source),
    [
      "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027",
      "https://www.gov.uk/repaying-your-student-loan",
    ],
  );
});

test("a heading gone from a file throws", (t) => {
  const copy = mkdtempSync(join(tmpdir(), "rules-"));
  t.after(() => rmSync(copy, { recursive: true, force: true }));
  cpSync(dir, copy, { recursive: true });
  const file = join(copy, "rates-and-thresholds-for-employers-2025-to-2026.md");
  writeFileSync(file, readFileSync(file, "utf8").replace("## Apprenticeship Levy", "## Levy"));
  const levy = target("calculateApprenticeshipLevy");
  assert.throws(() => rulesFor(levy, levy.base, copy), /no heading "Apprenticeship Levy"/);
});
