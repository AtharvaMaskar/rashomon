import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadExcerpts, section } from "./rules.ts";
import type { TargetFn } from "./targets/hmrc.ts";
import type { Excerpt, Json } from "./types.ts";

const RULES_DIR = fileURLToPath(new URL("../rules/hmrc", import.meta.url));
const CURRENT = "2026/27";

// Years we hold an employers page for.
const EMPLOYERS: Record<string, string> = {
  "2024/25": "rates-and-thresholds-for-employers-2024-to-2025.md",
  "2025/26": "rates-and-thresholds-for-employers-2025-to-2026.md",
  "2026/27": "rates-and-thresholds-for-employers-2026-to-2027.md",
};

type Case = { year: string; country: "England and Northern Ireland" | "Scotland" | undefined };
/** File and the headings wanted from it. */
type Pick = [file: string, ...headings: string[]];

const employers = ({ year }: Case, ...wanted: (string | undefined)[]): Pick[] => {
  const file = EMPLOYERS[year];
  const found = wanted.filter((h) => h !== undefined);
  return file && found.length ? [[file, ...found]] : [];
};

const TAPER: Pick = ["income-tax-rates.md", "If you earn more than £100,000"];

// Years each current-and-past table has a whole column (or columns) for.
const PAST = ["2023/24", "2024/25", "2025/26", "2026/27"];
// ponytail: 2022/23 pension figures only; the NI page's 2022/23 columns are part years, so they are left out.
const PENSION = ["2022/23", ...PAST];

const past = ({ year }: Case, file: string, ...wanted: string[]): Pick[] =>
  PAST.includes(year) ? [[file, ...wanted]] : [];
const incomeTaxPast = (c: Case, ...wanted: string[]) => past(c, "income-tax-rates-current-and-past.md", ...wanted);
const insurancePast = (c: Case, ...wanted: string[]) =>
  past(c, "national-insurance-rates-current-and-past.md", ...wanted);

const allowanceAndBands = (c: Case) =>
  incomeTaxPast(
    c,
    "Personal Allowances",
    ...(c.country === "Scotland" ? ["Scotland"] : c.country ? ["England, Northern Ireland and Wales"] : []),
  );

// The employers page wins; the other one has weekly and monthly thresholds but no annual ones.
const nationalInsurance = (rates: string, pastRates: string) => (c: Case) =>
  EMPLOYERS[c.year]
    ? employers(c, "Class 1 National Insurance thresholds", rates)
    : insurancePast(c, "1. Class 1 National Insurance thresholds", pastRates);

const TABLE: Record<string, (c: Case) => Pick[]> = {
  calculatePersonalAllowance: (c) => [...allowanceAndBands(c), TAPER, ...employers(c, c.country)],
  calculateIncomeTax: (c) => [
    ...allowanceAndBands(c),
    TAPER,
    ...employers(c, c.country),
    ...(c.year === CURRENT && c.country === "England and Northern Ireland"
      ? [["income-tax-rates.md", "Income Tax rates and bands"] satisfies Pick]
      : []),
  ],
  calculateEmployeeNationalInsurance: nationalInsurance("Employee (primary) contribution rates", "2.2 Employee rates"),
  calculateEmployerNationalInsurance: nationalInsurance("Employer (secondary) contribution rates", "2.1 Employer rates"),
  calculateClass2NationalInsurance: (c) => insurancePast(c, "3.1 Class 2"),
  calculateClass3NationalInsurance: (c) => insurancePast(c, "4. Class 3 National Insurance (voluntary)"),
  calculateClass4NationalInsurance: (c) => insurancePast(c, "3.2 Class 4"),
  calculatePensionAnnualAllowance: ({ year }) =>
    PENSION.includes(year)
      ? [["pension-schemes-rates.md", "Annual allowance", "Minimum reduced (or tapered) annual allowance"]]
      : [],
  calculateStudentLoanRepayments: (c) => [
    ...employers(c, "Student loan and postgraduate loan recovery"),
    ...(c.year === CURRENT ? [["repaying-your-student-loan.md", "How much you repay"] satisfies Pick] : []),
  ],
  // The corporation tax pages are not about the current year only.
  calculateCorporationTax: ({ year }) => {
    if (year === "2022/23") return [["corporation-tax-rates.md", "Previous rates"]];
    if (!["2023/24", "2024/25", "2025/26", "2026/27"].includes(year)) return [];
    return [
      ["corporation-tax-rates.md", "Rates"],
      ["corporation-tax-marginal-relief.md", "What Marginal Relief is", "Who can claim Marginal Relief"],
    ];
  },
  calculateApprenticeshipLevy: (c) => employers(c, "Apprenticeship Levy"),
  // Dividend bands are UK-wide, so the input's country does not matter.
  calculateDividendTax: (c) => [
    ...incomeTaxPast(c, "Personal Allowances", "Dividends", "England, Northern Ireland and Wales"),
    TAPER,
    ...employers(c, "England and Northern Ireland"),
    ...(c.year === CURRENT
      ? [["tax-on-dividends.md", "How dividends are taxed", "How much tax you pay"] satisfies Pick]
      : []),
  ],
};

