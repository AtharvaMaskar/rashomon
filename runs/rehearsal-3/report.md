# Rashomon night report, 2026-12-23

The words are by a Claude model; the facts, tables and links are by our program.

The crew checked 4 cases in your tax library overnight and added 3 new tests to the code. In those 3 cases, the code gave the same amounts as the AI readers of the written rules. The most important finding is 1 income tax case that the written rules do not settle. It is something to check, not a known bug. Nothing is waiting for your approval or your answer.

## Needs your approval

Nothing.

## Needs your answer

Nothing.

## Added to the code

The crew added 3 new tests, and they are now part of the code. The first protects the tax-free allowance for 2025/26: with income a hair under £125,140, the allowance is £1. The second protects income tax for 2023/24 in England, Northern Ireland and Wales: with income of £150,000 and no tax-free allowance, the tax is £53,703. The third protects employee National Insurance for 2023/24: with yearly pay of £60,000 in category B, the charge is £1,645.77. In all 3 cases, the 3 AI readers of the written rules gave the same amount as the code. That is a good clue, but it is not certain.

| The situation | The code gives | Test |
| --- | --- | --- |
| `Personal allowance: tax year 2025/26, taxable annual income £125,139.999` | `£1` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/15 |
| `Income tax: tax year 2023/24, country England/NI/Wales, taxable annual income £150,000, personal allowance £0` | `£53,703` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/16 |
| `Employee national insurance: tax year 2023/24, ni category B, gross annual income £60,000` | `£1,645.77` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/17 |

## The rules don't say

The open case is about income tax worked out month by month in 2025/26. A person has earned £150,000 by month 1, has paid no tax yet, and has a yearly tax-free allowance of £12,570. The code gives tax of about £53,231.63. Of the 3 AI readers, 2 reached the same amount, but 1 of them had to assume how the allowance is treated. The other reader said there was not enough information. The library's own guide says the allowance is spread over the months, but that reader found that one of the guide's examples only works with a full yearly allowance, reduced for high income. So it is unclear whether £1,047.50 or the full £12,570 should be taken off in month 1. The income tax section of the library's guide would settle this, if it said plainly which amount to use and whether it shrinks for high income.

- `calculateIncomeTax`: 1 with no written rule, for example case e572f4b67a71, `Income tax: tax year 2025/26, country England/NI/Wales, personal allowance £12,570, month number 1, cumulative gross income £150,000, cumulative tax paid £0`

## What went wrong

Nothing.

## Tomorrow

Many areas have not been looked at yet, including employer National Insurance, student loans, corporation tax, dividend tax and the pension allowance. Another 19 checks were left out because the crew had no written rules for them, all for the tax years 2022/23 and 2023/24.

## The numbers

- cases: 4: 3 tests added, 0 matched with no test added, 0 need approval, 0 need an answer, 1 with no rule, 0 failed
- spend: $1.28 of $2.50
- hours really running: 0.17
- restarts: 2 (2 kills on purpose), 111 seconds to recover in total
- planted bugs: 97, missed by the target's tests: 24
- repeats caught: 0, teams moved for repeats: 0
- Situations are told apart by single limits, so two cases that differ only in a combined total can count as the same.

|  | Swarm | Boundary rules |
| --- | --- | --- |
| cases | 4 | 0 |
| matches | 3 | 0 |
| disagreements | 0 | 0 |
| questions | 0 | 0 |

Not checked:

- 19 suggested or boundary cases left out, no rules held: calculateApprenticeshipLevy 2022/23: 1; calculateApprenticeshipLevy 2023/24: 1; calculateClass2NationalInsurance 2022/23: 1; calculateClass3NationalInsurance 2022/23: 1; calculateClass4NationalInsurance 2022/23: 1; calculateDividendTax 2022/23: 1; calculateEmployeeNationalInsurance 2022/23: 3; calculateEmployeeNationalInsurance 2023/24: 1; calculateEmployerNationalInsurance 2022/23: 2; calculateEmployerNationalInsurance 2023/24: 1; calculateIncomeTax 2022/23: 3; calculatePersonalAllowance 2022/23: 1; calculateStudentLoanRepayments 2022/23: 1; calculateStudentLoanRepayments 2023/24: 1
- never tried: calculatePersonalAllowance, angles time, people, order
- never tried: calculateIncomeTax, angles money, people, order
- never tried: calculateIncomeTax:cumulative, angles money, time, order
- never tried: calculateEmployeeNationalInsurance, angles money, time, people
- never tried: calculateEmployeeNationalInsurance:dated, angles money, time, people, order
- never tried: calculateEmployerNationalInsurance, angles money, time, people, order
- never tried: calculateEmployerNationalInsurance:dated, angles money, time, people, order
- never tried: calculateClass2NationalInsurance, angles money, time, people, order
- never tried: calculateClass3NationalInsurance, angles money, time, people, order
- never tried: calculateClass4NationalInsurance, angles money, time, people, order
- never tried: calculateStudentLoanRepayments, angles money, time, people, order
- never tried: calculatePensionAnnualAllowance, angles money, time, people, order
- never tried: calculateCorporationTax, angles money, time, people, order
- never tried: calculateApprenticeshipLevy, angles money, time, people, order
- never tried: calculateDividendTax, angles money, time, people, order
- 14 suggested cases were skipped
- 630 boundary cases were skipped

