// Entry points of the HMRC target library, described from its source. See .refs/target (read only).
import type { Json } from "../types.ts";

export type Param =
  | { kind: "number"; limits: number[]; optional?: boolean }
  | { kind: "choice"; values: (string | number | boolean)[]; optional?: boolean };

export type TargetFn = {
  id: string;
  fn: string;
  signature: string;
  sourceFile: string;
  /** Dotted path into the result; "" means the whole result. */
  field: string;
  /** Keys may be dotted paths into the input. */
  params: Record<string, Param>;
  base: { [key: string]: Json };
};

const YEARS = ["2022/23", "2023/24", "2024/25", "2025/26", "2026/27"];
const COUNTRIES = ["England/NI/Wales", "Scotland"];
const TAX_YEAR = `"2022/23" | "2023/24" | "2024/25" | "2025/26" | "2026/27"`;
const COMMON = `taxYear?: ${TAX_YEAR}; country?: "England/NI/Wales" | "Scotland"`;

const num = (...limits: number[]): Param => ({ kind: "number", limits });
const optNum = (...limits: number[]): Param => ({ kind: "number", limits, optional: true });
const choice = (values: (string | number | boolean)[]): Param => ({ kind: "choice", values });
const optChoice = (values: (string | number | boolean)[]): Param => ({ kind: "choice", values, optional: true });

const taxYear = optChoice(YEARS);
const country = optChoice(COUNTRIES);

// Gross or taxable income at which an income tax band or the allowance taper changes, any year or country.
const INCOME_LIMITS = [
  12570, 14876, 15397, 16537, 26561, 27491, 29526, 43662, 50270, 75000, 100000, 125140, 137710, 150000, 162570,
];
const INCOME_TAX_OUTPUT = `{ incomeTaxType: "England/NI/Wales"; total: number; breakdown: { basicRateTax: number; higherRateTax: number; additionalRateTax: number } } | { incomeTaxType: "Scotland"; total: number; breakdown: { starterRateTax: number; basicRateTax: number; intermediateRateTax: number; higherRateTax: number; advancedRateTax: number; topRateTax: number } }`;

// NI thresholds, as annual pay. Weekly and monthly ones are multiplied up to a year.
const EMPLOYEE_NI_LIMITS = [9876, 9880, 11908, 12570, 12576, 12584, 50268, 50270, 50284];
const EMPLOYER_NI_LIMITS = [4992, 5000, 5004, 9096, 9100, 24996, 25000, 25012, 50268, 50270, 50284];
const NI_CATEGORIES = ["A", "B", "C", "H", "J", "M", "V", "Z", "X", "F", "I", "L", "S", "N", "E", "D", "K"];
const PAY_FREQUENCIES = ["weekly", "monthly", "annual"];
// First and last day of each tax year and of each in-year rate period.
const RATE_DATES = [
  "2022-04-06", "2022-07-05", "2022-07-06", "2022-11-05", "2022-11-06", "2023-04-05",
  "2023-04-06", "2024-01-05", "2024-01-06", "2024-04-05",
];

// Each Class 1 function appears twice: rateBasis as "blended", and as a date.
function class1(fn: string, limits: number[]): TargetFn[] {
  const signature = (basis: string) =>
    `${fn}(input: { ${COMMON}; grossAnnualIncome: number; niCategory?: ${NI_CATEGORIES.map((c) => `"${c}"`).join(" | ")}; payFrequency?: "weekly" | "monthly" | "annual"; rateBasis?: ${basis} }): number`;
  const params = {
    country,
    grossAnnualIncome: num(...limits),
    niCategory: optChoice(NI_CATEGORIES),
    payFrequency: optChoice(PAY_FREQUENCIES),
  };
  const common = { fn, sourceFile: "src/nationalInsurance.ts", field: "" };
  return [
    {
      id: fn,
      ...common,
      signature: signature(`"blended" | { date: string | Date }`),
      params: { taxYear, ...params, rateBasis: optChoice(["blended"]) },
      base: { taxYear: "2025/26", grossAnnualIncome: 30000 },
    },
    {
      id: `${fn}:dated`,
      ...common,
      signature: signature(`"blended" | { date: string | Date }`),
      params: { taxYear, ...params, "rateBasis.date": choice(RATE_DATES) },
      base: { taxYear: "2023/24", grossAnnualIncome: 30000, rateBasis: { date: "2023-04-06" } },
    },
  ];
}

