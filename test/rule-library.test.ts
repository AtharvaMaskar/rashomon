import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { hasRules, rulesFor } from "../src/rule-library.ts";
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

test("hasRules needs a page with rates for the year, and a listed year for Scotland", () => {
  const cases: [id: string, input: { [key: string]: string }, held: boolean][] = [
    ["calculateIncomeTax", {}, true],
    ["calculateIncomeTax", { taxYear: "2022/23" }, false],
    ["calculateIncomeTax", { taxYear: "2023/24" }, true],
    ["calculateIncomeTax", { taxYear: "2023/24", country: "Scotland" }, false],
    ["calculateIncomeTax", { taxYear: "2024/25", country: "Scotland" }, true],
    ["calculateEmployeeNationalInsurance", { taxYear: "2022/23" }, false],
    ["calculateStudentLoanRepayments", { taxYear: "2023/24" }, false],
    ["calculatePensionAnnualAllowance", { taxYear: "2022/23" }, true],
    ["calculateCorporationTax", { taxYear: "2022/23" }, true],
  ];
  for (const [id, input, held] of cases) assert.equal(hasRules(target(id), input), held, `${id} ${JSON.stringify(input)}`);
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

test("every case gets the library's default country and taxYear", () => {
  for (const t of HMRC) {
    const usage = rulesFor(t, t.base).filter((e) => e.heading === "Usage");
    assert.equal(usage.length, 1, t.id);
    assert.equal(usage[0]!.source, "library README");
    assert.match(usage[0]!.text, /default is `"England\/NI\/Wales"`[\s\S]*default is "2026\/27"/);
  }
});

test("a missing default paragraph throws", (t) => {
  const copy = mkdtempSync(join(tmpdir(), "rules-"));
  t.after(() => rmSync(copy, { recursive: true, force: true }));
  cpSync(dir, copy, { recursive: true });
  const file = join(copy, "library-readme.md");
  writeFileSync(file, readFileSync(file, "utf8").replace("`country` is an optional input", "`country` is optional"));
  assert.throws(() => rulesFor(HMRC[0]!, HMRC[0]!.base, copy), /no longer has the paragraph/);
});

test("no case is given 20000 characters of excerpts", () => {
  for (const t of HMRC) {
    for (const taxYear of ["2022/23", "2023/24", "2024/25", "2025/26", "2026/27"]) {
      for (const country of ["England/NI/Wales", "Scotland"]) {
        const size = rulesFor(t, { ...t.base, taxYear, country }).reduce((n, e) => n + e.text.length, 0);
        assert.ok(size < 20000, `${t.id} ${taxYear} ${country}: ${size}`);
      }
    }
  }
});

// Which excerpts of the current-and-past and pension pages each function gets in each year.
test("the multi-year pages are given for the years they state, with that year's column", () => {
  const past = ["2023/24", "2024/25", "2025/26", "2026/27"];
  const bands = ["Personal Allowances", "England, Northern Ireland and Wales"];
  const pension = ["Annual allowance", "Minimum reduced (or tapered) annual allowance"];
  const thresholds = "1. Class 1 National Insurance thresholds";
  const expected: [fn: string, years: string[], headings: string[]][] = [
    ["calculatePersonalAllowance", past, bands],
    ["calculateIncomeTax", past, bands],
    ["calculateDividendTax", past, ["Personal Allowances", "Dividends", "England, Northern Ireland and Wales"]],
    ["calculateEmployeeNationalInsurance", ["2023/24"], [thresholds, "2.2 Employee rates"]],
    ["calculateEmployerNationalInsurance", ["2023/24"], [thresholds, "2.1 Employer rates"]],
    ["calculateClass2NationalInsurance", past, ["3.1 Class 2"]],
    ["calculateClass3NationalInsurance", past, ["4. Class 3 National Insurance (voluntary)"]],
    ["calculateClass4NationalInsurance", past, ["3.2 Class 4"]],
    ["calculatePensionAnnualAllowance", ["2022/23", ...past], pension],
    ["calculateStudentLoanRepayments", [], []],
    ["calculateCorporationTax", [], []],
    ["calculateApprenticeshipLevy", [], []],
  ];
  for (const [id, years, headings] of expected) {
    for (const taxYear of ["2022/23", ...past]) {
      const found = govUk(id, { ...target(id).base, taxYear } as { [key: string]: string }).filter((e) =>
        /current-and-past|pension-schemes|national-insurance-contributions/.test(e.source),
      );
      assert.deepEqual(found.map((e) => e.heading), years.includes(taxYear) ? headings : [], `${id} ${taxYear}`);
      const label = `${taxYear.slice(0, 4)} to 20${taxYear.slice(5)}`;
      // the 2023/24 employee rates are two part-year columns
      const column =
        taxYear === "2023/24" && id === "calculateEmployeeNationalInsurance"
          ? /From 6 April 2023 to 5 January 2024|2023 to 2024/
          : new RegExp(label);
      for (const e of found) assert.match(e.text, column, `${id} ${taxYear}: ${e.heading}`);
    }
  }
  const scots = govUk("calculateIncomeTax", { taxYear: "2023/24", country: "Scotland", taxableAnnualIncome: 1 });
  assert.ok(scots.some((e) => e.heading === "Scotland" && e.text.includes("2023 to 2024")));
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