The witnesses' agreement is a clue, not proof. All three are Claude models (claude-opus-5-6, claude-sonnet-5-6, claude-fable-5-2) and may share mistakes.

<details>
<summary>Exact data</summary>

```json
{
  "date": "2026-12-23",
  "night": {
    "hoursRunning": 0.17,
    "restarts": 2,
    "killsOnPurpose": 2,
    "secondsToRecover": [
      104,
      7
    ],
    "secondsDownInTotal": 111
  },
  "money": {
    "spentBeforeReportUsd": 1.28,
    "limitUsd": 2.5
  },
  "counts": {
    "cases": 4,
    "testsAdded": 3,
    "matchedNoTestAdded": 0,
    "needsApproval": 0,
    "needsAnswer": 0,
    "waitingForYou": 0,
    "noRule": 1,
    "failed": 0,
    "fromScouts": 4,
    "fromEdgeRules": 0,
    "plantedBugs": 97,
    "plantedBugsMissedByExistingTests": 24,
    "repeatsCaught": 0,
    "teamsMovedForRepeats": 0,
    "errors": 0,
    "suggestionsSkipped": 14,
    "edgeCasesSkipped": 630,
    "leftOutForWantOfRules": 19
  },
  "documents": [
    {
      "name": "library README, `calculatePersonalAllowance`"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
    },
    {
      "name": "library README, `calculateEmployeeNationalInsurance`"
    },
    {
      "name": "library README, `calculateIncomeTax`"
    }
  ],
  "cases": [
    {
      "caseId": "1d62ce71cbaf",
      "function": "calculatePersonalAllowance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "taxableAnnualIncome": 125139.999
      },
      "codeGave": 1,
      "witnesses": [
        {
          "says": 1,
          "reason": "The income is £25,139.999 over £100,000, so the £12,570 allowance for 2025/26 (excerpt 5) is reduced by £12,569.9995 to £0.0005. That is not a whole number of pounds, so it is rounded up to £1.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        },
        {
          "says": 1,
          "reason": "The reduction is (125,139.999 − 100,000) / 2 = 12,569.9995, leaving 0.0005 of the £12,570 allowance. As this is not a whole number of pounds, it is rounded up to £1.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        },
        {
          "says": 1,
          "reason": "Income exceeds £100,000 by £25,139.999, so the £12,570 allowance (the 2025/26 figure, also in excerpt 5) is reduced by £12,569.9995, leaving £0.0005. That is not a whole number of pounds, so it is rounded up to £1.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/15"
    },
    {
      "caseId": "905c81791eca",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "country": "England/NI/Wales",
        "taxableAnnualIncome": 150000,
        "personalAllowance": 0
      },
      "codeGave": 53703,
      "witnesses": [
        {
          "says": 53703,
          "reason": "With a zero personal allowance, all £150,000 is taxed using the 2023 to 2024 bands: 37,700 at 20% = 7,540, 87,440 at 40% = 34,976, and 24,860 at 45% = 11,187. These add up to 53,703.",
          "quote": "| Higher rate | 40% | £37,701 to £125,140 | £37,701 to £125,140 | £37,701 to £125,140 | £37,701 to £125,140 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        },
        {
          "says": 53703,
          "reason": "With a personal allowance of 0, all £150,000 is taxed under the 2023/24 bands: 20% on £37,700 (£7,540), 40% on £87,440 (£34,976) and 45% on £24,860 above £125,140 (£11,187). No rounding is applied to the raw calculation, and the total is £53,703.",
          "quote": "| Higher rate | 40% | £37,701 to £125,140 | £37,701 to £125,140 | £37,701 to £125,140 | £37,701 to £125,140 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        },
        {
          "says": 53703,
          "reason": "With a personal allowance of 0, all £150,000 is income after allowances for 2023/24: 20% of £37,700 (7,540) + 40% of £87,440 (34,976) + 45% of the £24,860 above £125,140 (11,187) = 53,703.",
          "quote": "Higher rate | 40% | £37,701 to £125,140",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/16"
    },
    {
      "caseId": "acf540885e2d",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at the order of events",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "niCategory": "B",
        "grossAnnualIncome": 60000
      },
      "codeGave": 1645.77,
      "witnesses": [
        {
          "says": 1645.77,
          "reason": "The 2023/24 default uses the rates from 6 January 2024 all year (README example: 10% all year) with weekly thresholds, so category B pays 3.85% between £12,584 (242×52) and £50,284 (967×52), and 2% above. That gives 37,700×3.85% = 1,451.45 plus 9,716×2% = 194.32, total 1,645.77.",
          "quote": "| Married women’s reduced rate between primary threshold and upper earnings limit | 1.85% | 1.85% | 1.85% | 3.85% | 5.85% | 5.85% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        },
        {
          "says": 1645.77,
          "reason": "The 2023/24 default uses the rates from 6 January 2024, so category B pays the 3.85% reduced rate (excerpt 6) and 2% above the upper limit, on weekly thresholds of £242 and £967 (excerpt 5). This gives 52 × (725 × 3.85% + (60000/52 − 967) × 2%) = 1645.77.",
          "quote": "// 2741.60 (default: 10% all year)",
          "source": "library README, `calculateEmployeeNationalInsurance`"
        },
        {
          "says": 1645.77,
          "reason": "The README's 2023/24 default example (10% all year) shows the default uses the rates from 6 January 2024, so category B pays 3.85% between PT and UEL and 2% above. With default weekly thresholds (£242, £967): (967-242)*52*0.0385 = 1451.45, plus (60000-50284)*0.02 = 194.32, total 1645.77.",
          "quote": "Married women’s reduced rate between primary threshold and upper earnings limit | 1.85% | 1.85% | 1.85% | 3.85% | 5.85% | 5.85%",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/17"
    }
  ],
  "noRule": [
    {
      "function": "calculateIncomeTax",
      "count": 1,
      "examples": [
        {
          "caseId": "e572f4b67a71",
          "function": "calculateIncomeTax",
          "status": "no written rule",
          "foundBy": "an AI scout looking at kinds of people",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2025/26",
            "country": "England/NI/Wales",
            "personalAllowance": 12570,
            "cumulativePaye": {
              "monthNumber": 1,
              "cumulativeGrossIncome": 150000,
              "cumulativeTaxPaid": 0
            }
          },
          "codeGave": 53231.625,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "The excerpts say a provided allowance is used as given and that allowances are pro-rated monthly, but the £110,000 month 6 example only works with the full tapered allowance of £7,570, not a pro-rated one. For £150,000 in month 1 it is therefore unclear whether £1,047.50 or the full £12,570 is deduc"
            },
            {
              "says": 53231.625,
              "reason": "The supplied £12,570 allowance is pro-rated to £1,047.50 for month 1, leaving £148,952.50 taxable against annual bands, as the README's month-1 examples imply. Using excerpt 6's 2025/26 bands: 7,540 + 34,976 + 10,715.625 = 53,231.625, unrounded, with no tax previously paid.",
              "quote": "This cumulative mode implements HMRC PAYE rules where personal allowances are pro-rated monthly",
              "source": "library README, `calculateIncomeTax`"
            },
            {
              "says": 53231.625,
              "reason": "Supplied allowance pro-rated to month 1 is 12570/12 = 1047.50, so taxable is 148952.50; annual bands as in the README examples give 7540 + 34976 + 10715.625 = 53231.625, less 0 paid. Assumes the supplied allowance is pro-rated and not tapered, which the excerpts do not state outright.",
              "quote": "This cumulative mode implements HMRC PAYE rules where personal allowances are pro-rated monthly",
              "source": "library README, `calculateIncomeTax`"
            }
          ]
        }
      ]
    }
  ],
  "functionsWithoutRules": [],
  "neverTried": [
    {
      "function": "calculatePersonalAllowance",
      "angles": [
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateIncomeTax",
      "angles": [
        "money",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateIncomeTax:cumulative",
      "angles": [
        "money",
        "time",
        "order"
      ]
    },
    {
      "function": "calculateEmployeeNationalInsurance",
      "angles": [
        "money",
        "time",
        "people"
      ]
    },
    {
      "function": "calculateEmployeeNationalInsurance:dated",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateEmployerNationalInsurance",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateEmployerNationalInsurance:dated",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateClass2NationalInsurance",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateClass3NationalInsurance",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateClass4NationalInsurance",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateStudentLoanRepayments",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculatePensionAnnualAllowance",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateCorporationTax",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateApprenticeshipLevy",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateDividendTax",
      "angles": [
        "money",
        "time",
        "people",
        "order"
      ]
    }
  ],
  "leftOut": [
    {
      "what": "calculateApprenticeshipLevy 2022/23",
      "count": 1
    },
    {
      "what": "calculateApprenticeshipLevy 2023/24",
      "count": 1
    },
    {
      "what": "calculateClass2NationalInsurance 2022/23",
      "count": 1
    },
    {
      "what": "calculateClass3NationalInsurance 2022/23",
      "count": 1
    },
    {
      "what": "calculateClass4NationalInsurance 2022/23",
      "count": 1
    },
    {
      "what": "calculateDividendTax 2022/23",
      "count": 1
    },
    {
      "what": "calculateEmployeeNationalInsurance 2022/23",
      "count": 3
    },
    {
      "what": "calculateEmployeeNationalInsurance 2023/24",
      "count": 1
    },
    {
      "what": "calculateEmployerNationalInsurance 2022/23",
      "count": 2
    },
    {
      "what": "calculateEmployerNationalInsurance 2023/24",
      "count": 1
    },
    {
      "what": "calculateIncomeTax 2022/23",
      "count": 3
    },
    {
      "what": "calculatePersonalAllowance 2022/23",
      "count": 1
    },
    {
      "what": "calculateStudentLoanRepayments 2022/23",
      "count": 1
    },
    {
      "what": "calculateStudentLoanRepayments 2023/24",
      "count": 1
    }
  ],
  "errors": []
}
```

</details>