export const HMRC: TargetFn[] = [
  {
    id: "calculatePersonalAllowance",
    fn: "calculatePersonalAllowance",
    signature: `calculatePersonalAllowance(input: { ${COMMON}; taxableAnnualIncome: number }): number`,
    sourceFile: "src/personalAllowance.ts",
    field: "",
    params: { taxYear, country, taxableAnnualIncome: num(100000, 125140) },
    base: { taxYear: "2025/26", taxableAnnualIncome: 30000 },
  },
  {
    id: "calculateIncomeTax",
    fn: "calculateIncomeTax",
    signature: `calculateIncomeTax(input: { ${COMMON}; taxableAnnualIncome?: number; personalAllowance?: number }): ${INCOME_TAX_OUTPUT}`,
    sourceFile: "src/incomeTax.ts",
    field: "total",
    params: { taxYear, country, taxableAnnualIncome: num(...INCOME_LIMITS), personalAllowance: num(12570) },
    base: { taxYear: "2025/26", taxableAnnualIncome: 30000, personalAllowance: 12570 },
  },
  {
    id: "calculateIncomeTax:cumulative",
    fn: "calculateIncomeTax",
    signature: `calculateIncomeTax(input: { ${COMMON}; personalAllowance?: number; cumulativePaye: { monthNumber: number; cumulativeGrossIncome: number; cumulativeTaxPaid: number } }): ${INCOME_TAX_OUTPUT}`,
    sourceFile: "src/incomeTax.ts",
    field: "total",
    params: {
      taxYear,
      country,
      personalAllowance: optNum(12570),
      "cumulativePaye.monthNumber": num(1, 12),
      "cumulativePaye.cumulativeGrossIncome": num(...INCOME_LIMITS),
      "cumulativePaye.cumulativeTaxPaid": num(),
    },
    base: { taxYear: "2025/26", cumulativePaye: { monthNumber: 6, cumulativeGrossIncome: 30000, cumulativeTaxPaid: 1000 } },
  },
  ...class1("calculateEmployeeNationalInsurance", EMPLOYEE_NI_LIMITS),
  ...class1("calculateEmployerNationalInsurance", EMPLOYER_NI_LIMITS),
  {
    id: "calculateClass2NationalInsurance",
    fn: "calculateClass2NationalInsurance",
    signature: `calculateClass2NationalInsurance(input: { taxYear?: ${TAX_YEAR}; grossAnnualProfit?: number }): number`,
    sourceFile: "src/nationalInsurance.ts",
    field: "",
    params: { taxYear, grossAnnualProfit: optNum(6725, 6845, 7105, 11908, 12570) },
    base: { taxYear: "2023/24", grossAnnualProfit: 30000 },
  },
  {
    id: "calculateClass3NationalInsurance",
    fn: "calculateClass3NationalInsurance",
    signature: `calculateClass3NationalInsurance(input: { taxYear?: ${TAX_YEAR} }): number`,
    sourceFile: "src/nationalInsurance.ts",
    field: "",
    params: { taxYear },
    base: { taxYear: "2025/26" },
  },
  {
    id: "calculateClass4NationalInsurance",
    fn: "calculateClass4NationalInsurance",
    signature: `calculateClass4NationalInsurance(input: { taxYear?: ${TAX_YEAR}; grossAnnualProfit: number }): number`,
    sourceFile: "src/nationalInsurance.ts",
    field: "",
    params: { taxYear, grossAnnualProfit: num(11908, 12570, 50270) },
    base: { taxYear: "2025/26", grossAnnualProfit: 30000 },
  },
  {
    id: "calculateStudentLoanRepayments",
    fn: "calculateStudentLoanRepayments",
    signature: `calculateStudentLoanRepayments(input: { ${COMMON}; grossAnnualIncome: number; studentLoanPlanNo: 1 | 2 | 4 | 5 | "postgrad" }): number`,
    sourceFile: "src/studentLoan.ts",
    field: "",
    params: {
      taxYear,
      country,
      grossAnnualIncome: num(
        20195, 21000, 22015, 24990, 25000, 25375, 26065, 26900, 27295, 27660, 28470, 29385, 31395, 32745, 33795,
      ),
      studentLoanPlanNo: choice([1, 2, 4, 5, "postgrad"]),
    },
    base: { taxYear: "2025/26", grossAnnualIncome: 40000, studentLoanPlanNo: 2 },
  },
  {
    id: "calculatePensionAnnualAllowance",
    fn: "calculatePensionAnnualAllowance",
    signature: `calculatePensionAnnualAllowance(input: { taxYear?: ${TAX_YEAR}; totalAnnualIncome: number; retrospectivePensionPaymentsTaxRelief?: number; employeeDcPensionContributions?: number; employerDcPensionContributions?: number; lumpSumDeathBenefits?: number; annualAllowanceCarryForward?: number }): { adjustedIncome: number; thresholdIncome: number; reduction: number; allowance: number; carryForward: number; availableAllowance: number }`,
    sourceFile: "src/pensionAnnualAllowance.ts",
    field: "availableAllowance",
    params: {
      taxYear,
      totalAnnualIncome: num(200000, 240000, 260000, 312000, 360000),
      retrospectivePensionPaymentsTaxRelief: optNum(),
      employeeDcPensionContributions: optNum(40000, 60000),
      employerDcPensionContributions: optNum(40000, 60000),
      lumpSumDeathBenefits: optNum(),
      annualAllowanceCarryForward: optNum(),
    },
    base: { taxYear: "2025/26", totalAnnualIncome: 280000, employerDcPensionContributions: 20000 },
  },
  {
    id: "calculateCorporationTax",
    fn: "calculateCorporationTax",
    signature: `calculateCorporationTax(input: { taxYear?: ${TAX_YEAR}; profits: number }): number`,
    sourceFile: "src/corporationTax.ts",
    field: "",
    params: { taxYear, profits: num(50000, 250000) },
    base: { taxYear: "2025/26", profits: 100000 },
  },
  {
    id: "calculateApprenticeshipLevy",
    fn: "calculateApprenticeshipLevy",
    signature: `calculateApprenticeshipLevy(input: { taxYear?: ${TAX_YEAR}; annualPayBill: number }): number`,
    sourceFile: "src/apprenticeshipLevy.ts",
    field: "",
    params: { taxYear, annualPayBill: num(15000, 3000000) },
    base: { taxYear: "2025/26", annualPayBill: 5000000 },
  },
  {
    id: "calculateDividendTax",
    fn: "calculateDividendTax",
    signature: `calculateDividendTax(input: { taxYear?: ${TAX_YEAR}; nonDividendTaxableIncome: number; dividendIncome: number; personalAllowance?: number }): { total: number; breakdown: { basicRateDividendTax: number; higherRateDividendTax: number; additionalRateDividendTax: number } }`,
    sourceFile: "src/dividendTax.ts",
    field: "total",
    params: {
      taxYear,
      nonDividendTaxableIncome: num(12570, 50270, 100000, 125140, 150000),
      dividendIncome: num(500, 1000, 2000, 37700),
      personalAllowance: optNum(12570),
    },
    base: { taxYear: "2025/26", nonDividendTaxableIncome: 30000, dividendIncome: 5000 },
  },
];
