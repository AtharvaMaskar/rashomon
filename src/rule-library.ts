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

const nationalInsurance = (rates: string) => (c: Case) => employers(c, "Class 1 National Insurance thresholds", rates);

// Class 2, 3 and 4 and the pension allowance have no GOV.UK page here: the library README only.
const TABLE: Record<string, (c: Case) => Pick[]> = {
  calculatePersonalAllowance: (c) => [TAPER, ...employers(c, c.country)],
  calculateIncomeTax: (c) => [
    TAPER,
    ...employers(c, c.country),
    ...(c.year === CURRENT && c.country === "England and Northern Ireland"
      ? [["income-tax-rates.md", "Income Tax rates and bands"] satisfies Pick]
      : []),
  ],
  calculateEmployeeNationalInsurance: nationalInsurance("Employee (primary) contribution rates"),
  calculateEmployerNationalInsurance: nationalInsurance("Employer (secondary) contribution rates"),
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
    TAPER,
    ...employers(c, "England and Northern Ireland"),
    ...(c.year === CURRENT
      ? [["tax-on-dividends.md", "How dividends are taxed", "How much tax you pay"] satisfies Pick]
      : []),
  ],
};

/** The written rules a witness needs for one case, word for word. */
export function rulesFor(target: TargetFn, input: Json, rulesDir: string = RULES_DIR): Excerpt[] {
  const read = (file: string) => readFileSync(join(rulesDir, file), "utf8");
  const readme = read("library-readme.md");
  const given: { [key: string]: Json } = input !== null && typeof input === "object" && !Array.isArray(input) ? input : {};

  const fallback = /`taxYear`[^\n]*\(default is "(\d{4}\/\d{2})"\)/.exec(readme)?.[1];
  if (!fallback) throw new Error("library-readme.md no longer states the default taxYear");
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
  return [...loadExcerpts(readme, "library README", target.fn), ...govUk];
}