const readReadme = (rulesDir: string) => readFileSync(join(rulesDir, "library-readme.md"), "utf8");

function defaultYear(readme: string): string {
  const year = /`taxYear`[^\n]*\(default is "(\d{4}\/\d{2})"\)/.exec(readme)?.[1];
  if (!year) throw new Error("library-readme.md no longer states the default taxYear");
  return year;
}

const inputs = (input: Json): { [key: string]: Json } =>
  input !== null && typeof input === "object" && !Array.isArray(input) ? input : {};

/** The case's tax year and country, the library's defaults where absent. */
export function yearAndCountry(input: Json, rulesDir: string = RULES_DIR): { year: string; country: string } {
  const { taxYear, country } = inputs(input);
  return {
    year: String(taxYear === undefined ? defaultYear(readReadme(rulesDir)) : taxYear),
    country: String(country ?? "England/NI/Wales"),
  };
}

/** Whether a page with rates for this function covers the case's year, and its country if that is Scotland. */
export function hasRules(target: TargetFn, input: Json, rulesDir: string = RULES_DIR): boolean {
  const { year, country } = yearAndCountry(input, rulesDir);
  if (country === "Scotland") {
    const list = /^Scotland:\n\n((?:- .*\n)+)/m.exec(readReadme(rulesDir))?.[1];
    if (!list) throw new Error("library-readme.md no longer lists the years for Scotland");
    if (!list.includes(`- ${year}`)) return false;
  }
  const picks = TABLE[target.fn]?.({ year, country: country === "Scotland" ? country : "England and Northern Ireland" });
  // the taper page has no rates for a particular year
  return (picks ?? []).some((pick) => pick !== TAPER);
}

/** The written rules a witness needs for one case, word for word. */
export function rulesFor(target: TargetFn, input: Json, rulesDir: string = RULES_DIR): Excerpt[] {
  const read = (file: string) => readFileSync(join(rulesDir, file), "utf8");
  const readme = readReadme(rulesDir);
  const given = inputs(input);

  const fallback = defaultYear(readme);
  const defaults = [/^`country` is an optional input.*default is.*$/m, /^.*`taxYear` is an optional input.*default is.*$/m].map(
    (paragraph) => {
      const found = paragraph.exec(readme)?.[0].trimEnd();
      if (!found) throw new Error(`library-readme.md no longer has the paragraph ${paragraph.source}`);
      return found;
    },
  );
  const year = given.taxYear === undefined ? fallback : given.taxYear;
  const country =
    given.country === "Scotland"
      ? "Scotland"
      : given.country === undefined || given.country === "England/NI/Wales"
        ? "England and Northern Ireland"
        : undefined;

  const picks = TABLE[target.fn]?.({ year: typeof year === "string" ? year : "", country }) ?? [];
  const govUk = picks.flatMap(([file, ...wanted]) => {
    const markdown = read(file);
    const source = /^Source: (https:\/\/\S+)/m.exec(markdown)?.[1];
    if (!source) throw new Error(`${file} has no Source line`);
    return wanted.map((heading) => {
      const text = section(markdown, heading);
      if (text === undefined) throw new Error(`${file} has no heading "${heading}"`);
      return { source, heading, text };
    });
  });
  const usage = { source: "library README", heading: "Usage", text: defaults.join("\n\n") };
  return [...loadExcerpts(readme, "library README", target.fn), usage, ...govUk];
}
