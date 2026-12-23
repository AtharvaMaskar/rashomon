# Rashomon night report, 2026-12-23

The words are by a Claude model; the facts, tables and links are by our program.

Overnight the crew checked 125 cases in your tax code library and added 85 new tests. The most important finding is that the code gives £0 income tax for 2 Scottish cases where the written rules appear to require tax, £2,490.94 in the larger one. 3 possible fixes wait for your decision: those 2, and 1 on National Insurance. There is also something to check in the pension allowance: in 1 case the code gave an allowance below zero, but the rules we had do not say what the answer should be.

## Needs your approval

### Scottish income tax comes out as £0 when there is no tax-free allowance

The crew tried a person in Scotland in the 2024/25 tax year. They earn £12,570 and have a tax-free allowance of £0. The code said they owe £0 in income tax. All 3 AI readers of the government rates said £2,490.94.

If the readers are right, the code shows £2,490.94 too little tax for this person. Anyone relying on that figure would be told they owe nothing.

A possible fix is ready and passed the automatic quality check. Ask someone who knows the code or Scottish tax to look at it, then approve or reject it.

| What | Detail |
| --- | --- |
| The situation | `Income tax: tax year 2024/25, country Scotland, taxable annual income £12,570, personal allowance £0` |
| The code gives | `£0` |
| Witness 1 says | `£2,490.94`, because `With a personal allowance of 0, all £12,570 is taxed: £2,306 at 19% = 438.14, and the remaining £10,264 at 20% = 2,052.80. The total is 2,490.94, and the README says no rounding is applied.` |
| Witness 2 says | `£2,490.94`, because `With a personal allowance of 0, all £12,570 is taxed: £2,306 at 19% (£438.14) and the remaining £10,264 at 20% (£2,052.80), for a total of £2,490.94.` |
| Witness 3 says | `£2,490.94`, because `With a personal allowance of 0, all £12,570 is taxed under the Scottish 2024/25 bands: the first £2,306 at 19% (438.14) and the remaining £10,264 at 20% (2,052.80), giving 2,490.94.` |
| The quoted rule | `\| Starter tax rate \| 19% \| Up to £2,306 \| \| Basic tax rate \| 20% \| From £2,307 to £13,991 \|` from `https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Scotland` |
| The quoted rule | `\| Basic tax rate \| 20% \| From £2,307 to £13,991 \|` from `https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Scotland` |
| Link | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/18 |

### National Insurance looks too low for an employee who defers it

The crew tried an employee who earns £60,000, is paid monthly and is in the group that defers National Insurance. The rates used were those in force on 5 January 2024. The code gave £194.64 for the year. All 3 AI readers of the government rates said £948.48.

If the readers are right, the code is £753.84 too low for this person. Payroll figures for employees in this group could be too small.

A possible fix is ready and passed the automatic quality check. Ask someone who knows payroll to confirm how this group should be charged, then approve or reject it.

| What | Detail |
| --- | --- |
| The situation | `Employee national insurance: tax year 2023/24, gross annual income £60,000, ni category J, pay frequency monthly, date 2024-01-05` |
| The code gives | `£194.64` |
| Witness 1 says | `£948.48`, because `Category J is for employees deferring NI, charged at 2% above the primary threshold on 2024-01-05, and 2% also applies above the UEL. Monthly pay is 60000/12 = 5000, so (5000 - 1048) x 2% = 79.04 a month, x 12 = 948.48.` |
| Witness 2 says | `£948.48`, because `Category J is deferment, so 2% applies both between the monthly primary threshold (£1,048) and upper earnings limit (£4,189) and above it. On £5,000 a month this is 2% of £3,952 = £79.04, or £948.48 over 12 months.` |
| Witness 3 says | `£948.48`, because `Category J is the deferring-NI category, charged at 2% both below and above the Upper Earnings Limit on 5 January 2024. Monthly pay is 5000 against the 2023/24 monthly Primary Threshold of 1048, so (5000 - 1048) x 2% = 79.04 per month, x 12 = 948.48.` |
| The quoted rule | `Rate for employees deferring National Insurance \| 2% \| 2% \| 2% \| 2% \| 2% \| 2% \|` from `https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates` |
| The quoted rule | `\| Rate for employees deferring National Insurance \| 2% \| 2% \| 2% \| 2% \| 2% \| 2% \|` from `https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates` |
| Link | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/65 |

### Scottish income tax comes out as £0 when the tax-free allowance is reduced

The crew tried a person in Scotland in the 2025/26 tax year. They earn £12,570 and have a reduced tax-free allowance of £6,285. The code said they owe £0 in income tax. All 3 AI readers of the government rates said £1,228.73.

If the readers are right, the code shows £1,228.73 too little tax for this person. It is a different tax year from the other Scottish finding, so the problem may not be limited to one year.

A possible fix is ready and passed the automatic quality check. Have it reviewed together with the other Scottish finding, as the two look alike. Then approve or reject it.

| What | Detail |
| --- | --- |
| The situation | `Income tax: tax year 2025/26, country Scotland, taxable annual income £12,570, personal allowance £6,285` |
| The code gives | `£0` |
| Witness 1 says | `£1,228.73`, because `Income after the supplied allowance is 12,570 - 6,285 = 6,285. For 2025/26 in Scotland, 2,827 at 19% (537.13) plus the remaining 3,458 at the 20% basic rate (691.60) gives 1,228.73, and the README says no rounding is applied.` |
| Witness 2 says | `£1,228.73`, because `Taking the supplied allowance off the income leaves 12,570 − 6,285 = 6,285. Tax is 2,827 at 19% (537.13) plus 3,458 at 20% (691.60), giving 1,228.73.` |
| Witness 3 says | `£1,228.73`, because `Income above the supplied allowance is 12570 - 6285 = 6285. The first 2827 is taxed at 19% (537.13) and the remaining 3458 at the 20% basic rate (691.60), giving 1228.73 unrounded.` |
| The quoted rule | `\| Starter rate \| 19% \| Up to £3,967 \| Up to £2,827 \| Up to £2,306 \| Up to £2,162 \|` from `https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Scotland` |
| The quoted rule | `\| Starter tax rate \| 19% \| Up to £2,827 \| \| Basic tax rate \| 20% \| From £2,828 to £14,921 \|` from `https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Scotland` |
| The quoted rule | `\| Starter tax rate \| 19% \| Up to £2,827 \|` from `https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Scotland` |
| Link | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/90 |

## Needs your answer

Nothing.

## Added to the code

The crew added 85 new tests to the code. In each one, the code gave the same answer as the 3 AI readers of the written rules. That agreement is a clue that the answers are right, not a guarantee. The tests cover income tax, the tax-free personal allowance, National Insurance for employees, employers and the self-employed, voluntary National Insurance, dividend tax, student loan repayments, corporation tax and the apprenticeship levy. Many of them sit right at the edge of a tax band or limit. If a later change alters one of these answers, the test should flag it. The crew also planted 182 deliberate mistakes, and the tests that were there before missed 46 of them. No new test covers the pension allowance. 2 more cases matched but already had a proposed test from an earlier run. 3 other tests were not added, because none of the planted mistakes made them fail.

| The situation | The code gives | Test |
| --- | --- | --- |
| `Employee national insurance: gross annual income £60,000, tax year 2023/24, ni category B, rate basis blended` | `£2,211.27` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/19 |
| `Personal allowance: tax year 2026/27, taxable annual income £100,002.000001` | `£12,569` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/20 |
| `Income tax: tax year 2025/26, country England/NI/Wales, taxable annual income £125,140, personal allowance £0` | `£42,516` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/21 |
| `Employee national insurance: gross annual income £50,284` | `£3,016` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/22 |
| `Income tax: taxable annual income £50,270, personal allowance £0` | `£12,568` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/23 |
| `Employee national insurance: gross annual income £50,270, tax year 2025/26, pay frequency monthly` | `£3,015.40` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/24 |
| `Employee national insurance: gross annual income £30,000` | `£1,393.28` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/25 |
| `Personal allowance: country Scotland, taxable annual income minus £250,000,000` | `£12,570` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/26 |
| `Employer national insurance: tax year 2025/26, country Scotland, gross annual income £25,006, ni category F, pay frequency weekly` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/27 |
| `Employer national insurance: tax year 2025/26, gross annual income £50,269, ni category M, pay frequency monthly` | `£0.15` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/28 |
| `Income tax: tax year 2025/26, taxable annual income £16,537, personal allowance £12,570` | `£793.40` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/29 |
| `Income tax: country Scotland, month number 3, cumulative gross income £130,000, cumulative tax paid £0` | `£50,034.35` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/30 |
| `Employer national insurance: tax year 2026/27, gross annual income minus £1,000,000,000, ni category H, pay frequency monthly, rate basis blended` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/31 |
| `Income tax: personal allowance £0, month number 1, cumulative gross income £3,000, cumulative tax paid £0` | `£600` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/32 |
| `Dividend tax: tax year 2025/26, non dividend taxable income £149,999, dividend income £5,000` | `£1,770.75` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/33 |
| `Class2 national insurance: tax year 2023/24, gross annual profit 12570.004` | `£179.40` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/34 |
| `Class3 national insurance: ` | `£956.80` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/35 |
| `Class4 national insurance: tax year 2023/24, gross annual profit 50270.01` | `£3,393.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/36 |
| `Student loan repayments: tax year 2025/26, gross annual income £21,000, student loan plan no postgrad` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/37 |
| `Income tax: tax year 2025/26, month number 6, cumulative gross income £125,141, cumulative tax paid £1,000` | `£41,516.45` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/38 |
| `Class2 national insurance: tax year 2025/26` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/39 |
| `Class4 national insurance: tax year 2024/25, gross annual profit 50269.99` | `£2,262.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/40 |
| `Student loan repayments: tax year 2025/26, gross annual income £32,745, student loan plan no 4` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/41 |
| `Student loan repayments: tax year 2025/26, gross annual income £25,376, student loan plan no 2` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/42 |
| `Class2 national insurance: gross annual profit 12570.01` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/43 |
| `Class3 national insurance: tax year 2024/25` | `£907.40` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/44 |
| `Class4 national insurance: tax year 2025/26, gross annual profit 12570.005` | `£0.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/45 |
| `Student loan repayments: tax year 2025/26, gross annual income £26,065.004, student loan plan no 1` | `£0.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/46 |
| `Class2 national insurance: tax year 2023/24, gross annual profit 6844` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/47 |
| `Class4 national insurance: tax year 2023/24, gross annual profit -50270` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/48 |
| `Student loan repayments: tax year 2025/26, country Scotland, gross annual income £500,000,000, student loan plan no postgrad` | `£29,998,740` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/49 |
| `Student loan repayments: tax year 2025/26, gross annual income minus £250,000,000, student loan plan no 2` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/50 |
| `Corporation tax: tax year 2025/26, profits £0.99` | `£0.19` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/51 |
| `Apprenticeship levy: tax year 2025/26, annual pay bill £3,000,000.01` | `£0.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/52 |
| `Employer national insurance: tax year 2025/26, gross annual income £9,101` | `£616.35` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/53 |
| `Dividend tax: tax year 2025/26, non dividend taxable income £12,569.50, dividend income £501` | `£0.04` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/54 |
| `Apprenticeship levy: tax year 2024/25, annual pay bill £2,999,999.999` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/55 |
| `Dividend tax: tax year 2025/26, non dividend taxable income £49,270, dividend income £1,000.75` | `£44.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/56 |
| `Apprenticeship levy: tax year 2026/27, annual pay bill £500,000,000.005` | `£2,485,000.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/57 |
| `Employer national insurance: tax year 2025/26, gross annual income £30,000, ni category M` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/58 |
| `Dividend tax: tax year 2024/25, non dividend taxable income £124,000, dividend income £1,140.60` | `£216.24` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/59 |
| `Apprenticeship levy: tax year 2025/26, annual pay bill minus £500,000,000` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/60 |
| `Employer national insurance: tax year 2023/24, gross annual income £5,001, date 2023-04-06` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/61 |
| `Dividend tax: tax year 2023/24, non dividend taxable income £50,270, dividend income £1,000.50` | `£0.17` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/62 |
| `Student loan repayments: tax year 2025/26, gross annual income £33,795, student loan plan no 2` | `£479.25` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/63 |
| `Employer national insurance: tax year 2023/24, gross annual income £9,096.012, ni category B, pay frequency monthly, date 2024-01-06` | `£0.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/64 |
| `Employer national insurance: tax year 2025/26, gross annual income £5,003` | `£1.65` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/66 |
| `Employee national insurance: tax year 2023/24, gross annual income £12,584, ni category B, pay frequency monthly, date 2024-01-05` | `£0.47` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/67 |
| `Employee national insurance: tax year 2023/24, gross annual income £50,284, ni category B, pay frequency weekly, date 2024-01-05` | `£2,205.45` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/68 |
| `Employer national insurance: tax year 2023/24, gross annual income £50,270.01, ni category Z, pay frequency annual, date 2024-01-06` | `£0.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/69 |
| `Personal allowance: tax year 2025/26, taxable annual income £0.005` | `£12,570` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/70 |
| `Employer national insurance: tax year 2025/26, gross annual income £25,000, ni category S, pay frequency monthly` | `£0.60` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/71 |
| `Employer national insurance: tax year 2025/26, country Scotland, gross annual income £25,012, ni category K, pay frequency annual` | `£1.80` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/72 |
| `Employer national insurance: tax year 2025/26, gross annual income £9,097` | `£615.75` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/73 |
| `Class2 national insurance: tax year 2023/24, gross annual profit 0` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/74 |
| `Employer national insurance: tax year 2025/26, gross annual income £25,012, ni category E, pay frequency monthly, rate basis blended` | `£2.40` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/75 |
| `Class2 national insurance: ` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/76 |
| `Employer national insurance: tax year 2024/25, country Scotland, gross annual income £50,284, ni category Z, pay frequency annual, rate basis blended` | `£1.93` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/77 |
| `Employer national insurance: tax year 2023/24, gross annual income £9,100, date 2023-04-06` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/78 |
| `Class2 national insurance: tax year 2024/25` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/79 |
| `Income tax: tax year 2025/26, country England/NI/Wales, taxable annual income £50,270.01, personal allowance £12,570` | `£7,540.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/80 |
| `Income tax: tax year 2025/26, personal allowance £12,570, month number 12, cumulative gross income £150,000, cumulative tax paid £0` | `£48,046.50` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/81 |
| `Employee national insurance: gross annual income £12,576.01, pay frequency monthly` | `£0.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/82 |
| `Class3 national insurance: tax year 2026/27` | `£956.80` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/83 |
| `Student loan repayments: tax year 2024/25, gross annual income £40,000, student loan plan no 2` | `£1,143.45` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/84 |
| `Employee national insurance: gross annual income £50,270.01, pay frequency annual` | `£3,016.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/85 |
| `Income tax: tax year 2024/25, country England/NI/Wales, taxable annual income £125,140.01, personal allowance £0.01` | `£42,516` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/86 |
| `Employee national insurance: tax year 2025/26, gross annual income £500,000,000.005, ni category B, pay frequency monthly` | `£9,999,691.94` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/87 |
| `Student loan repayments: tax year 2025/26, gross annual income £25,000, student loan plan no 2` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/88 |
| `Income tax: tax year 2024/25, country Scotland, personal allowance £150,000, month number 10, cumulative gross income £125,000.005, cumulative tax paid £0` | `£0.00` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/89 |
| `Income tax: tax year 2025/26, taxable annual income £16,536, personal allowance £12,570` | `£793.20` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/91 |
| `Class4 national insurance: tax year 2023/24, gross annual profit 12200` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/92 |
| `Apprenticeship levy: annual pay bill £3,000,000` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/93 |
| `Class4 national insurance: tax year 2023/24, gross annual profit 12571` | `£0.09` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/94 |
| `Dividend tax: tax year 2025/26, non dividend taxable income £50,269, dividend income £5,000` | `£1,518.75` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/95 |
| `Class4 national insurance: tax year 2023/24, gross annual profit 50270` | `£3,393` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/96 |
| `Class4 national insurance: tax year 2024/25, gross annual profit 50270` | `£2,262` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/97 |
| `Apprenticeship levy: annual pay bill £3,000,200` | `£1` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/98 |
| `Class4 national insurance: tax year 2024/25, gross annual profit 50271` | `£2,262.02` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/99 |
| `Income tax: tax year 2025/26, month number 6, cumulative gross income £43,662, cumulative tax paid £1,000` | `£6,475.40` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/100 |
| `Class4 national insurance: gross annual profit 500000000.005` | `£10,001,256.60` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/101 |
| `Class4 national insurance: gross annual profit 50271` | `£2,262.02` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/102 |
| `Apprenticeship levy: tax year 2024/25, annual pay bill £0` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/103 |
| `Class4 national insurance: tax year 2026/27, gross annual profit 12569` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/104 |
| `Employee national insurance: tax year 2025/26, gross annual income £11,908` | `£0` | https://github.com/AtharvaMaskar/hmrc-income-tax/pull/105 |

## The rules don't say

In 32 cases the written rules did not settle the answer, so no test was added. The one to check first is the pension allowance: with an income of £300,000 and a carried-forward amount of minus £50,000, the code gave an allowance of minus £10,000. That looks odd, but the rules do not say how a negative carried-forward amount should be treated. The library's own guide should state this. It should also say what happens with negative profits, and whether a tax-free allowance typed in by the user is used as it stands for high incomes. Official government guidance would be needed for the rest: how fast the pension allowance shrinks for high earners, the formula for corporation tax on profits between £50,000 and £250,000, the yearly upper limit for employee National Insurance, and the rates for some National Insurance groups. The rules also do not say whether the personal allowance drops when income is only £1 over £100,000.

- `calculatePersonalAllowance`: 1 with no written rule, for example case ae90badd9305, `Personal allowance: tax year 2025/26, taxable annual income £100,001`
- `calculateIncomeTax`: 10 with no written rule, for example case 13804009b0b3, `Income tax: tax year 2023/24, country England/NI/Wales, taxable annual income £137,710, personal allowance £12,570`
- `calculateEmployeeNationalInsurance`: 7 with no written rule, for example case 5708dbfab953, `Employee national insurance: gross annual income £60,000, tax year 2023/24, pay frequency annual`
- `calculateClass3NationalInsurance`: 2 with no written rule, for example case 1b597eab0f1e, `Class3 national insurance: tax year 2025/26`
- `calculatePensionAnnualAllowance`: 5 with no written rule, for example case 698aff03bc56, `Pension annual allowance: total annual income £300,000, annual allowance carry forward minus £50,000`
- `calculateCorporationTax`: 3 with no written rule, for example case 5b40090f0e24, `Corporation tax: tax year 2023/24, profits £50,000.01`
- `calculateDividendTax`: 1 with no written rule, for example case 07cfc24db102, `Dividend tax: tax year 2026/27, non dividend taxable income £150,000, dividend income £500.75`
- `calculateEmployerNationalInsurance`: 2 with no written rule, for example case 84298e396e18, `Employer national insurance: tax year 2023/24, gross annual income £25,000, ni category N, pay frequency monthly, date 2024-01-06`
- `calculateClass2NationalInsurance`: 1 with no written rule, for example case dee518c0fbfd, `Class2 national insurance: tax year 2023/24`

## What went wrong

- case ca8bfa7627d2 (`calculatePersonalAllowance`): `no planted bug made the test fail`
- case fc4cdaf66926 (`calculateIncomeTax`): `no planted bug made the test fail`
- case 88fa03953953 (`calculateCorporationTax`): `no planted bug made the test fail`
- `Structured output failed validation: $.suggestions is required; $.input is not allowed`

## Tomorrow

The pension allowance, corporation tax, dividend tax, student loan and personal allowance checks have not yet been tried from the angles of dates, kinds of people or order of events. 31 other cases were left out because there were no written rules for them, mostly for the 2022/23 tax year.

## The numbers

- cases: 125: 85 tests added, 2 matched with no test added, 3 need approval, 0 need an answer, 32 with no rule, 3 failed
- spend: $23.81 of $25.00
- hours really running: 6.23
- restarts: 2 (2 kills on purpose), 78 seconds to recover in total
- planted bugs: 182, missed by the target's tests: 46
- repeats caught: 5, teams moved for repeats: 0
- Situations are told apart by single limits, so two cases that differ only in a combined total can count as the same.

|  | Swarm | Boundary rules |
| --- | --- | --- |
| cases | 100 | 25 |
| matches | 69 | 21 |
| disagreements | 3 | 0 |
| questions | 0 | 0 |

Not checked:

- 31 suggested or boundary cases left out, no rules held: calculateApprenticeshipLevy 2022/23: 2; calculateApprenticeshipLevy 2023/24: 1; calculateClass2NationalInsurance 2022/23: 3; calculateClass3NationalInsurance 2022/23: 2; calculateClass4NationalInsurance 2022/23: 4; calculateDividendTax 2022/23: 1; calculateEmployeeNationalInsurance 2022/23: 3; calculateEmployeeNationalInsurance 2023/24: 2; calculateEmployerNationalInsurance 2022/23: 5; calculateEmployerNationalInsurance 2023/24: 1; calculateIncomeTax 2022/23: 3; calculateIncomeTax 2023/24: 1; calculatePersonalAllowance 2022/23: 1; calculateStudentLoanRepayments 2022/23: 1; calculateStudentLoanRepayments 2023/24: 1
- never tried: calculatePersonalAllowance, angles time, people, order
- never tried: calculateIncomeTax, angles people, order
- never tried: calculateIncomeTax:cumulative, angles time, order
- never tried: calculateEmployeeNationalInsurance, angles time, people
- never tried: calculateEmployerNationalInsurance, angles people, order
- never tried: calculateClass2NationalInsurance, angles people, order
- never tried: calculateClass3NationalInsurance, angles people, order
- never tried: calculateStudentLoanRepayments, angles time, people, order
- never tried: calculatePensionAnnualAllowance, angles time, people, order
- never tried: calculateCorporationTax, angles time, people, order
- never tried: calculateApprenticeshipLevy, angles people, order
- never tried: calculateDividendTax, angles time, people, order
- 3 suggested cases were skipped
- 604 boundary cases were skipped

The witnesses' agreement is a clue, not proof. All three are Claude models (claude-opus-5-6, claude-sonnet-5-6, claude-fable-5-2) and may share mistakes.

<details>
<summary>Exact data</summary>

```json
{
  "date": "2026-12-23",
  "night": {
    "hoursRunning": 6.23,
    "restarts": 2,
    "killsOnPurpose": 2,
    "secondsToRecover": [
      56,
      22
    ],
    "secondsDownInTotal": 78
  },
  "money": {
    "spentBeforeReportUsd": 23.81,
    "limitUsd": 25
  },
  "counts": {
    "cases": 125,
    "testsAdded": 85,
    "matchedNoTestAdded": 2,
    "needsApproval": 3,
    "needsAnswer": 0,
    "waitingForYou": 3,
    "noRule": 32,
    "failed": 3,
    "fromScouts": 100,
    "fromEdgeRules": 25,
    "plantedBugs": 182,
    "plantedBugsMissedByExistingTests": 46,
    "repeatsCaught": 5,
    "teamsMovedForRepeats": 0,
    "errors": 1,
    "suggestionsSkipped": 3,
    "edgeCasesSkipped": 604,
    "leftOutForWantOfRules": 31
  },
  "documents": [
    {
      "name": "library README, `calculatePersonalAllowance`"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Scotland"
    },
    {
      "name": "library README, `calculateEmployeeNationalInsurance`"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, England and Northern Ireland"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Employee (primary) contribution rates"
    },
    {
      "name": "https://www.gov.uk/income-tax-rates, If you earn more than £100,000"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, England and Northern Ireland"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Personal Allowances"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Scotland"
    },
    {
      "name": "library README, `calculateEmployerNationalInsurance`"
    },
    {
      "name": "library README, `calculateIncomeTax`"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Dividends"
    },
    {
      "name": "library README, `calculateClass2NationalInsurance`"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
    },
    {
      "name": "https://www.gov.uk/corporation-tax-rates, Rates"
    },
    {
      "name": "library README, `calculateApprenticeshipLevy`"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Apprenticeship Levy"
    },
    {
      "name": "library README, `calculateDividendTax`"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Scotland"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Apprenticeship Levy"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Employer (secondary) contribution rates"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, England and Northern Ireland"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 1. Class 1 National Insurance thresholds"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.1 Employer rates"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.1 Class 2"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Employer (secondary) contribution rates"
    },
    {
      "name": "library README, Formatting and rounding output"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Student loan and postgraduate loan recovery"
    },
    {
      "name": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Employee (primary) contribution rates"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Scotland"
    },
    {
      "name": "library README, `calculatePensionAnnualAllowance`"
    },
    {
      "name": "https://www.gov.uk/government/publications/rates-and-allowances-pension-schemes/pension-schemes-rates, Minimum reduced (or tapered) annual allowance"
    },
    {
      "name": "https://www.gov.uk/tax-on-dividends, How much tax you pay"
    }
  ],
  "cases": [
    {
      "caseId": "1d62ce71cbaf",
      "function": "calculatePersonalAllowance",
      "status": "matched, no test added",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "an earlier run already opened a pull request: https://github.com/AtharvaMaskar/hmrc-income-tax/pull/15",
      "input": {
        "taxYear": "2025/26",
        "taxableAnnualIncome": 125139.999
      },
      "codeGave": 1,
      "witnesses": [
        {
          "says": 1,
          "reason": "Income exceeds £100,000 by £25,139.999, so the £12,570 allowance for 2025/26 is reduced by £12,569.9995, leaving £0.0005. That is not a whole number of pounds, so it is rounded up to £1.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        },
        {
          "says": 1,
          "reason": "The excess over £100,000 is £25,139.999, so half of it (£12,569.9995) taken from the 2025/26 allowance of £12,570 leaves £0.0005. That is not a whole number of pounds, so it is rounded up to £1.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        },
        {
          "says": 1,
          "reason": "Income exceeds £100,000 by £25,139.999, so the £12,570 allowance is reduced by £12,569.9995, leaving £0.0005. That is not a whole number of pounds, so it is rounded up to £1.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/15"
    },
    {
      "caseId": "3fb782d52a24",
      "function": "calculateIncomeTax",
      "status": "needs your approval",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the code differs from what the witnesses agreed; a person must decide on the possible fix (SonarQube gate OK)",
      "input": {
        "taxYear": "2024/25",
        "country": "Scotland",
        "taxableAnnualIncome": 12570,
        "personalAllowance": 0
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 2490.94,
          "reason": "With a personal allowance of 0, all £12,570 is taxed: £2,306 at 19% = 438.14, and the remaining £10,264 at 20% = 2,052.80. The total is 2,490.94, and the README says no rounding is applied.",
          "quote": "| Starter tax rate | 19% | Up to £2,306 |\n| Basic tax rate | 20% | From £2,307 to £13,991 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Scotland"
        },
        {
          "says": 2490.94,
          "reason": "With a personal allowance of 0, all £12,570 is taxed: £2,306 at 19% (£438.14) and the remaining £10,264 at 20% (£2,052.80), for a total of £2,490.94.",
          "quote": "| Starter tax rate | 19% | Up to £2,306 |\n| Basic tax rate | 20% | From £2,307 to £13,991 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Scotland"
        },
        {
          "says": 2490.94,
          "reason": "With a personal allowance of 0, all £12,570 is taxed under the Scottish 2024/25 bands: the first £2,306 at 19% (438.14) and the remaining £10,264 at 20% (2,052.80), giving 2,490.94.",
          "quote": "| Basic tax rate | 20% | From £2,307 to £13,991 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Scotland"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/18"
    },
    {
      "caseId": "d5c663fbd933",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at the order of events",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "grossAnnualIncome": 60000,
        "taxYear": "2023/24",
        "niCategory": "B",
        "rateBasis": "blended"
      },
      "codeGave": 2211.27,
      "witnesses": [
        {
          "says": 2211.27,
          "reason": "Applying the same 39/13-week blend to the category B reduced rates (5.85% and 3.85%) gives 5.35%. With the default weekly thresholds (£242 and £967, times 52), 37,700 × 5.35% + 9,716 × 2% = 2,016.95 + 194.32 = 2,211.27.",
          "quote": "These give the correct annual total for pay spread evenly across the year, e.g. 11.5% for 2023/24 (39 weeks at 12% and 13 weeks at 10%).",
          "source": "library README, `calculateEmployeeNationalInsurance`"
        },
        {
          "says": 2211.27,
          "reason": "Category B blends 5.85% for 39 weeks and 3.85% for 13 weeks (excerpt 6) to 5.35%, with 2% above the upper limit. Using the default weekly thresholds of £242 and £967 (×52), this is 37,700 × 5.35% + 9,716 × 2% = 2211.27.",
          "quote": "`\"blended\"`: HMRC's whole-year rates (as published for company directors). These give the correct annual total for pay spread evenly across the year, e.g. 11.5% for 2023/24 (39 weeks at 12% and 13 weeks at 10%).",
          "source": "library README, `calculateEmployeeNationalInsurance`"
        },
        {
          "says": 2211.27,
          "reason": "Applying the same 39/13-week blend to the married women's reduced rate in excerpt 6 (5.85% and 3.85%) gives 5.35%; the excerpts do not state this category B figure outright, so it is inferred. On default weekly thresholds (PT £242, UEL £967): 725 x 52 x 5.35% = 2016.95, plus 2% of (60000 - 50284) = ",
          "quote": "These give the correct annual total for pay spread evenly across the year, e.g. 11.5% for 2023/24 (39 weeks at 12% and 13 weeks at 10%).",
          "source": "library README, `calculateEmployeeNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/19"
    },
    {
      "caseId": "242f426ededb",
      "function": "calculatePersonalAllowance",
      "status": "matched, no test added",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "an earlier run already opened a pull request: https://github.com/AtharvaMaskar/hmrc-income-tax/pull/2",
      "input": {
        "taxYear": "2024/25",
        "country": "Scotland",
        "taxableAnnualIncome": 100001.999999
      },
      "codeGave": 12570,
      "witnesses": [
        {
          "says": 12570,
          "reason": "Income exceeds £100,000 by 1.999999, so the reduction is 0.9999995, giving 12569.0000005, which is not a whole number of pounds and is rounded up to 12570. The £12,570 base allowance applies for 2024/25, including Scotland.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        },
        {
          "says": 12570,
          "reason": "The excess over £100,000 is £1.999999, giving a reduction of £0.9999995 and an allowance of £12,569.0000005, which rounds up to £12,570. The £12,570 standard allowance is given for 2024/25, including for Scotland.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        },
        {
          "says": 12570,
          "reason": "Income is £1.999999 over £100,000, so the reduction is £0.9999995, leaving £12,569.0000005 of the £12,570 allowance (the 2024/25 Scotland figure in excerpt 8). That is not a whole number of pounds, so it rounds up to £12,570.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/2"
    },
    {
      "caseId": "87cb56c27764",
      "function": "calculatePersonalAllowance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2026/27",
        "taxableAnnualIncome": 100002.000001
      },
      "codeGave": 12569,
      "witnesses": [
        {
          "says": 12569,
          "reason": "Income exceeds £100,000 by 2.000001, so the reduction is 1.0000005 and the allowance is 12570 - 1.0000005 = 12568.9999995. This is not a whole number of pounds, so it is rounded up to 12569.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        },
        {
          "says": 12569,
          "reason": "The excess over £100,000 is £2.000001, so the reduction is £1.0000005 and the allowance is £12,568.9999995 (from a £12,570 allowance for 2026/27), which rounds up to £12,569.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        },
        {
          "says": 12569,
          "reason": "Income exceeds £100,000 by £2.000001, so the £12,570 allowance is reduced by £1.0000005 to £12,568.9999995, which is not a whole number of pounds and rounds up to £12,569.",
          "quote": "Above £100,000 the allowance is reduced by £1 for every £2 of income, and a result that isn't a whole number of pounds is rounded up to the next £1",
          "source": "library README, `calculatePersonalAllowance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/20"
    },
    {
      "caseId": "f12124f5cbaf",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "country": "England/NI/Wales",
        "taxableAnnualIncome": 125140,
        "personalAllowance": 0
      },
      "codeGave": 42516,
      "witnesses": [
        {
          "says": 42516,
          "reason": "With a zero personal allowance, all £125,140 is taxable: 20% on the first £37,700 (£7,540) plus 40% on the remaining £87,440 (£34,976) gives £42,516. No income falls above £125,140, so no additional rate tax is due.",
          "quote": "| Higher rate | 40% | £37,701 to £125,140 | £37,701 to £125,140 | £37,701 to £125,140 | £37,701 to £125,140 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        },
        {
          "says": 42516,
          "reason": "With a personal allowance of 0, all £125,140 is banded: £37,700 at 20% (£7,540) plus £87,440 at 40% (£34,976), with nothing at the additional rate, which applies above £125,140.",
          "quote": "| Higher tax rate | 40% | From £37,701 to £125,140 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, England and Northern Ireland"
        },
        {
          "says": 42516,
          "reason": "With a personal allowance of 0, income after allowances is £125,140: the first £37,700 at 20% gives 7,540, and the remaining £87,440 at 40% gives 34,976. Nothing falls in the additional rate band, so the total is 42,516.",
          "quote": "Higher rate | 40% | £37,701 to £125,140",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/21"
    },
    {
      "caseId": "2bc4ed1333ee",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at the order of events",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "grossAnnualIncome": 50284
      },
      "codeGave": 3016,
      "witnesses": [
        {
          "says": 3016,
          "reason": "The defaults are 2026/27, category A and weekly pay, so £50,284 / 52 = £967 a week, exactly the upper earnings limit. All earnings above the £242 weekly primary threshold are charged at 8%: (967 - 242) × 8% × 52 = 3016.",
          "quote": "| A | 0% | 8% | 2% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Employee (primary) contribution rates"
        },
        {
          "says": 3016,
          "reason": "Defaults are 2026/27, category A, weekly pay: £50,284/52 = £967, exactly the weekly upper earnings limit. With the £242 primary threshold and 8% rate, this gives £725 × 8% = £58 a week, or £3,016 a year.",
          "quote": "payFrequency?: PayFrequency, // \"weekly\" (default), \"monthly\" or \"annual\", see below",
          "source": "library README, `calculateEmployeeNationalInsurance`"
        },
        {
          "says": 3016,
          "reason": "Defaults are 2026/27, category A and weekly pay. 50284/52 = £967 a week, exactly the weekly upper earnings limit, so (967 − 242) × 8% = £58 a week × 52 = 3016, with nothing charged at 2%.",
          "quote": "NI is charged separately on each payslip, using thresholds for that pay period.",
          "source": "library README, `calculateEmployeeNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/22"
    },
    {
      "caseId": "ca8bfa7627d2",
      "function": "calculatePersonalAllowance",
      "status": "failed",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "no planted bug made the test fail",
      "input": {
        "taxYear": "2023/24",
        "taxableAnnualIncome": 500000000.005
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "The income of about £500 million is far above £125,140, so the 2023/24 allowance of £12,570 is fully tapered to zero.",
          "quote": "This means your allowance is zero if your income is £125,140 or above.",
          "source": "https://www.gov.uk/income-tax-rates, If you earn more than £100,000"
        },
        {
          "says": 0,
          "reason": "The income of £500,000,000.005 is far above £125,140, so the allowance is fully tapered away for 2023/24.",
          "quote": "This means your allowance is zero if your income is £125,140 or above.",
          "source": "https://www.gov.uk/income-tax-rates, If you earn more than £100,000"
        },
        {
          "says": 0,
          "reason": "The income of £500,000,000.005 is far above £125,140, and the 2023/24 allowance of £12,570 with a £100,000 limit is fully tapered away, so the allowance is zero.",
          "quote": "This means your allowance is zero if your income is £125,140 or above.",
          "source": "https://www.gov.uk/income-tax-rates, If you earn more than £100,000"
        }
      ]
    },
    {
      "caseId": "350d087b016f",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxableAnnualIncome": 50270,
        "personalAllowance": 0
      },
      "codeGave": 12568,
      "witnesses": [
        {
          "says": 12568,
          "reason": "The defaults are 2026/27 and England/NI/Wales, and with a personal allowance of 0 the full £50,270 is income after allowances. That gives £37,700 at 20% (7,540) plus £12,570 at 40% (5,028), a total of 12,568.",
          "quote": "| Basic rate | 20% | Up to £37,700 | Up to £37,700 | Up to £37,700 | Up to £37,700 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        },
        {
          "says": 12568,
          "reason": "Defaults are 2026/27 and England/NI/Wales, and with a supplied allowance of 0 all £50,270 is taxable: £37,700 at 20% (£7,540) plus £12,570 at 40% (£5,028).",
          "quote": "| Basic tax rate | 20% | Up to £37,700 |\n| Higher tax rate | 40% | From £37,701 to £125,140 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, England and Northern Ireland"
        },
        {
          "says": 12568,
          "reason": "Defaults are 2026/27 and England/NI/Wales; with a personal allowance of 0, income after allowances is £50,270. The first £37,700 at 20% is £7,540 and the remaining £12,570 at the 40% higher rate (same table) is £5,028, giving £12,568.",
          "quote": "Basic rate | 20% | Up to £37,700",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/23"
    },
    {
      "caseId": "ccb7c7fd57bd",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at the order of events",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "grossAnnualIncome": 50270,
        "taxYear": "2025/26",
        "payFrequency": "monthly"
      },
      "codeGave": 3015.4,
      "witnesses": [
        {
          "says": 3015.4,
          "reason": "Monthly pay is 50270/12 = 4189.1667, so with the £1,048 primary threshold and category A rates (8% then 2%), the yearly NI is 12 × (3141 × 8% + 0.1667 × 2%) = 3015.36 + 0.04 = 3015.40. The README's weekly example (1393.28) shows that no per-payslip rounding is applied.",
          "quote": "| Upper earnings limit | £967 per week £4,189 per month £50,270 per year |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        },
        {
          "says": 3015.4,
          "reason": "Monthly pay is £50,270/12, charged under default category A with the 2025/26 monthly thresholds: 8% on £1,048 to £4,189 (£251.28) plus 2% on the remaining £0.1667. Twelve months gives £3,015.40, with no rounding applied.",
          "quote": "| Upper earnings limit | £967 per week £4,189 per month £50,270 per year |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        },
        {
          "says": 3015.4,
          "reason": "Category A (default), paid monthly: £50,270/12 = £4,189.17 a month against the 2025/26 monthly primary threshold £1,048 and upper earnings limit £4,189, with rates 8% and 2% from excerpt 6. (3,141 × 8% + 0.1667 × 2%) × 12 = 3,015.36 + 0.04 = 3,015.40; the README examples show no per-period rounding.",
          "quote": "Primary threshold | £242 per week £1,048 per month £12,570 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/24"
    },
    {
      "caseId": "6c00053ccfc7",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "grossAnnualIncome": 30000
      },
      "codeGave": 1393.28,
      "witnesses": [
        {
          "says": 1393.28,
          "reason": "Defaults are 2026/27, category A and weekly pay, so the yearly primary threshold is £242 x 52 = £12,584; £30,000 is below the upper earnings limit, so NI is 8% of (30,000 - 12,584) = 1393.28, consistent with the monthly example of 1393.92 using £12,576.",
          "quote": "| Weekly        | £242 a week                 | £12,584             |",
          "source": "library README, `calculateEmployeeNationalInsurance`"
        },
        {
          "says": 1393.28,
          "reason": "The defaults are 2026/27, category A and weekly pay, with a £242 weekly primary threshold and 8% up to the £967 upper earnings limit. So (30000/52 − 242) × 8% × 52 = 1393.28.",
          "quote": "payFrequency?: PayFrequency, // \"weekly\" (default), \"monthly\" or \"annual\", see below",
          "source": "library README, `calculateEmployeeNationalInsurance`"
        },
        {
          "says": 1393.28,
          "reason": "With all defaults (2026/27, category A, weekly pay), the yearly primary threshold is £12,584 and the category A rate is 8% (excerpt 7), with £30,000 below the upper earnings limit: (30,000 - 12,584) x 0.08 = 1393.28. The same method reproduces the documented monthly (1393.92) and annual (1394.40) ex",
          "quote": "| Weekly        | £242 a week                 | £12,584             |",
          "source": "library README, `calculateEmployeeNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/25"
    },
    {
      "caseId": "34e2c3556505",
      "function": "calculatePersonalAllowance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "country": "Scotland",
        "taxableAnnualIncome": -250000000
      },
      "codeGave": 12570,
      "witnesses": [
        {
          "says": 12570,
          "reason": "The tax year defaults to 2026/27, where the allowance is £12,570 and is reduced only for income above £100,000. An income of -250,000,000 is below that limit, so no reduction applies, and no excerpt states a special rule or error for negative income.",
          "quote": "The Personal Allowance goes down by £1 for every £2 of income above the £100,000 limit.",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Personal Allowances"
        },
        {
          "says": 12570,
          "reason": "The default tax year is 2026/27, with a £12,570 allowance, and a negative income is not above £100,000, so no reduction applies. The excerpts describe no special handling or rejection of negative income.",
          "quote": "The Personal Allowance goes down by £1 for every £2 of income above the £100,000 limit.",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Personal Allowances"
        },
        {
          "says": 12570,
          "reason": "The tax year defaults to 2026/27, where the Scottish standard allowance is £12,570 per year. The allowance is only reduced above £100,000, and an income of -250,000,000 is not above that limit, so the full allowance applies; the excerpts give no special rule for negative income.",
          "quote": "The standard employee personal allowance for the 2026 to 2027 tax year is:\n\n- £242 per week\n- £1,048 per month\n- £12,570 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Scotland"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/26"
    },
    {
      "caseId": "acbb98f0a573",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "country": "Scotland",
        "grossAnnualIncome": 25006,
        "niCategory": "F",
        "payFrequency": "weekly"
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "Employer NI is worked out per pay period, and £25,006 / 52 is about £480.88 a week, below the £481 weekly Freeport upper secondary threshold. Category F is charged 0% up to that threshold, so the result is 0.",
          "quote": "| Freeport upper secondary threshold | £481 per week £2,083 per month £25,000 per year |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        },
        {
          "says": 0,
          "reason": "Weekly pay is £25,006 / 52 ≈ £480.88, below the £481 weekly Freeport threshold, and category F is charged 0% up to that threshold. NI is worked out per pay period, so the annual £25,000 figure does not apply to weekly pay.",
          "quote": "| Freeport upper secondary threshold | £481 per week £2,083 per month £25,000 per year |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        },
        {
          "says": 0,
          "reason": "Employer NI is worked out per pay period, with 52 weeks to the year. £25,006 / 52 is about £480.88 a week, below the £481 weekly Freeport upper secondary threshold, and category F is charged 0% up to that threshold, so nothing is due.",
          "quote": "Freeport upper secondary threshold | £481 per week £2,083 per month £25,000 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/27"
    },
    {
      "caseId": "5198dba93fdc",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 50269,
        "niCategory": "M",
        "payFrequency": "monthly"
      },
      "codeGave": 0.1499999999994543,
      "witnesses": [
        {
          "says": 0.15,
          "reason": "Monthly pay is 50269/12 = £4,189.0833, which exceeds the 2025/26 monthly under-21 upper secondary threshold of £4,189 (£50,268 a year). Category M pays 0% up to that threshold and 15% above it, so the unrounded annual result is £1 × 15% = 0.15.",
          "quote": "Like employee NI, employer NI is worked out per pay period, so `payFrequency` makes a small difference here too.",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 0.15,
          "reason": "Employer NI is worked out per pay period (excerpt 2), so monthly pay is 50269/12 = 4189.083…, which is £0.083… above the £4,189 under-21 threshold. Category M charges 15% only on that balance, giving £0.0125 a month, or £0.15 a year, with no rounding applied.",
          "quote": "Upper secondary threshold (under 21) | £967 per week £4,189 per month £50,270 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        },
        {
          "says": 0.15,
          "reason": "Monthly pay is 50269/12 = £4,189.0833, which is £0.0833 above the 2025/26 monthly under-21 upper secondary threshold of £4,189 (excerpt 5). Category M pays 0% up to that threshold and 15% above it (excerpt 6), so 0.0833 x 15% x 12 months = £0.15, unrounded.",
          "quote": "Like employee NI, employer NI is worked out per pay period, so `payFrequency` makes a small difference here too.",
          "source": "library README, `calculateEmployerNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/28"
    },
    {
      "caseId": "b24cbf91778a",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "taxableAnnualIncome": 16537,
        "personalAllowance": 12570
      },
      "codeGave": 793.4000000000001,
      "witnesses": [
        {
          "says": 793.4,
          "reason": "The country defaults to England/NI/Wales. Income above the £12,570 personal allowance is 16,537 - 12,570 = 3,967, which falls entirely in the 2025/26 basic rate band, so tax is 20% of 3,967 = 793.4, with no rounding applied by the library.",
          "quote": "| Basic tax rate | 20% | Up to £37,700 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, England and Northern Ireland"
        },
        {
          "says": 793.4,
          "reason": "The £12,570 allowance is untaxed, leaving £16,537 − £12,570 = £3,967, all within the 20% basic band (up to £37,700) for 2025/26 in the default England/NI/Wales, giving £793.40. The README's cumulative example also shows the allowance being deducted from the income supplied.",
          "quote": "The Personal Allowance is the amount of income a person can get before they pay tax.",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Personal Allowances"
        },
        {
          "says": 793.4,
          "reason": "Country defaults to England/NI/Wales. Income after the 12,570 personal allowance is 16,537 - 12,570 = 3,967, which falls wholly in the 2025/26 basic rate band, so tax is 3,967 x 20% = 793.4.",
          "quote": "Basic rate | 20% | Up to £37,700",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/29"
    },
    {
      "caseId": "1cb265ddbedf",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at kinds of people",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "country": "Scotland",
        "cumulativePaye": {
          "monthNumber": 3,
          "cumulativeGrossIncome": 130000,
          "cumulativeTaxPaid": 0
        }
      },
      "codeGave": 50034.350000000006,
      "witnesses": [
        {
          "says": 50034.35,
          "reason": "The allowance is zero at £130,000, and the README's worked examples only fit if the full annual bands are applied to cumulative income, not pro-rated ones. The default 2026/27 Scottish bands then give 753.73 + 2597.80 + 2968.56 + 13161.96 + 28219.50 + 2332.80 = 50034.35, with no tax already paid to ",
          "quote": "This means your allowance is zero if your income is £125,140 or above.",
          "source": "https://www.gov.uk/income-tax-rates, If you earn more than £100,000"
        },
        {
          "says": 50034.35,
          "reason": "The allowance tapers to zero at this income, and the README's worked examples show the bands are applied at annual width. The 2026/27 Scottish bands on £130,000 give 753.73 + 2597.80 + 2968.56 + 13161.96 + 28219.50 + 2332.80 = 50034.35, with no tax already paid.",
          "quote": "This cumulative mode implements HMRC PAYE rules where personal allowances are pro-rated monthly and handles high earner tapering",
          "source": "library README, `calculateIncomeTax`"
        },
        {
          "says": 50034.35,
          "reason": "Defaults to 2026/27. At £130,000 cumulative income the allowance is tapered to zero, so the 2026/27 Scottish bands apply to the full £130,000: 753.73 + 2597.80 + 2968.56 + 13161.96 + 28219.50 + 2332.80 = 50034.35, less £0 already paid. The cumulative-mode allowance rule is inferred from the README e",
          "quote": "| Top tax rate | 48% | Above £125,140 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Scotland"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/30"
    },
    {
      "caseId": "853d0128c59c",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2026/27",
        "grossAnnualIncome": -1000000000,
        "niCategory": "H",
        "payFrequency": "monthly",
        "rateBasis": "blended"
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "The income is far below the upper earnings limit, so category H is charged at 0% and no 15% band is reached, giving 0. The excerpts state no special handling for negative income, so this applies the general rule as written.",
          "quote": "categories `H`, `M`, `V`, and `Z` attract 0% employer NI up to the upper earnings limit (£50,270/year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 0,
          "reason": "Category H pays 0% up to the upper earnings limit, and a negative income is below it with no earnings in any charged band, so no employer NI is due. The excerpts do not describe any special handling or error for negative input.",
          "quote": "categories `H`, `M`, `V`, and `Z` attract 0% employer NI up to the upper earnings limit (£50,270/year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 0,
          "reason": "A negative gross income lies entirely below the upper earnings limit, where category H attracts 0% employer NI, so no contribution is due. The excerpts do not describe any special handling of negative input, so this assumes the stated rate rule applies as written.",
          "quote": "categories `H`, `M`, `V`, and `Z` attract 0% employer NI up to the upper earnings limit (£50,270/year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/31"
    },
    {
      "caseId": "ba1856f0b303",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at kinds of people",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "personalAllowance": 0,
        "cumulativePaye": {
          "monthNumber": 1,
          "cumulativeGrossIncome": 3000,
          "cumulativeTaxPaid": 0
        }
      },
      "codeGave": 600,
      "witnesses": [
        {
          "says": 600,
          "reason": "The provided personal allowance of 0 is used, so all £3,000 is taxable in month 1. It falls within the 20% basic rate band whether or not that band is pro-rated monthly, giving 3000 × 0.2 = 600, with no tax already paid to subtract.",
          "quote": "Optional: if provided, uses this value; otherwise auto-calculates with tapering",
          "source": "library README, `calculateIncomeTax`"
        },
        {
          "says": 600,
          "reason": "The provided allowance of 0 is used, so all £3,000 is taxable at the 20% basic rate of the default 2026/27 England rates, giving £600 with nothing already paid. The README examples (£10,000 gives 1790.5) show the basic band is not reduced to a monthly amount, and £3,000 is within it either way only ",
          "quote": "personalAllowance?: number, // Optional: if provided, uses this value; otherwise auto-calculates with tapering",
          "source": "library README, `calculateIncomeTax`"
        },
        {
          "says": 600,
          "reason": "The supplied allowance of 0 is used, so all £3,000 is taxable. The README examples show only the allowance is pro-rated while the annual 20% basic band applies in full (e.g. £10,000 in month 1 gives 1790.5), so the month's tax is 3000 x 20% = 600, less 0 already paid.",
          "quote": "if provided, uses this value; otherwise auto-calculates with tapering",
          "source": "library README, `calculateIncomeTax`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/32"
    },
    {
      "caseId": "007cdbbbfbc3",
      "function": "calculateDividendTax",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "nonDividendTaxableIncome": 149999,
        "dividendIncome": 5000
      },
      "codeGave": 1770.75,
      "witnesses": [
        {
          "says": 1770.75,
          "reason": "Total income of £154,999 reduces the personal allowance to zero, and non-dividend income of £149,999 is already above the £125,140 additional rate threshold. The £5,000 of dividends less the £500 allowance leaves £4,500 taxed at the 2025/26 additional rate of 39.35%, which is £1,770.75.",
          "quote": "You only pay tax on any dividend income above the dividend allowance.",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Dividends"
        },
        {
          "says": 1770.75,
          "reason": "Total income of £154,999 reduces the personal allowance to zero, and non-dividend income of £149,999 is already in the additional rate band. After the £500 dividend allowance, £4,500 is taxed at 39.35%, giving £1,770.75.",
          "quote": "| Additional rate | 39.35% | 39.35% | 39.35% | 39.35% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Dividends"
        },
        {
          "says": 1770.75,
          "reason": "Total income of £154,999 tapers the personal allowance to zero, so the £149,999 of other income already sits above the £125,140 additional-rate threshold. All dividends fall in the additional band: £5,000 less the £500 allowance for 2025/26 leaves £4,500 taxed at 39.35%, giving £1,770.75.",
          "quote": "You only pay tax on any dividend income above the dividend allowance.",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Dividends"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/33"
    },
    {
      "caseId": "219de6664476",
      "function": "calculateClass2NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualProfit": 12570.004
      },
      "codeGave": 179.4,
      "witnesses": [
        {
          "says": 179.4,
          "reason": "The profit of 12570.004 is above the £12,570 limit for 2023/24, and no rounding of the input is described, so the annual flat-rate amount is due. Excerpt 5 gives £3.45 per week for 2023 to 2024; taking a year as 52 weeks, which the excerpts do not state, gives 179.4.",
          "quote": "For 2022/23 and 2023/24, it returns the annual flat-rate amount only for profits above the lower profits limit (£11,908 for 2022/23, £12,570 for 2023/24).",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 179.4,
          "reason": "12570.004 is above the £12,570 limit, and no rounding is described, so the annual amount applies. Excerpt 5 gives £3.45 per week for 2023/24, which I annualise over 52 weeks (the week count is not stated in the excerpts), giving 179.4.",
          "quote": "For 2022/23 and 2023/24, it returns the annual flat-rate amount only for profits above the lower profits limit (£11,908 for 2022/23, £12,570 for 2023/24).",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 179.4,
          "reason": "Profit of 12570.004 is above the £12,570 limit for 2023/24, so the annual flat-rate amount applies; excerpt 5 gives £3.45 per week for 2023 to 2024, and no rounding is applied (excerpt 3). The 52-week year (3.45 × 52 = 179.4) is my assumption, as the excerpts do not state the number of weeks.",
          "quote": "For 2022/23 and 2023/24, it returns the annual flat-rate amount only for profits above the lower profits limit (£11,908 for 2022/23, £12,570 for 2023/24).",
          "source": "library README, `calculateClass2NationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/34"
    },
    {
      "caseId": "150491e1c5d0",
      "function": "calculateClass3NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {},
      "codeGave": 956.8,
      "witnesses": [
        {
          "says": 956.8,
          "reason": "With no taxYear the default is 2026/27, whose Class 3 rate is £18.40 per week. The function returns the annual cost, and the twelve listed 2026 to 2027 Direct Debit payments (8 × £73.60 + 4 × £92.00) total £956.80, which is 52 weeks at £18.40.",
          "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
        },
        {
          "says": 956.8,
          "reason": "With no taxYear given, the default is 2026/27, whose weekly Class 3 rate is £18.40. The twelve monthly payments listed for 2026 to 2027 cover 52 weeks and total £956.80, which is the annual cost.",
          "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
        },
        {
          "says": 956.8,
          "reason": "With no taxYear given, the default is 2026/27 (excerpt 4), where the Class 3 weekly rate is £18.40. The function returns the annual cost (excerpt 2); 52 weeks × £18.40 = £956.80, which matches the sum of the twelve 2026 to 2027 Direct Debit payments (8 × £73.60 + 4 × £92.00).",
          "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/35"
    },
    {
      "caseId": "79af60c97738",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualProfit": 50270.01
      },
      "codeGave": 3393.0002,
      "witnesses": [
        {
          "says": 3393.0002,
          "reason": "For 2023/24, 9% applies to profits from £12,570 to £50,270 (37,700 × 9% = 3,393) and 2% applies to the £0.01 above the upper limit (0.0002), giving 3393.0002. Excerpt 3 says rounding is kept separate from the raw calculations, so the result is unrounded.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 3393.0002,
          "reason": "For 2023/24, 9% applies to £37,700 (from £12,570 to £50,270), giving £3,393, and 2% applies to the £0.01 above, giving £0.0002. The README says rounding is left to the application, so the result is unrounded.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 3393.0002,
          "reason": "For 2023/24 the limits are £12,570 and £50,270, so (50270 - 12570) x 9% = 3393, plus 0.01 x 2% = 0.0002 above the upper limit. The README says no rounding is applied, so the result is 3393.0002 (subject to floating-point noise).",
          "quote": "Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/36"
    },
    {
      "caseId": "43b93c987954",
      "function": "calculateStudentLoanRepayments",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 21000,
        "studentLoanPlanNo": "postgrad"
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "Deductions apply only when earnings are above the threshold; the income of £21,000 equals the 2025/26 postgraduate threshold, so nothing is above it and the repayment is 0.",
          "quote": "Employee earnings threshold for postgraduate loan | £21,000 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0,
          "reason": "The 2025/26 postgraduate loan threshold is £21,000 per year, and earnings of exactly £21,000 are not above it, so no repayment is due.",
          "quote": "If your employees’ earnings are above the earnings threshold, record their student loan and postgraduate loan deductions in your payroll software.",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0,
          "reason": "For 2025/26 the postgraduate loan threshold is £21,000 and deductions apply only to earnings above the threshold. An income of exactly £21,000 is not above it, so the repayment is 0.",
          "quote": "Employee earnings threshold for postgraduate loan | £21,000 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/37"
    },
    {
      "caseId": "de48eb759350",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "cumulativePaye": {
          "monthNumber": 6,
          "cumulativeGrossIncome": 125141,
          "cumulativeTaxPaid": 1000
        }
      },
      "codeGave": 41516.45,
      "witnesses": [
        {
          "says": 41516.45,
          "reason": "The worked examples apply full annual bands to cumulative income less the allowance, then subtract tax already paid. At £125,141 the allowance tapers to zero, so tax is 37,700 at 20% (7,540) + 87,440 at 40% (34,976) + 1 at 45% (0.45) = 42,516.45, less 1,000 paid = 41,516.45.",
          "quote": "the function returns the **tax due for that specific month only**, not the total cumulative tax",
          "source": "library README, `calculateIncomeTax`"
        },
        {
          "says": 41516.45,
          "reason": "Income above £125,140 removes the Personal Allowance, and the README examples imply annual bands are not pro-rated. Cumulative tax is £7,540 + £34,976 + £0.45 = £42,516.45, and subtracting the £1,000 already paid gives the month's tax.",
          "quote": "| Additional tax rate | 45% | Above £125,140 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, England and Northern Ireland"
        },
        {
          "says": 41516.45,
          "reason": "At £125,141 the allowance tapers to zero, so cumulative tax is 37,700 at 20% (7,540) + 87,440 at 40% (34,976) + £1 at 45% (0.45) = 42,516.45; less the £1,000 already paid gives 41,516.45. The README examples confirm the bands are applied in full, not pro-rated.",
          "quote": "In cumulative PAYE mode, the function returns the **tax due for that specific month only**, not the total cumulative tax.",
          "source": "library README, `calculateIncomeTax`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/38"
    },
    {
      "caseId": "ca3c1607bb9d",
      "function": "calculateClass2NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26"
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "The tax year 2025/26 is later than 2024/25, so the function returns 0. The omitted profit only means Class 2 is assumed payable, which does not change the stated 0 result for these years.",
          "quote": "so this returns `0` for 2024/25 and later",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "The tax year 2025/26 is later than 2024/25, so the documented return value is 0, even though profit is omitted.",
          "quote": "From 2024/25 onwards, Class 2 is treated as automatically paid for those with profits above the small profits threshold — so this returns `0` for 2024/25 and later.",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "The tax year 2025/26 falls in the '2024/25 and later' range, for which the rule says the function returns 0 without condition; the omitted-profit assumption only matters for the earlier flat-rate years.",
          "quote": "this returns `0` for 2024/25 and later",
          "source": "library README, `calculateClass2NationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/39"
    },
    {
      "caseId": "6a57f80a7e6e",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25",
        "grossAnnualProfit": 50269.99
      },
      "codeGave": 2261.9993999999997,
      "witnesses": [
        {
          "says": 2261.9994,
          "reason": "For 2024/25 the profit of 50269.99 lies between the £12,570 and £50,270 limits, so 6% applies to 37699.99, giving 2261.9994. Excerpt 3 says rounding is left to the application, so the raw figure is returned.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 2261.9994,
          "reason": "For 2024/25, profit of £50,269.99 is below the £50,270 Upper Profits Limit, so the charge is 6% of (50269.99 − 12570) = 2261.9994. The README says rounding is left to the application, so no rounding is applied.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 2261.9994,
          "reason": "For 2024/25 the profit of 50269.99 is below the £50,270 Upper Profits Limit, so only the 6% rate applies above the £12,570 Lower Profits Limit: (50269.99 - 12570) x 0.06 = 2261.9994. Excerpt 3 says the library does not round its output, so the value is left unrounded.",
          "quote": "Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9%",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/40"
    },
    {
      "caseId": "168c8904ca20",
      "function": "calculateStudentLoanRepayments",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 32745,
        "studentLoanPlanNo": 4
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "The 2025/26 plan 4 threshold is £32,745 and deductions apply only if earnings are above it; the income equals the threshold exactly, so nothing is due (9% of zero excess is also 0).",
          "quote": "Employee earnings threshold for student loan plan 4 | £32,745 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0,
          "reason": "In 2025/26 the Plan 4 threshold is £32,745 per year, and deductions apply only to earnings above the threshold. An income of exactly £32,745 is not above it, so the repayment is 0.",
          "quote": "Employee earnings threshold for student loan plan 4 | £32,745 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0,
          "reason": "The 2025/26 Plan 4 threshold is £32,745 and deductions apply only when earnings are above the threshold. Income of exactly £32,745 is not above it, so the repayment is 0.",
          "quote": "Employee earnings threshold for student loan plan 4 | £32,745 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/41"
    },
    {
      "caseId": "46a5a875b79f",
      "function": "calculateStudentLoanRepayments",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 25376,
        "studentLoanPlanNo": 2
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "For 2025/26 the plan 2 threshold is £28,470 per year and deductions apply only if earnings are above the threshold; £25,376 is below it, so the repayment is 0.",
          "quote": "Employee earnings threshold for student loan plan 2 | £28,470 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0,
          "reason": "Gross income of £25,376 is below the 2025/26 Plan 2 threshold of £28,470, and deductions apply only to earnings above the threshold, so the repayment is 0.",
          "quote": "Employee earnings threshold for student loan plan 2 | £28,470 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0,
          "reason": "For 2025/26 the plan 2 threshold is £28,470 and deductions apply only to earnings above it; £25,376 is below the threshold, so no repayment is due.",
          "quote": "Employee earnings threshold for student loan plan 2 | £28,470 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/42"
    },
    {
      "caseId": "1b77ec29cdc8",
      "function": "calculateClass2NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "grossAnnualProfit": 12570.01
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "No taxYear is given, so the default 2026/27 applies (excerpt 4), and the function returns 0 for 2024/25 and later years regardless of the profit being above the thresholds.",
          "quote": "so this returns `0` for 2024/25 and later",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "taxYear is omitted, so it defaults to 2026/27 (excerpt 4), which is after 2024/25; the function therefore returns 0 for this profit.",
          "quote": "From 2024/25 onwards, Class 2 is treated as automatically paid for those with profits above the small profits threshold — so this returns `0` for 2024/25 and later.",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "No taxYear is given, so excerpt 4's default of \"2026/27\" applies. For 2024/25 and later the function returns 0 because Class 2 is treated as automatically paid.",
          "quote": "so this returns `0` for 2024/25 and later",
          "source": "library README, `calculateClass2NationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/43"
    },
    {
      "caseId": "c277893bb1d1",
      "function": "calculateClass3NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25"
      },
      "codeGave": 907.4,
      "witnesses": [
        {
          "says": 907.4,
          "reason": "The function returns the annual cost of Class 3 contributions, and the 2024 to 2025 rate is £17.45 per week. Over 52 weeks (the 2026 to 2027 payment table also totals 52 weeks) that is 907.40, with no rounding applied; the 52-week year for 2024/25 is inferred, not stated.",
          "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
        },
        {
          "says": 907.4,
          "reason": "The 2024/25 weekly rate is £17.45, and the function returns the annual cost. The 2026/27 Direct Debit schedule totals £956.80, which is 52 weeks at £18.40, so the annual cost is 17.45 × 52 = 907.40.",
          "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
        },
        {
          "says": 907.4,
          "reason": "The 2024 to 2025 column gives a weekly Class 3 rate of £17.45, and the function returns the annual cost. I assumed a 52-week year (17.45 × 52 = 907.40), which the excerpts only imply through the 2026/27 Direct Debit schedule totalling 52 weeks.",
          "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/44"
    },
    {
      "caseId": "173896227dd3",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualProfit": 12570.005
      },
      "codeGave": 0.00029999999995197865,
      "witnesses": [
        {
          "says": 0.0003,
          "reason": "For 2025/26, profits above the £12,570 Lower Profits Limit are charged at 6%, so 0.005 × 6% = 0.0003. Excerpt 3 says the library leaves rounding to the application, so the raw amount is returned (subject to floating-point precision).",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 0.0003,
          "reason": "For 2025/26, only the 0.005 above the £12,570 limit is charged, at 6%, giving 0.0003. The README says rounding is not included in the raw calculations, so the value is not rounded (ignoring floating-point error).",
          "quote": "Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 0.0003,
          "reason": "For 2025/26 the Lower Profits Limit is £12,570 and the rate above it is 6%, so 0.005 of profit above the limit gives 0.005 × 0.06 = 0.0003. Excerpt 3 says no rounding is applied, so the raw value is returned (floating-point arithmetic may add a negligible trailing error).",
          "quote": "Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/45"
    },
    {
      "caseId": "fb9ae0aac821",
      "function": "calculateStudentLoanRepayments",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 26065.004,
        "studentLoanPlanNo": 1
      },
      "codeGave": 0.0003600000001756598,
      "witnesses": [
        {
          "says": 0.00036,
          "reason": "Income exceeds the 2025/26 Plan 1 threshold of £26,065 by 0.004, and the 9% student loan deduction rate on that gives 0.00036. Excerpt 3 says rounding is kept separate from the raw tax calculations, so the result is left unrounded.",
          "quote": "Employee earnings threshold for student loan plan 1 | £26,065 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0.00036,
          "reason": "Reading the 9% deduction as applying to earnings above the £26,065 threshold (implied rather than spelled out), the excess is £0.004, giving £0.00036. The README says rounding is not built into the raw calculations, so the value is left unrounded, ignoring floating-point noise.",
          "quote": "Employee earnings threshold for student loan plan 1 | £26,065 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0.00036000000007334164,
          "reason": "The 2025/26 plan 1 threshold is £26,065 and the deduction rate is 9%, so 9% of the £0.004 excess is about 0.00036, left unrounded because the README says no rounder is included. The trailing digits are my estimate of floating-point arithmetic, and charging 9% only on the excess is my reading of the ",
          "quote": "£26,065 per year £2,172.08 per month £501.25 per week",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/46"
    },
    {
      "caseId": "448d25a960f7",
      "function": "calculateClass2NationalInsurance",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualProfit": 6844
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "For 2023/24 the small profits threshold is £6,725 and the lower profits limit is £12,570; a profit of £6,844 lies between them, so the function returns 0.",
          "quote": "Profits between the small profits threshold and the lower profits limit are treated as paid, so this returns `0`.",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "For 2023/24 an amount is returned only for profits above £12,570, and £6,844 is below that limit, so the result is 0.",
          "quote": "For 2022/23 and 2023/24, it returns the annual flat-rate amount only for profits above the lower profits limit (£11,908 for 2022/23, £12,570 for 2023/24).",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "For 2023/24 the flat-rate amount is returned only for profits above the £12,570 lower profits limit. A profit of 6844 is below that (and above the 2023/24 small profits threshold of £6,725 in excerpt 5), so the result is 0.",
          "quote": "Profits between the small profits threshold and the lower profits limit are treated as paid, so this returns `0`.",
          "source": "library README, `calculateClass2NationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/47"
    },
    {
      "caseId": "f7f0acaf8990",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualProfit": -50270
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "Class 4 is only paid on profits above the £12,570 Lower Profits Limit for 2023 to 2024. A profit of -50,270 is below that limit, so nothing is due and the result is 0.",
          "quote": "Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 0,
          "reason": "A profit of -50270 is below the 2023/24 Lower Profits Limit of £12,570, so no profit is above the limit and no Class 4 contribution is due.",
          "quote": "Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 0,
          "reason": "Class 4 is charged only on profits above the Lower Profits Limit, which is £12,570 for 2023 to 2024. A profit of -50270 is below that limit, so nothing is chargeable and the result is 0.",
          "quote": "Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/48"
    },
    {
      "caseId": "bf8558f0b6f9",
      "function": "calculateStudentLoanRepayments",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "country": "Scotland",
        "grossAnnualIncome": 500000000,
        "studentLoanPlanNo": "postgrad"
      },
      "codeGave": 29998740,
      "witnesses": [
        {
          "says": 29998740,
          "reason": "For 2025/26 the postgraduate loan is repaid at 6% of earnings above £21,000 per year: (500,000,000 - 21,000) × 0.06 = 499,979,000 × 0.06 = 29,998,740. The README says the function returns the single annual amount without rounding.",
          "quote": "| Employee earnings threshold for postgraduate loan | £21,000 per year £1,750 per month £403.84 per week |\n| Postgraduate loan deductions | 6% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 29998740,
          "reason": "For 2025/26 the postgraduate deduction is 6% of earnings above £21,000, with no country distinction stated: (500,000,000 − 21,000) × 0.06 = 29,998,740.",
          "quote": "| Employee earnings threshold for postgraduate loan | £21,000 per year £1,750 per month £403.84 per week |\n| Postgraduate loan deductions | 6% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 29998740,
          "reason": "For 2025 to 2026 the postgraduate loan threshold is £21,000 per year and the same table gives postgraduate loan deductions as 6%, so (500,000,000 − 21,000) × 6% = 29,998,740. This assumes the 6% applies only to earnings above the threshold and that the threshold is the same for Scotland, which the e",
          "quote": "Employee earnings threshold for postgraduate loan | £21,000 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/49"
    },
    {
      "caseId": "7859e4570b01",
      "function": "calculateStudentLoanRepayments",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": -250000000,
        "studentLoanPlanNo": 2
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "Repayments are only due when earnings are above the threshold (£28,470 for plan 2 in 2025 to 2026); an income of -250,000,000 is far below it, so nothing is due and the result is 0.",
          "quote": "If your employees’ earnings are above the earnings threshold, record their student loan and postgraduate loan deductions in your payroll software.",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0,
          "reason": "Gross income of -250,000,000 is not above the 2025/26 Plan 2 threshold of £28,470, so no repayment is due. The excerpts describe no separate handling or error for negative income.",
          "quote": "If your employees’ earnings are above the earnings threshold, record their student loan and postgraduate loan deductions in your payroll software.",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0,
          "reason": "Excerpt 5 says deductions apply only if earnings are above the threshold. An income of -250,000,000 is below the 2025/26 Plan 2 threshold of £28,470, so no repayment is due; the excerpts do not describe any special handling of negative income, so 0 is an inference from the threshold rule.",
          "quote": "Employee earnings threshold for student loan plan 2 | £28,470 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/50"
    },
    {
      "caseId": "da8184376bd2",
      "function": "calculateCorporationTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "profits": 0.99
      },
      "codeGave": 0.1881,
      "witnesses": [
        {
          "says": 0.1881,
          "reason": "Profits of £0.99 fall under the £50,000 limit, so the 19% small profits rate applies: 0.99 × 0.19 = 0.1881. The README says rounding is kept separate from the raw calculations, so the result is unrounded.",
          "quote": "If your company made a profit of £50,000 or less, you’ll pay the ‘small profits rate’, which is 19%.",
          "source": "https://www.gov.uk/corporation-tax-rates, Rates"
        },
        {
          "says": 0.1881,
          "reason": "Profits of £0.99 fall under the 19% small profits rate, giving 0.99 × 0.19 = 0.1881. The README keeps rounding separate from the raw tax calculations, so no rounding is applied.",
          "quote": "If your company made a profit of £50,000 or less, you’ll pay the ‘small profits rate’, which is 19%.",
          "source": "https://www.gov.uk/corporation-tax-rates, Rates"
        },
        {
          "says": 0.1881,
          "reason": "Profits of 0.99 are below £50,000, so the 19% small profits rate applies: 0.99 × 0.19 = 0.1881. Excerpt 3 says the library does not round its output, so the raw figure is returned.",
          "quote": "If your company made a profit of £50,000 or less, you’ll pay the ‘small profits rate’, which is 19%.",
          "source": "https://www.gov.uk/corporation-tax-rates, Rates"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/51"
    },
    {
      "caseId": "502fc65bc408",
      "function": "calculateApprenticeshipLevy",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "annualPayBill": 3000000.01
      },
      "codeGave": 0.00004999999873689376,
      "witnesses": [
        {
          "says": 0.00005,
          "reason": "0.5% of 3,000,000.01 is 15,000.00005, and taking off the £15,000 allowance (which excerpt 6 says reduces the levy itself, consistent with the £3,000,000 threshold) leaves 0.00005. Excerpt 3 says the library does not round, so this is the value up to floating-point error.",
          "quote": "The levy is 0.5% of the pay bill above the £15,000 annual allowance. Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        },
        {
          "says": 0.00005,
          "reason": "The £15,000 allowance reduces the levy, charged at 0.5% of the pay bill: 0.005 × 3,000,000.01 − 15,000 = 0.00005. The pay bill is just over £3 million, and the library leaves rounding to the application.",
          "quote": "Employers who are not connected to another company or charity will have an annual allowance that reduces the amount of Apprenticeship Levy you have to pay.",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Apprenticeship Levy"
        },
        {
          "says": 0.00005,
          "reason": "0.5% of 3,000,000.01 is 15,000.00005, and deducting the £15,000 allowance leaves about 0.00005, which fits the stated £3,000,000 threshold. Output is unrounded, so the computed value may differ by a tiny floating-point amount.",
          "quote": "The levy is 0.5% of the pay bill above the £15,000 annual allowance. Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/52"
    },
    {
      "caseId": "ec21f1347642",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 9101
      },
      "codeGave": 616.35,
      "witnesses": [
        {
          "says": 616.35,
          "reason": "Pay frequency defaults to weekly and category to A, so the 2025/26 threshold is £4,992 a year and the rate above it is 15% (excerpt 6): (9101 - 4992) × 0.15 = 616.35. Excerpt 3 says rounding is left out of the raw calculations, so no per-period rounding is applied.",
          "quote": "from April 2025 the secondary threshold is £96 a week (£4,992 a year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 616.35,
          "reason": "The defaults are category A and weekly pay, so the threshold is £4,992 a year and the 15% category A rate from excerpt 6 applies. (9101 − 4992) × 15% = 616.35, with no rounding, since the library leaves rounding to the application.",
          "quote": "from April 2025 the secondary threshold is £96 a week (£4,992 a year), £417 a month (£5,004 a year) or £5,000 a year.",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 616.35,
          "reason": "Defaults are category A and weekly pay, so the threshold is £96 a week (£4,992 a year); excerpt 6 gives 15% for category A above it. (9101 - 4992) x 0.15 = 616.35, unrounded.",
          "quote": "from April 2025 the secondary threshold is £96 a week (£4,992 a year), £417 a month (£5,004 a year) or £5,000 a year",
          "source": "library README, `calculateEmployerNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/53"
    },
    {
      "caseId": "1c17f1f591ab",
      "function": "calculateDividendTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "nonDividendTaxableIncome": 12569.5,
        "dividendIncome": 501
      },
      "codeGave": 0.04375,
      "witnesses": [
        {
          "says": 0.04375,
          "reason": "The £12,570 allowance covers the £12,569.50 of other income, and the unused £0.50 reduces dividends to £500.50. The £500 dividend allowance leaves £0.50 taxed at the 2025/26 basic rate of 8.75%, giving 0.04375, and the README says outputs are raw and not rounded.",
          "quote": "The personal allowance is applied to non-dividend income first. Any unused allowance then applies to dividend income.",
          "source": "library README, `calculateDividendTax`"
        },
        {
          "says": 0.04375,
          "reason": "The unused allowance is £12,570 − £12,569.50 = £0.50, leaving £500.50 of taxable dividends, of which £0.50 exceeds the £500 dividend allowance (excerpt 5). That is taxed at the 2025/26 basic rate of 8.75% (excerpt 6), giving 0.04375, and the library does not round (excerpt 3).",
          "quote": "The personal allowance is applied to non-dividend income first. Any unused allowance then applies to dividend income. The dividend allowance is tax-free but still occupies band space",
          "source": "library README, `calculateDividendTax`"
        },
        {
          "says": 0.04375,
          "reason": "The £12,570 allowance leaves £0.50 unused after £12,569.50 of other income, so £500.50 of dividends is taxable. The £500 dividend allowance (excerpt 5) leaves £0.50 taxed at the 2025/26 basic dividend rate of 8.75% (excerpt 6), giving 0.04375, with no rounding applied (excerpt 3).",
          "quote": "The personal allowance is applied to non-dividend income first. Any unused allowance then applies to dividend income.",
          "source": "library README, `calculateDividendTax`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/54"
    },
    {
      "caseId": "4ccc4109bbc8",
      "function": "calculateApprenticeshipLevy",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25",
        "annualPayBill": 2999999.999
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "The pay bill of £2,999,999.999 is not over £3,000,000, so no levy is payable and the numeric result is 0.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        },
        {
          "says": 0,
          "reason": "The pay bill of £2,999,999.999 is not over £3,000,000, so no levy is payable.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        },
        {
          "says": 0,
          "reason": "The pay bill of 2,999,999.999 is not over £3,000,000, so no levy is payable and the result is 0. This is consistent with 0.5% of the pay bill (about 14,999.99) not exceeding the £15,000 allowance.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/55"
    },
    {
      "caseId": "fc4cdaf66926",
      "function": "calculateIncomeTax",
      "status": "failed",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "no planted bug made the test fail",
      "input": {
        "taxYear": "2025/26",
        "taxableAnnualIncome": 30000,
        "personalAllowance": 12570,
        "country": "Scotland"
      },
      "codeGave": 3482.82,
      "witnesses": [
        {
          "says": 3482.82,
          "reason": "Taking the 12,570 personal allowance off 30,000 leaves 17,430, assuming the income given is before the allowance since the allowance is a separate input. The 2025/26 Scottish bands then give 2,827 at 19% (537.13) + 12,094 at 20% (2,418.80) + 2,509 at 21% (526.89) = 3,482.82, with no rounding applied",
          "quote": "| Intermediate tax rate | 21% | From £14,922 to £31,092 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Scotland"
        },
        {
          "says": 3482.82,
          "reason": "Deducting the £12,570 allowance from £30,000 leaves £17,430 (bands apply above the PAYE threshold). Tax is £2,827 at 19% (537.13) plus £12,094 at 20% (2,418.80) plus £2,509 at 21% (526.89), giving 3482.82.",
          "quote": "| Intermediate tax rate | 21% | From £14,922 to £31,092 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Scotland"
        },
        {
          "says": 3482.82,
          "reason": "Income after the £12,570 allowance is £17,430. The 2025/26 Scottish bands give 19% of 2,827 (537.13) + 20% of 12,094 (2,418.80) + 21% of 2,509 (526.89) = 3,482.82; the library applies no rounding, so the raw result may differ by a tiny floating-point amount.",
          "quote": "| Intermediate tax rate | 21% | From £14,922 to £31,092 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Scotland"
        }
      ]
    },
    {
      "caseId": "2657eae0f137",
      "function": "calculateDividendTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "nonDividendTaxableIncome": 49270,
        "dividendIncome": 1000.75
      },
      "codeGave": 44.003125,
      "witnesses": [
        {
          "says": 44.003125,
          "reason": "After the £12,570 allowance, non-dividend taxable income is £36,700, leaving £1,000 of the £37,700 basic band; the £500 dividend allowance uses half of it, so £500 is taxed at 8.75% (43.75) and £0.75 at 33.75% (0.253125). The README says rounding is left to the application, so the total is the unrou",
          "quote": "The dividend allowance is tax-free but still occupies band space, which can push dividends above it into a higher rate band.",
          "source": "library README, `calculateDividendTax`"
        },
        {
          "says": 44.003125,
          "reason": "Taxable non-dividend income is £36,700, leaving £1,000 of basic band; the £500 allowance uses half, so £500 is taxed at 8.75% (43.75) and £0.75 at 33.75% (0.253125), with no rounding applied.",
          "quote": "The dividend allowance is tax-free but still occupies band space, which can push dividends above it into a higher rate band.",
          "source": "library README, `calculateDividendTax`"
        },
        {
          "says": 44.003125,
          "reason": "Personal allowance 12570 leaves 36700 of non-dividend income in the 37700 basic band, so 1000 of band remains. The 500 allowance (2025/26) is tax-free, the next 500 is taxed at 8.75% (43.75) and the last 0.75 at 33.75% (0.253125), unrounded, giving 44.003125.",
          "quote": "The dividend allowance is tax-free but still occupies band space, which can push dividends above it into a higher rate band.",
          "source": "library README, `calculateDividendTax`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/56"
    },
    {
      "caseId": "2f46464ef10c",
      "function": "calculateApprenticeshipLevy",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2026/27",
        "annualPayBill": 500000000.005
      },
      "codeGave": 2485000.000025,
      "witnesses": [
        {
          "says": 2485000.000025,
          "reason": "The levy is 0.5% of the pay bill (2,500,000.000025) less the £15,000 allowance, which reduces the levy itself; this fits the £3,000,000 threshold in excerpt 2, since 0.5% of that is £15,000. Excerpt 3 says the library does not round, so the result is 2485000.000025.",
          "quote": "Employers who are not connected to another company or charity will have an annual allowance that reduces the amount of Apprenticeship Levy you have to pay. Apprenticeship Levy is charged at a percentage of your annual pay bill.",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Apprenticeship Levy"
        },
        {
          "says": 2485000.000025,
          "reason": "The £15,000 allowance reduces the levy itself, so the result is 0.5% of 500,000,000.005 minus 15,000. The README says no rounding is applied by the library, and the employer is assumed unconnected since the input has no connection field.",
          "quote": "Employers who are not connected to another company or charity will have an annual allowance that reduces the amount of Apprenticeship Levy you have to pay.",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Apprenticeship Levy"
        },
        {
          "says": 2485000.000025,
          "reason": "0.5% of 500,000,000.005 is 2,500,000.000025, and the £15,000 allowance reduces that levy (consistent with the £3,000,000 threshold) to 2,485,000.000025. The README says no rounding is applied, so the raw value is returned.",
          "quote": "The levy is 0.5% of the pay bill above the £15,000 annual allowance.",
          "source": "library README, `calculateApprenticeshipLevy`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/57"
    },
    {
      "caseId": "51ce433d4060",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 30000,
        "niCategory": "M"
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "Category M attracts 0% employer NI up to £50,270 a year, and £30,000 (about £577 a week) is below that limit in any pay period, so the contribution is 0.",
          "quote": "categories `H`, `M`, `V`, and `Z` attract 0% employer NI up to the upper earnings limit (£50,270/year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 0,
          "reason": "For 2025/26, category M pays 0% employer NI up to the upper secondary threshold of £50,270 a year (£967 a week). £30,000 a year (about £577 a week) is below this, so the contribution is zero.",
          "quote": "| M (under 21) | 0% | 0% | 0% | 15% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Employer (secondary) contribution rates"
        },
        {
          "says": 0,
          "reason": "Category M income of £30,000 is entirely below the £50,270 upper earnings limit (about £577 a week against £967 on the default weekly basis), so all of it attracts 0% employer NI.",
          "quote": "categories `H`, `M`, `V`, and `Z` attract 0% employer NI up to the upper earnings limit (£50,270/year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/58"
    },
    {
      "caseId": "9889b16e0361",
      "function": "calculateDividendTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25",
        "nonDividendTaxableIncome": 124000,
        "dividendIncome": 1140.6
      },
      "codeGave": 216.23609999999996,
      "witnesses": [
        {
          "says": 216.2361,
          "reason": "Total income is £125,140.60, so the personal allowance is zero; the £500 dividend allowance fills £124,000 to £124,500. Of the remaining £640.60, £640 up to £125,140 is taxed at 33.75% (£216) and £0.60 above it at 39.35% (£0.2361), giving 216.2361 with no rounding.",
          "quote": "The dividend allowance is tax-free but still occupies band space, which can push dividends above it into a higher rate band.",
          "source": "library README, `calculateDividendTax`"
        },
        {
          "says": 216.2361,
          "reason": "Total income of £125,140.60 removes the personal allowance, and the £500 dividend allowance uses band space from £124,000. That leaves £640 taxed at 33.75% (£216) and £0.60 at 39.35% (£0.2361), taking the additional-rate threshold as £125,140 (excerpt 7's \"Over £125,141\" conflicts slightly with its ",
          "quote": "| Additional tax rate | 45% | Above £125,140 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, England and Northern Ireland"
        },
        {
          "says": 216.2361,
          "reason": "Total income of £125,140.60 tapers the personal allowance to zero, so dividends occupy £124,000 to £125,140.60 of taxable income. The first £500 is covered by the 2024/25 dividend allowance, the next £640 is taxed at the 33.75% higher rate (£216) and the last £0.60 above £125,140 at the 39.35% addit",
          "quote": "The dividend allowance is tax-free but still occupies band space, which can push dividends above it into a higher rate band.",
          "source": "library README, `calculateDividendTax`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/59"
    },
    {
      "caseId": "88fa03953953",
      "function": "calculateCorporationTax",
      "status": "failed",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "no planted bug made the test fail",
      "input": {
        "taxYear": "2026/27",
        "profits": 50000
      },
      "codeGave": 9500,
      "witnesses": [
        {
          "says": 9500,
          "reason": "Profits of exactly £50,000 fall under the small profits rate of 19%, and the function assumes a single company with no associated companies, so the tax is 50,000 × 0.19 = 9,500.",
          "quote": "If your company made a profit of £50,000 or less, you’ll pay the ‘small profits rate’, which is 19%.",
          "source": "https://www.gov.uk/corporation-tax-rates, Rates"
        },
        {
          "says": 9500,
          "reason": "Profits of exactly £50,000 fall within the 19% small profits rate, and the rules apply these rates from 1 April 2023 onwards, covering 2026/27. 19% of 50,000 is 9,500.",
          "quote": "If your company made a profit of £50,000 or less, you’ll pay the ‘small profits rate’, which is 19%.",
          "source": "https://www.gov.uk/corporation-tax-rates, Rates"
        },
        {
          "says": 9500,
          "reason": "Profits of exactly £50,000 fall under the 'or less' rule, so the 19% small profits rate applies with no marginal relief: 50,000 × 0.19 = 9,500. Excerpts 2 and 6 indicate this regime applies from 2023/24 onwards, which covers 2026/27.",
          "quote": "If your company made a profit of £50,000 or less, you’ll pay the ‘small profits rate’, which is 19%.",
          "source": "https://www.gov.uk/corporation-tax-rates, Rates"
        }
      ]
    },
    {
      "caseId": "f1ebeb8f905d",
      "function": "calculateApprenticeshipLevy",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "annualPayBill": -500000000
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "The pay bill of -500,000,000 is not over £3,000,000, so there is no levy to pay and the numeric result is 0.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        },
        {
          "says": 0,
          "reason": "A pay bill of -500,000,000 is not over £3,000,000, so there is no levy to pay and the result is 0.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        },
        {
          "says": 0,
          "reason": "A pay bill of -500000000 is not over £3,000,000, so there is no levy to pay and the result is 0. The excerpts do not describe any special handling of negative input, so this assumes the stated rule applies as written.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/60"
    },
    {
      "caseId": "9899d3969ffb",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualIncome": 5001,
        "rateBasis": {
          "date": "2023-04-06"
        }
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "With the default weekly pay frequency, £5,001 a year is about £96.17 a week, which is below the 2023 to 2024 secondary threshold of £175 a week, the point at which employers start paying. No employer National Insurance is due, so the result is 0.",
          "quote": "| Secondary Threshold (ST) Employers start paying National Insurance | £96 | £96 | £175 | £175 | £175 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 1. Class 1 National Insurance thresholds"
        },
        {
          "says": 0,
          "reason": "For 2023/24, with the default weekly pay period and category A, pay of £5,001 a year is about £96.17 a week. This is below the £175 weekly Secondary Threshold at which employers start paying, so no employer NI is due.",
          "quote": "| Secondary Threshold (ST) Employers start paying National Insurance | £96 | £96 | £175 | £175 | £175 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 1. Class 1 National Insurance thresholds"
        },
        {
          "says": 0,
          "reason": "For 2023 to 2024 the weekly secondary threshold is £175, and £5,001 a year is only about £96 a week on the default weekly basis (category A). Earnings are below the point where employers start paying, so nothing is due.",
          "quote": "Secondary Threshold (ST) Employers start paying National Insurance | £96 | £96 | £175 | £175 | £175",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 1. Class 1 National Insurance thresholds"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/61"
    },
    {
      "caseId": "f7612e9f0c64",
      "function": "calculateDividendTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "nonDividendTaxableIncome": 50270,
        "dividendIncome": 1000.5
      },
      "codeGave": 0.16875,
      "witnesses": [
        {
          "says": 0.16875,
          "reason": "Income of £50,270 less the £12,570 personal allowance fills the £37,700 basic rate band exactly, so the £0.50 of dividends above the 2023/24 £1,000 dividend allowance is taxed at the higher rate of 33.75%, giving 0.16875. The README says rounding is left out of the raw calculations.",
          "quote": "The dividend allowance is tax-free but still occupies band space, which can push dividends above it into a higher rate band.",
          "source": "library README, `calculateDividendTax`"
        },
        {
          "says": 0.16875,
          "reason": "Non-dividend taxable income is 50,270 − 12,570 = 37,700, which fills the basic band, and the 2023/24 allowance covers £1,000 of the dividends. The remaining £0.50 is taxed at the 33.75% higher rate, giving 0.16875, with no rounding applied by the library.",
          "quote": "| Dividend allowance | £500 | £500 | £500 | £1,000 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Personal Allowances"
        },
        {
          "says": 0.16875,
          "reason": "The 12,570 allowance leaves 37,700 of non-dividend income, filling the basic band. The 2023/24 dividend allowance covers 1,000, so the remaining 0.50 is taxed at the 33.75% higher rate, giving 0.16875 with no rounding applied.",
          "quote": "The dividend allowance is tax-free but still occupies band space, which can push dividends above it into a higher rate band.",
          "source": "library README, `calculateDividendTax`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/62"
    },
    {
      "caseId": "83aee8393fd0",
      "function": "calculateStudentLoanRepayments",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 33795,
        "studentLoanPlanNo": 2
      },
      "codeGave": 479.25000000000017,
      "witnesses": [
        {
          "says": 479.25,
          "reason": "For 2025/26, plan 2 repayments are 9% of annual income above £28,470: (33,795 − 28,470) × 0.09 = 479.25. The README says the library leaves rounding to the application, so the raw amount is returned.",
          "quote": "Employee earnings threshold for student loan plan 2 | £28,470 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 479.25,
          "reason": "The 2025/26 Plan 2 threshold is £28,470 and the deduction rate is 9%, so (33,795 − 28,470) × 9% = 479.25. The README says rounding is kept separate from the raw calculations, so no rounding is applied.",
          "quote": "Employee earnings threshold for student loan plan 2 | £28,470 per year £2,372.50 per month £547.50 per week",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 479.25,
          "reason": "For 2025/26 the plan 2 threshold is £28,470 and the same table gives student loan deductions as 9%. Reading that as 9% of earnings above the threshold, (33795 - 28470) x 0.09 = 479.25, left unrounded because the README says no rounding is included.",
          "quote": "Employee earnings threshold for student loan plan 2 | £28,470 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/63"
    },
    {
      "caseId": "4b94ab8e2e40",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualIncome": 9096.012,
        "niCategory": "B",
        "payFrequency": "monthly",
        "rateBasis": {
          "date": "2024-01-06"
        }
      },
      "codeGave": 0.0016560000001491063,
      "witnesses": [
        {
          "says": 0.001656,
          "reason": "Employer NI is worked out per pay period: 9096.012 / 12 = 758.001 a month, which is 0.001 above the 2023/24 monthly secondary threshold of £758, and category B has no employer relief listed. So 0.001 × 13.8% × 12 = 0.001656, left unrounded because the README says rounding is kept separate from the r",
          "quote": "Rate above the Secondary Threshold | 15% | 15% | 13.8% | 13.8% | 13.8%",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.1 Employer rates"
        },
        {
          "says": 0.001656,
          "reason": "Monthly pay is 9096.012/12 = 758.001, which is 0.001 above the £758 threshold. Category B is not among the reduced-rate categories, so 13.8% applies, giving 0.001 × 0.138 × 12 = 0.001656 for the year, with no rounding applied.",
          "quote": "| Secondary Threshold (ST) Employers start paying National Insurance | £417 | £417 | £758 | £758 | £758 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 1. Class 1 National Insurance thresholds"
        },
        {
          "says": 0.001656,
          "reason": "Monthly pay is 9096.012/12 = 758.001, which is £0.001 over the 2023/24 monthly secondary threshold of £758. Category B gets no employer relief, so 13.8% (excerpt 7) applies: 0.001 x 0.138 x 12 = 0.001656, left unrounded as the README says no rounding is applied; the exact floating-point digits may d",
          "quote": "Secondary Threshold (ST) Employers start paying National Insurance | £417 | £417 | £758 | £758 | £758",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 1. Class 1 National Insurance thresholds"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/64"
    },
    {
      "caseId": "763cc35f1ba7",
      "function": "calculateEmployeeNationalInsurance",
      "status": "needs your approval",
      "foundBy": "an AI scout looking at the order of events",
      "whyItStopped": "the code differs from what the witnesses agreed; a person must decide on the possible fix (SonarQube gate OK)",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualIncome": 60000,
        "niCategory": "J",
        "payFrequency": "monthly",
        "rateBasis": {
          "date": "2024-01-05"
        }
      },
      "codeGave": 194.64,
      "witnesses": [
        {
          "says": 948.48,
          "reason": "Category J is for employees deferring NI, charged at 2% above the primary threshold on 2024-01-05, and 2% also applies above the UEL. Monthly pay is 60000/12 = 5000, so (5000 - 1048) x 2% = 79.04 a month, x 12 = 948.48.",
          "quote": "Rate for employees deferring National Insurance | 2% | 2% | 2% | 2% | 2% | 2% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        },
        {
          "says": 948.48,
          "reason": "Category J is deferment, so 2% applies both between the monthly primary threshold (£1,048) and upper earnings limit (£4,189) and above it. On £5,000 a month this is 2% of £3,952 = £79.04, or £948.48 over 12 months.",
          "quote": "| Rate for employees deferring National Insurance | 2% | 2% | 2% | 2% | 2% | 2% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        },
        {
          "says": 948.48,
          "reason": "Category J is the deferring-NI category, charged at 2% both below and above the Upper Earnings Limit on 5 January 2024. Monthly pay is 5000 against the 2023/24 monthly Primary Threshold of 1048, so (5000 - 1048) x 2% = 79.04 per month, x 12 = 948.48.",
          "quote": "Rate for employees deferring National Insurance | 2% | 2% | 2% | 2% | 2% | 2% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/65"
    },
    {
      "caseId": "d36476dd655f",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 5003
      },
      "codeGave": 1.6500000000000425,
      "witnesses": [
        {
          "says": 1.65,
          "reason": "payFrequency defaults to weekly and niCategory to A, so the 2025/26 secondary threshold is £4,992 a year. The excess of £11 at the 15% category A rate gives 1.65, and the README says outputs are raw and unrounded.",
          "quote": "from April 2025 the secondary threshold is £96 a week (£4,992 a year), £417 a month (£5,004 a year) or £5,000 a year.",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 1.65,
          "reason": "Weekly pay and category A apply by default, with a 2025/26 secondary threshold of £96 a week (£4,992 a year) and a 15% rate. The result is (5003 − 4992) × 15% = 1.65, with no rounding applied by the library.",
          "quote": "payFrequency?: PayFrequency, // \"weekly\" (default), \"monthly\" or \"annual\", see calculateEmployeeNationalInsurance",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 1.65,
          "reason": "Category defaults to A and pay frequency to weekly, so the 2025/26 threshold is £4,992 a year; the £11 above it is charged at the 15% category A rate in excerpt 6, giving £1.65, and the library does not round.",
          "quote": "from April 2025 the secondary threshold is £96 a week (£4,992 a year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/66"
    },
    {
      "caseId": "a928df915ad6",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualIncome": 12584,
        "niCategory": "B",
        "payFrequency": "monthly",
        "rateBasis": {
          "date": "2024-01-05"
        }
      },
      "codeGave": 0.4680000000000532,
      "witnesses": [
        {
          "says": 0.468,
          "reason": "On 2024-01-05 the category B reduced rate in force was 5.85% (6 April 2023 to 5 January 2024), applied to the whole year. With the monthly primary threshold of £1,048 (£12,576 a year), (12584 - 12576) × 5.85% = 0.468, and the README says the raw calculations are not rounded.",
          "quote": "| Married women’s reduced rate between primary threshold and upper earnings limit | 1.85% | 1.85% | 1.85% | 3.85% | 5.85% | 5.85% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        },
        {
          "says": 0.468,
          "reason": "On 2024-01-05 the category B rate is 5.85%, and the monthly primary threshold is £1,048. So (12584/12 − 1048) × 5.85% × 12 = 0.468, with no rounding since the library leaves rounding to the caller.",
          "quote": "| Married women’s reduced rate between primary threshold and upper earnings limit | 1.85% | 1.85% | 1.85% | 3.85% | 5.85% | 5.85% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        },
        {
          "says": 0.468,
          "reason": "5 January 2024 falls in the 6 April 2023 to 5 January 2024 column, so category B pays 5.85% above the £1,048 monthly primary threshold (£12,576 a year): (12584 - 12576) x 0.0585 = 0.468. The README says no rounding is applied to the raw calculation, so the result is left unrounded.",
          "quote": "Married women’s reduced rate between primary threshold and upper earnings limit | 1.85% | 1.85% | 1.85% | 3.85% | 5.85% | 5.85% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/67"
    },
    {
      "caseId": "47c95ab16a17",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at the order of events",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualIncome": 50284,
        "niCategory": "B",
        "payFrequency": "weekly",
        "rateBasis": {
          "date": "2024-01-05"
        }
      },
      "codeGave": 2205.4500000000003,
      "witnesses": [
        {
          "says": 2205.45,
          "reason": "On 5 January 2024 the category B reduced rate is 5.85%, applied to the whole year. Weekly pay is 50284/52 = £967, exactly the UEL, so the charge is (967 - 242) x 52 x 5.85% = 37700 x 0.0585 = 2205.45; the README examples show no per-week rounding.",
          "quote": "| Married women’s reduced rate between primary threshold and upper earnings limit | 1.85% | 1.85% | 1.85% | 3.85% | 5.85% | 5.85% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        },
        {
          "says": 2205.45,
          "reason": "On 5 January 2024 the category B rate is 5.85%. Weekly pay is £50,284 / 52 = £967, exactly the upper limit, so (967 − 242) × 5.85% × 52 = 2205.45, with no per-week rounding, consistent with the README examples.",
          "quote": "| Married women’s reduced rate between primary threshold and upper earnings limit | 1.85% | 1.85% | 1.85% | 3.85% | 5.85% | 5.85% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        },
        {
          "says": 2205.45,
          "reason": "5 January 2024 falls in the 6 April 2023 to 5 January 2024 period, so category B pays 5.85% between the weekly PT (£242) and UEL (£967). Weekly pay is 50284/52 = £967, exactly at the UEL, so NI is (967-242) x 5.85% x 52 = 2205.45.",
          "quote": "reduced rate between primary threshold and upper earnings limit | 1.85% | 1.85% | 1.85% | 3.85% | 5.85% | 5.85%",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 2.2 Employee rates"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/68"
    },
    {
      "caseId": "b8d03b8aed18",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at kinds of people",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualIncome": 50270.01,
        "niCategory": "Z",
        "payFrequency": "annual",
        "rateBasis": {
          "date": "2024-01-06"
        }
      },
      "codeGave": 0.001380000000281143,
      "witnesses": [
        {
          "says": 0.00138,
          "reason": "Category Z pays 0% up to £50,270 a year, so only the £0.01 above it is charged, at the 2023/24 employer rate of 13.8% (excerpt 7), giving 0.01 × 0.138 = 0.00138. Excerpt 3 says rounding is kept separate from the raw calculations, so the result is unrounded.",
          "quote": "categories `H`, `M`, `V`, and `Z` attract 0% employer NI up to the upper earnings limit (£50,270/year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 0.00138,
          "reason": "Category Z pays 0% up to £50,270 a year, leaving £0.01 charged at the 2023/24 rate above the threshold of 13.8% (excerpt 7), and the library does no rounding. This gives £0.00138.",
          "quote": "categories `H`, `M`, `V`, and `Z` attract 0% employer NI up to the upper earnings limit (£50,270/year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 0.00138,
          "reason": "Category Z pays 0% on the first £50,270 of annual earnings, leaving £0.01 charged at the 2023/24 employer rate of 13.8% (excerpt 7), which is £0.00138. The README says no rounding is applied, so the raw value stands, though floating-point noise in the last digits is possible.",
          "quote": "categories `H`, `M`, `V`, and `Z` attract 0% employer NI up to the upper earnings limit (£50,270/year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/69"
    },
    {
      "caseId": "f28bac082bf7",
      "function": "calculatePersonalAllowance",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "taxableAnnualIncome": 0.005
      },
      "codeGave": 12570,
      "witnesses": [
        {
          "says": 12570,
          "reason": "For 2025/26 the Personal Allowance is £12,570, and it is only reduced for income above £100,000; an income of 0.005 is far below that limit, so the full allowance applies.",
          "quote": "| Personal Allowance | £12,570 | £12,570 | £12,570 | £12,570 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Personal Allowances"
        },
        {
          "says": 12570,
          "reason": "For 2025/26 the standard annual allowance is £12,570, and it is only reduced for income above £100,000, so an income of 0.005 keeps the full amount.",
          "quote": "The standard employee personal allowance for the 2025 to 2026 tax year is:\n\n- £242 per week\n- £1,048 per month\n- £12,570 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, England and Northern Ireland"
        },
        {
          "says": 12570,
          "reason": "The standard personal allowance for 2025/26 is £12,570, and the reduction only applies to income above £100,000; an income of 0.005 is far below that, so the full allowance stands (country defaults to England/NI/Wales).",
          "quote": "£12,570 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, England and Northern Ireland"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/70"
    },
    {
      "caseId": "9cb3179ee839",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 25000,
        "niCategory": "S",
        "payFrequency": "monthly"
      },
      "codeGave": 0.6000000000002728,
      "witnesses": [
        {
          "says": 0.6,
          "reason": "Employer NI is worked out per pay period, and monthly pay of £25,000/12 = £2,083.33 exceeds the £2,083 monthly Freeport threshold by £0.33. Category S is charged 0% up to that threshold and 15% above it, giving £0.05 a month, or £0.60 a year.",
          "quote": "Freeport upper secondary threshold | £481 per week £2,083 per month £25,000 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        },
        {
          "says": 0.6,
          "reason": "NI is worked out per pay period, so monthly pay of £25,000/12 = £2,083.33 exceeds the £2,083 monthly Freeport threshold by £0.333. At 15% that is £0.05 a month, or £0.60 over 12 months, assuming no per-period rounding since none is stated.",
          "quote": "| Freeport upper secondary threshold | £481 per week £2,083 per month £25,000 per year |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        },
        {
          "says": 0.6,
          "reason": "Employer NI is worked out per pay period: £25,000/12 = £2,083.33 a month, so about £0.33 a month exceeds the £2,083 Freeport threshold. Category S pays 0% up to it and 15% above, giving £0.05 x 12 = £0.60, unrounded (the raw result may carry a tiny floating-point difference).",
          "quote": "Freeport upper secondary threshold | £481 per week £2,083 per month £25,000 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/71"
    },
    {
      "caseId": "bebc8eaa6c55",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "country": "Scotland",
        "grossAnnualIncome": 25012,
        "niCategory": "K",
        "payFrequency": "annual"
      },
      "codeGave": 1.7999999999999998,
      "witnesses": [
        {
          "says": 1.8,
          "reason": "Category K pays 0% up to the Investment Zone upper secondary threshold of £25,000 per year (annual pay frequency) and 15% above it, so (25,012 − 25,000) × 15% = 1.8; the README says no rounding is applied.",
          "quote": "| K (Investment Zone — state pensioner) | 0% | 0% | 15% | 15% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Employer (secondary) contribution rates"
        },
        {
          "says": 1.8,
          "reason": "For 2025/26, category K pays 0% up to the £25,000 annual Investment Zone threshold and 15% above it, so (25,012 − 25,000) × 15% = 1.8 on an annual pay basis. The library applies no rounding to its output.",
          "quote": "| K (Investment Zone — state pensioner) | 0% | 0% | 15% | 15% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Employer (secondary) contribution rates"
        },
        {
          "says": 1.8,
          "reason": "Category K pays 0% employer NI up to the Investment Zone upper secondary threshold (£25,000 per year in 2025/26, annual basis) and 15% above it, so (25,012 − 25,000) × 15% = 1.80. No excerpt gives a different NI rule for Scotland.",
          "quote": "| K (Investment Zone — state pensioner) | 0% | 0% | 15% | 15% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Employer (secondary) contribution rates"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/72"
    },
    {
      "caseId": "335f8a8743a2",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 9097
      },
      "codeGave": 615.7499999999999,
      "witnesses": [
        {
          "says": 615.75,
          "reason": "Pay frequency defaults to weekly and category to A, so the 2025/26 secondary threshold is £4,992 a year and the employer rate is 15% (excerpt 6). (9097 - 4992) × 0.15 = 615.75, with no rounding applied by the library (excerpt 3).",
          "quote": "from April 2025 the secondary threshold is £96 a week (£4,992 a year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 615.75,
          "reason": "The defaults are category A and weekly pay, so the threshold is £4,992 a year and the rate is 15% (excerpt 6). This gives (9097 − 4992) × 15% = 615.75, with no rounding applied by the library.",
          "quote": "from April 2025 the secondary threshold is £96 a week (£4,992 a year), £417 a month (£5,004 a year) or £5,000 a year.",
          "source": "library README, `calculateEmployerNationalInsurance`"
        },
        {
          "says": 615.75,
          "reason": "Category A and weekly pay frequency are the defaults, so the annualised secondary threshold is £4,992; excerpt 6 gives a 15% category A employer rate for 2025/26. (9097 - 4992) x 15% = 615.75, with no rounding applied by the library.",
          "quote": "from April 2025 the secondary threshold is £96 a week (£4,992 a year)",
          "source": "library README, `calculateEmployerNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/73"
    },
    {
      "caseId": "8e87828beac5",
      "function": "calculateClass2NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualProfit": 0
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "A profit of 0 is supplied (not omitted, so Class 2 is not simply assumed payable per excerpt 3) and is below the 2023/24 Small Profits Threshold of £6,725. The excerpts do not spell out the below-threshold effect, but the threshold's evident role is that no Class 2 liability arises under it, giving ",
          "quote": "Small Profits Threshold amount per year | £7,105 | £6,845 | £6,725 | £6,725",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.1 Class 2"
        },
        {
          "says": 0,
          "reason": "Profit is supplied as 0, not omitted, so the assumption that Class 2 is payable does not apply. Zero is below the 2023 to 2024 Small Profits Threshold of £6,725 (excerpt 7), and reading that threshold as the point below which nothing is due, the annual liability is 0.",
          "quote": "grossAnnualProfit?: number // if omitted, assumes Class 2 is payable",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "A profit of 0 is below the 2023 to 2024 Small Profits Threshold of £6,725, so I read Class 2 as not payable, giving 0. The excerpts never state the below-threshold rule outright, so this rests on the plain meaning of a threshold together with the note that Class 2 is assumed payable only when profit",
          "quote": "Small Profits Threshold amount per year | £7,105 | £6,845 | £6,725 | £6,725",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.1 Class 2"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/74"
    },
    {
      "caseId": "0ae69edf1fa7",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 25012,
        "niCategory": "E",
        "payFrequency": "monthly",
        "rateBasis": "blended"
      },
      "codeGave": 2.400000000000273,
      "witnesses": [
        {
          "says": 2.4,
          "reason": "Employer NI is worked out per pay period, so monthly pay of £25,012/12 = £2,084.33 exceeds the £2,083 monthly Investment Zone threshold by £1.33. Category E pays 0% up to that threshold and 15% above it, giving £0.20 a month, or £2.40 a year.",
          "quote": "| Investment Zone upper secondary threshold | £481 per week £2,083 per month £25,000 per year |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        },
        {
          "says": 2.4,
          "reason": "Category E pays 0% up to the Investment Zone threshold and 15% above it, worked out per monthly pay period without rounding. Monthly pay of £25,012/12 exceeds £2,083 by £1.3333, giving £0.20 a month, or £2.40 a year.",
          "quote": "| Investment Zone upper secondary threshold | £481 per week £2,083 per month £25,000 per year |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        },
        {
          "says": 2.4,
          "reason": "Category E is 0% up to the Investment Zone upper secondary threshold and 15% above it, worked out per pay period. Monthly pay is 25012/12 = 2084.33, which is 1.33 over the 2,083 monthly threshold; at 15% that is 0.20 a month, or 2.40 over 12 months, unrounded.",
          "quote": "£481 per week £2,083 per month £25,000 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/75"
    },
    {
      "caseId": "49161e5e64f1",
      "function": "calculateClass2NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {},
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "With no taxYear given, the default is 2026/27 (excerpt 4), and the function returns 0 for 2024/25 and later. The omitted profit only means Class 2 is assumed payable, which does not change the 0 result for those years.",
          "quote": "so this returns `0` for 2024/25 and later",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "With no taxYear given, the default is 2026/27 (excerpt 4), which falls in \"2024/25 and later\", so the result is 0. The note about omitted profit assuming Class 2 is payable does not override this year rule.",
          "quote": "so this returns `0` for 2024/25 and later",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "With no taxYear given, the default is 2026/27 (excerpt 4). Excerpt 2 says the function returns 0 for 2024/25 and later, so the omitted profit does not change the result.",
          "quote": "so this returns `0` for 2024/25 and later",
          "source": "library README, `calculateClass2NationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/76"
    },
    {
      "caseId": "cda5b20657d2",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25",
        "country": "Scotland",
        "grossAnnualIncome": 50284,
        "niCategory": "Z",
        "payFrequency": "annual",
        "rateBasis": "blended"
      },
      "codeGave": 1.9320000000000002,
      "witnesses": [
        {
          "says": 1.932,
          "reason": "With annual pay frequency, category Z pays 0% up to the £50,270 yearly upper secondary threshold and 13.8% above it. The excess is £50,284 − £50,270 = £14, and 14 × 0.138 = 1.932, left unrounded because the library does no rounding.",
          "quote": "| Z (under 21 — deferment) | 0% | 0% | 0% | 13.8% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Employer (secondary) contribution rates"
        },
        {
          "says": 1.932,
          "reason": "Category Z pays 0% up to the £50,270 annual upper secondary threshold (excerpt 5) and 13.8% above it, so (50,284 − 50,270) × 13.8% = 1.932, with no rounding applied by the library.",
          "quote": "| Z (under 21 — deferment) | 0% | 0% | 0% | 13.8% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Employer (secondary) contribution rates"
        },
        {
          "says": 1.932,
          "reason": "For 2024/25, category Z pays 0% employer NI up to the annual upper secondary threshold of £50,270 (excerpt 5) and 13.8% above it, so (50284 − 50270) × 0.138 = 1.932, unrounded. The excerpts do not define \"blended\" or mention Scotland-specific NI, but they give only one 2024/25 rate table, so I assum",
          "quote": "| Z (under 21 — deferment) | 0% | 0% | 0% | 13.8% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Employer (secondary) contribution rates"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/77"
    },
    {
      "caseId": "03731585509f",
      "function": "calculateEmployerNationalInsurance",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualIncome": 9100,
        "rateBasis": {
          "date": "2023-04-06"
        }
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "Pay frequency defaults to weekly, and excerpt 2 equates £96 a week with £4,992 a year (52 weeks), so £9,100 a year is exactly £175 a week. That equals the 2023/24 secondary threshold, and the 13.8% rate applies only above it, so no employer NI is due.",
          "quote": "| Secondary Threshold (ST) Employers start paying National Insurance | £96 | £96 | £175 | £175 | £175 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 1. Class 1 National Insurance thresholds"
        },
        {
          "says": 0,
          "reason": "Pay frequency defaults to weekly, and £9,100 a year is £175 a week, which equals the 2023/24 secondary threshold. Employer NI applies only above that threshold, so nothing is due.",
          "quote": "| Secondary Threshold (ST) Employers start paying National Insurance | £96 | £96 | £175 | £175 | £175 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 1. Class 1 National Insurance thresholds"
        },
        {
          "says": 0,
          "reason": "Category A and weekly pay are the defaults, so £9,100 a year is £175 a week, exactly the 2023/24 weekly secondary threshold. Employer NI is charged only on earnings above that threshold, so nothing is due.",
          "quote": "| Secondary Threshold (ST) Employers start paying National Insurance | £96 | £96 | £175 | £175 | £175 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 1. Class 1 National Insurance thresholds"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/78"
    },
    {
      "caseId": "d631e22b6715",
      "function": "calculateClass2NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25"
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "The tax year is 2024/25, for which the README says the function returns 0. Omitting the profit only means it is assumed to be high enough for Class 2, and that case is still treated as automatically paid from 2024/25.",
          "quote": "so this returns `0` for 2024/25 and later",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "The tax year is 2024/25, and the rule states the function returns 0 for 2024/25 and later. The omitted profit assumption (Class 2 payable) does not override this year-based rule.",
          "quote": "so this returns `0` for 2024/25 and later",
          "source": "library README, `calculateClass2NationalInsurance`"
        },
        {
          "says": 0,
          "reason": "The tax year is 2024/25, and the rule states the function returns 0 for that year and later without condition. The omitted profit only assumes Class 2 is payable, which does not change that.",
          "quote": "so this returns `0` for 2024/25 and later",
          "source": "library README, `calculateClass2NationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/79"
    },
    {
      "caseId": "223097725dd3",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "country": "England/NI/Wales",
        "taxableAnnualIncome": 50270.01,
        "personalAllowance": 12570
      },
      "codeGave": 7540.004000000001,
      "witnesses": [
        {
          "says": 7540.004,
          "reason": "Income above the £12,570 allowance is £37,700.01: £37,700 at 20% is £7,540, and the £0.01 beyond the basic band at 40% is £0.004. Excerpt 3 says rounding is kept separate from the raw calculations, so the total stays unrounded at 7540.004.",
          "quote": "| Basic tax rate | 20% | Up to £37,700 |\n| Higher tax rate | 40% | From £37,701 to £125,140 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, England and Northern Ireland"
        },
        {
          "says": 7540.004,
          "reason": "Income after the £12,570 allowance is £37,700.01, so £37,700 is taxed at 20% (£7,540) and the £0.01 above the basic limit at 40% (£0.004), with no rounding since the library returns raw calculations. Treating the penny below £37,701 as higher rate is an inference from the basic band ending at £37,70",
          "quote": "| Basic rate | 20% | Up to £37,700 | Up to £37,700 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        },
        {
          "says": 7540.004,
          "reason": "Income after the 12,570 allowance is 37,700.01: 37,700 at 20% gives 7,540 and the remaining 0.01 at the 40% higher rate gives 0.004, with no rounding since the README says none is applied. This treats the bands as continuous above 37,700, although the table lists the higher rate as starting at 37,70",
          "quote": "| Basic tax rate | 20% | Up to £37,700 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, England and Northern Ireland"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/80"
    },
    {
      "caseId": "892c8ccb066e",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "personalAllowance": 12570,
        "cumulativePaye": {
          "monthNumber": 12,
          "cumulativeGrossIncome": 150000,
          "cumulativeTaxPaid": 0
        }
      },
      "codeGave": 48046.5,
      "witnesses": [
        {
          "says": 48046.5,
          "reason": "The provided allowance of 12,570 is used untapered and is fully accrued at month 12, so taxable income is 137,430. Using the 2025/26 bands, tax is 37,700 at 20% (7,540) + 87,440 at 40% (34,976) + 12,290 at 45% (5,530.50) = 48,046.50, with no tax already paid to subtract.",
          "quote": "Optional: if provided, uses this value; otherwise auto-calculates with tapering",
          "source": "library README, `calculateIncomeTax`"
        },
        {
          "says": 48046.5,
          "reason": "The supplied £12,570 is used without tapering, and at month 12 it applies in full, giving £137,430 taxable. Using the 2025/26 bands, tax is 7,540 + 34,976 + 5,530.50 = 48,046.50, and no tax has already been paid to deduct.",
          "quote": "personalAllowance?: number, // Optional: if provided, uses this value; otherwise auto-calculates with tapering",
          "source": "library README, `calculateIncomeTax`"
        },
        {
          "says": 48046.5,
          "reason": "The supplied 12,570 allowance is used untapered and is fully available at month 12, so taxable income is 137,430. Applying the 2025/26 bands from excerpt 6 to income after allowances gives 37,700 at 20% (7,540) + 87,440 at 40% (34,976) + 12,290 at 45% (5,530.50) = 48,046.50, less 0 tax already paid.",
          "quote": "if provided, uses this value; otherwise auto-calculates with tapering",
          "source": "library README, `calculateIncomeTax`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/81"
    },
    {
      "caseId": "343153cdbcd6",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "grossAnnualIncome": 12576.01,
        "payFrequency": "monthly"
      },
      "codeGave": 0.0007999999999447028,
      "witnesses": [
        {
          "says": 0.0008,
          "reason": "With the defaults (2026/27, category A) and monthly pay, the primary threshold is £1,048 a month, or £12,576 a year, so £0.01 a year is charged at 8%, giving 0.0008. The README says rounding is left to the application, so the raw value is returned unrounded.",
          "quote": "A formatter/rounder function is not included as to separate that concern from the raw tax calculations.",
          "source": "library README, Formatting and rounding output"
        },
        {
          "says": 0.0008,
          "reason": "With the defaults (2026/27, category A), monthly pay of 12576.01/12 exceeds the £1,048 monthly primary threshold by 0.01/12; at 8% over 12 months this gives 0.0008. The result is taken as unrounded, ignoring any floating-point noise.",
          "quote": "A formatter/rounder function is not included as to separate that concern from the raw tax calculations.",
          "source": "library README, Formatting and rounding output"
        },
        {
          "says": 0.0008,
          "reason": "Defaults are 2026/27 and category A, so the monthly primary threshold is £1,048 (£12,576 a year) and the rate above it is 8%. Only £0.01 a year exceeds the threshold, giving 0.01 × 8% = 0.0008; the README says the library does not round, so the raw value may differ by a tiny floating-point amount.",
          "quote": "NI is charged separately on each payslip, using thresholds for that pay period.",
          "source": "library README, `calculateEmployeeNationalInsurance`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/82"
    },
    {
      "caseId": "db3568fb5b4c",
      "function": "calculateClass3NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2026/27"
      },
      "codeGave": 956.8,
      "witnesses": [
        {
          "says": 956.8,
          "reason": "The function returns the annual cost of Class 3 contributions, and the 2026 to 2027 rate is £18.40 per week. The listed monthly payments (8 × £73.60 + 4 × £92.00) cover 52 weeks and total £956.80, which matches 52 × £18.40.",
          "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
        },
        {
          "says": 956.8,
          "reason": "The 2026 to 2027 weekly rate is £18.40, and the listed monthly Direct Debits for that year (eight of £73.60 and four of £92.00) cover 52 weeks, giving an annual cost of £956.80.",
          "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
        },
        {
          "says": 956.8,
          "reason": "The function returns the annual cost, and the 2026 to 2027 weekly rate is £18.40. The twelve monthly Direct Debit payments for that year (8 × £73.60 + 4 × £92.00) total £956.80, which is 52 weeks at £18.40.",
          "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/83"
    },
    {
      "caseId": "05c6ee680777",
      "function": "calculateStudentLoanRepayments",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25",
        "grossAnnualIncome": 40000,
        "studentLoanPlanNo": 2
      },
      "codeGave": 1143.45,
      "witnesses": [
        {
          "says": 1143.45,
          "reason": "For 2024/25 the plan 2 threshold is £27,295 per year and student loan deductions are 9% of earnings above it: (40000 - 27295) * 0.09 = 12705 * 0.09 = 1143.45. The README says the output is a single annual amount with no rounding applied.",
          "quote": "Employee earnings threshold for student loan plan 2 | £27,295 per year £2,274.58 per month £524.90 per week",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Student loan and postgraduate loan recovery"
        },
        {
          "says": 1143.45,
          "reason": "For 2024/25, Plan 2 deductions are 9% (excerpt 5) of earnings above £27,295: (40000 − 27295) × 0.09 = 1143.45. The library leaves rounding to the application, so no rounding is applied.",
          "quote": "Employee earnings threshold for student loan plan 2 | £27,295 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Student loan and postgraduate loan recovery"
        },
        {
          "says": 1143.45,
          "reason": "For 2024/25 the plan 2 threshold is £27,295 and the deduction rate is 9%; reading the rate as applying to income above the threshold, (40000 - 27295) x 0.09 = 1143.45, with no rounding applied by the library.",
          "quote": "Employee earnings threshold for student loan plan 2 | £27,295 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, Student loan and postgraduate loan recovery"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/84"
    },
    {
      "caseId": "4935f80b3f0d",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "grossAnnualIncome": 50270.01,
        "payFrequency": "annual"
      },
      "codeGave": 3016.0002,
      "witnesses": [
        {
          "says": 3016.0002,
          "reason": "With the defaults (2026/27, category A) and annual thresholds of £12,570 and £50,270, the charge is 8% of 37,700 = 3016 plus 2% of the 0.01 above the upper earnings limit = 0.0002. The README says rounding is not included in the raw calculations, so the total is 3016.0002.",
          "quote": "| A | 0% | 8% | 2% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Employee (primary) contribution rates"
        },
        {
          "says": 3016.0002,
          "reason": "Defaults are 2026/27 and category A, with annual thresholds of £12,570 and £50,270 (excerpt 5) and rates of 8% and 2% (excerpt 6). This gives 37,700 × 8% + 0.01 × 2% = 3016.0002, left unrounded because the calculations are raw.",
          "quote": "A formatter/rounder function is not included as to separate that concern from the raw tax calculations.",
          "source": "library README, Formatting and rounding output"
        },
        {
          "says": 3016.0002,
          "reason": "Defaults are 2026/27 and category A; with annual thresholds (primary £12,570, upper £50,270) the result is (50270-12570) x 8% + 0.01 x 2% = 3016 + 0.0002. The README says no rounding is applied, so the raw figure may differ by floating-point noise.",
          "quote": "| A | 0% | 8% | 2% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Employee (primary) contribution rates"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/85"
    },
    {
      "caseId": "de64cb2e1042",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25",
        "country": "England/NI/Wales",
        "taxableAnnualIncome": 125140.01,
        "personalAllowance": 0.01
      },
      "codeGave": 42516,
      "witnesses": [
        {
          "says": 42516,
          "reason": "The bands apply to income after allowances, so 125140.01 less the supplied allowance of 0.01 leaves 125140, which is entirely within the basic and higher bands. Tax is 37,700 at 20% (7,540) plus 87,440 at 40% (34,976), giving 42,516 with no additional rate tax.",
          "quote": "| Higher rate | 40% | £37,701 to £125,140 | £37,701 to £125,140 | £37,701 to £125,140 | £37,701 to £125,140 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        },
        {
          "says": 42516,
          "reason": "Reading the supplied 0.01 allowance as deducted from the 125140.01 income leaves 125,140, taxed at 20% on 37,700 (7,540) and 40% on 87,440 (34,976), with nothing at the additional rate. This assumes taxableAnnualIncome is the figure before the allowance, which the README does not state outright.",
          "quote": "The Personal Allowance is the amount of income a person can get before they pay tax.",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Personal Allowances"
        },
        {
          "says": 42516,
          "reason": "Income after the supplied allowance is 125140.01 - 0.01 = 125,140, so none falls in the additional band. Basic rate 20% on the first 37,700 is 7,540 and higher rate 40% on the remaining 87,440 is 34,976, giving 42,516.",
          "quote": "Higher tax rate | 40% | From £37,701 to £125,140",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2024-to-2025, England and Northern Ireland"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/86"
    },
    {
      "caseId": "08d8e11f9249",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 500000000.005,
        "niCategory": "B",
        "payFrequency": "monthly"
      },
      "codeGave": 9999691.9421,
      "witnesses": [
        {
          "says": 9999691.9421,
          "reason": "With the monthly thresholds of £1,048 and £4,189 taken times 12 (12,576 and 50,268), category B gives 37,692 × 1.85% = 697.302 plus 499,949,732.005 × 2% = 9,998,994.6401, totalling 9,999,691.9421. The README says rounding is kept separate from the raw calculations, so the result is left unrounded.",
          "quote": "| B | 0% | 1.85% | 2% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Employee (primary) contribution rates"
        },
        {
          "says": 9999691.9421,
          "reason": "Using the 2025/26 monthly thresholds (£1,048 and £4,189) and category B rates (1.85%, then 2%), 12 × (3141 × 0.0185 + (500000000.005/12 − 4189) × 0.02) = 9999691.9421. No rounding is applied, since the library returns raw calculations.",
          "quote": "A formatter/rounder function is not included as to separate that concern from the raw tax calculations.",
          "source": "library README, Formatting and rounding output"
        },
        {
          "says": 9999691.9421,
          "reason": "Using the 2025/26 monthly thresholds from excerpt 5 (£1,048 and £4,189), monthly pay is 500000000.005/12; NI per month is (4189-1048) x 1.85% + (pay - 4189) x 2%, and times 12 this gives 697.302 + 9998994.6401 = 9999691.9421. The README says no rounding is applied, so the unrounded figure is returne",
          "quote": "| B | 0% | 1.85% | 2% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Employee (primary) contribution rates"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/87"
    },
    {
      "caseId": "ac72d907c331",
      "function": "calculateStudentLoanRepayments",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 25000,
        "studentLoanPlanNo": 2
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "For 2025/26 the plan 2 threshold is £28,470 per year and deductions apply only when earnings are above the threshold. Income of £25,000 is below it, so the repayment is 0.",
          "quote": "Employee earnings threshold for student loan plan 2 | £28,470 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0,
          "reason": "For 2025/26 the Plan 2 threshold is £28,470 a year, and deductions apply to earnings above the threshold. Gross income of £25,000 is below it, so the repayment is 0.",
          "quote": "Employee earnings threshold for student loan plan 2 | £28,470 per year £2,372.50 per month £547.50 per week",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        },
        {
          "says": 0,
          "reason": "Deductions apply only when earnings are above the threshold; gross income of £25,000 is below the 2025/26 plan 2 threshold of £28,470, so no repayment is due.",
          "quote": "Employee earnings threshold for student loan plan 2 | £28,470 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Student loan and postgraduate loan recovery"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/88"
    },
    {
      "caseId": "7c2c5c215875",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25",
        "country": "Scotland",
        "personalAllowance": 150000,
        "cumulativePaye": {
          "monthNumber": 10,
          "cumulativeGrossIncome": 125000.005,
          "cumulativeTaxPaid": 0
        }
      },
      "codeGave": 0.0009500000008847565,
      "witnesses": [
        {
          "says": 0.00095,
          "reason": "The supplied allowance of 150,000 pro-rated to month 10 is 125,000, leaving £0.005 taxable at the 19% Scottish starter rate, which is 0.00095 with no tax already paid. Excerpt 5 says rounding is left to the application, so I take the raw value, ignoring floating-point noise.",
          "quote": "This cumulative mode implements HMRC PAYE rules where personal allowances are pro-rated monthly",
          "source": "library README, `calculateIncomeTax`"
        },
        {
          "says": 0.00095,
          "reason": "The supplied £150,000 allowance is used and pro-rated monthly (excerpt 4), giving £125,000 by month 10 and £0.005 taxable. This is taxed at the 19% Scottish starter rate with no tax already paid and no rounding (excerpt 5), ignoring floating-point error.",
          "quote": "personalAllowance?: number, // Optional: if provided, uses this value; otherwise auto-calculates with tapering",
          "source": "library README, `calculateIncomeTax`"
        },
        {
          "says": 0.00095,
          "reason": "The supplied allowance of 150000 pro-rated to month 10 is 125000, leaving 0.005 taxable at the 2024/25 Scottish starter rate of 19% (excerpt 11), i.e. 0.00095; no tax was already paid and the README says output is not rounded (excerpt 5).",
          "quote": "This cumulative mode implements HMRC PAYE rules where personal allowances are pro-rated monthly",
          "source": "library README, `calculateIncomeTax`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/89"
    },
    {
      "caseId": "49390efc7906",
      "function": "calculateIncomeTax",
      "status": "needs your approval",
      "foundBy": "an AI scout looking at amounts",
      "whyItStopped": "the code differs from what the witnesses agreed; a person must decide on the possible fix (SonarQube gate OK)",
      "input": {
        "taxYear": "2025/26",
        "country": "Scotland",
        "taxableAnnualIncome": 12570,
        "personalAllowance": 6285
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 1228.73,
          "reason": "Income after the supplied allowance is 12,570 - 6,285 = 6,285. For 2025/26 in Scotland, 2,827 at 19% (537.13) plus the remaining 3,458 at the 20% basic rate (691.60) gives 1,228.73, and the README says no rounding is applied.",
          "quote": "| Starter rate | 19% | Up to £3,967 | Up to £2,827 | Up to £2,306 | Up to £2,162 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Scotland"
        },
        {
          "says": 1228.73,
          "reason": "Taking the supplied allowance off the income leaves 12,570 − 6,285 = 6,285. Tax is 2,827 at 19% (537.13) plus 3,458 at 20% (691.60), giving 1,228.73.",
          "quote": "| Starter tax rate | 19% | Up to £2,827 |\n| Basic tax rate | 20% | From £2,828 to £14,921 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Scotland"
        },
        {
          "says": 1228.73,
          "reason": "Income above the supplied allowance is 12570 - 6285 = 6285. The first 2827 is taxed at 19% (537.13) and the remaining 3458 at the 20% basic rate (691.60), giving 1228.73 unrounded.",
          "quote": "| Starter tax rate | 19% | Up to £2,827 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Scotland"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/90"
    },
    {
      "caseId": "1712ca3f2ed1",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "taxableAnnualIncome": 16536,
        "personalAllowance": 12570
      },
      "codeGave": 793.2,
      "witnesses": [
        {
          "says": 793.2,
          "reason": "The country defaults to England/NI/Wales, and income above the £12,570 personal allowance is 16,536 - 12,570 = 3,966, which is all within the 20% basic band for 2025/26. The tax is 3,966 × 0.20 = 793.2, and the README says no rounding is applied.",
          "quote": "| Basic tax rate | 20% | Up to £37,700 |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, England and Northern Ireland"
        },
        {
          "says": 793.2,
          "reason": "Reading taxableAnnualIncome as income before the supplied personal allowance, £16,536 − £12,570 = £3,966 falls in the 2025/26 basic band, and 20% of it is 793.2. The default country is England/NI/Wales.",
          "quote": "| Basic rate | 20% | Up to £37,700 | Up to £37,700 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
        },
        {
          "says": 793.2,
          "reason": "Country defaults to England/NI/Wales. Assuming the supplied personal allowance of 12570 is deducted from the 16536 income (the excerpts imply this but do not state it outright), the remaining 3966 falls wholly in the 2025/26 basic band at 20%, giving 793.2.",
          "quote": "Basic tax rate | 20% | Up to £37,700",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, England and Northern Ireland"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/91"
    },
    {
      "caseId": "48e3f88a939b",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualProfit": 12200
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "For 2023 to 2024 the Lower Profits Limit is £12,570, and Class 4 is only paid on profits above it. The profit of £12,200 is below that limit, so the result is 0.",
          "quote": "Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit | £12,570 | £12,570 | £12,570 | £12,570 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 0,
          "reason": "For 2023 to 2024 the Lower Profits Limit is £12,570, and a profit of £12,200 is below it, so no Class 4 contribution is due.",
          "quote": "Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit | £12,570 | £12,570 | £12,570 | £12,570 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 0,
          "reason": "The table in excerpt 5 gives a Lower Profits Limit of £12,570 for 2023 to 2024. A profit of £12,200 is below that limit, so no profits are chargeable and the Class 4 contribution is 0.",
          "quote": "Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/92"
    },
    {
      "caseId": "91271d730744",
      "function": "calculateApprenticeshipLevy",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "annualPayBill": 3000000
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "The pay bill is exactly £3,000,000, which is not over £3,000,000, so no levy is payable. The formula agrees: 0.5% of £3,000,000 is £15,000, which the £15,000 allowance fully offsets, giving 0.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        },
        {
          "says": 0,
          "reason": "A pay bill of exactly £3,000,000 is not over £3,000,000, so no levy is payable. This agrees with 0.5% of £3,000,000 (£15,000) being fully offset by the £15,000 allowance.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        },
        {
          "says": 0,
          "reason": "A pay bill of exactly £3,000,000 is not over £3,000,000, so no levy is due. This agrees with 0.5% of £3,000,000 being £15,000, which the £15,000 allowance offsets in full.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/93"
    },
    {
      "caseId": "6173ae35babc",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at kinds of people",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualProfit": 12571
      },
      "codeGave": 0.09,
      "witnesses": [
        {
          "says": 0.09,
          "reason": "For 2023/24 the Lower Profits Limit is £12,570 and the rate above it is 9%, so £1 of profit above the limit gives 0.09. The README says raw calculations are not rounded.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 0.09,
          "reason": "For 2023/24 the Lower Profits Limit is £12,570 and the rate above it up to £50,270 is 9%, so £1 of profit above the limit gives 0.09. The README says rounding is left to the application.",
          "quote": "Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 0.09,
          "reason": "For 2023/24 the Lower Profits Limit is £12,570 and the rate above it (up to £50,270) is 9%, so £1 of profit above the limit gives 1 × 0.09 = 0.09. The README says no rounding is applied to raw calculations.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/94"
    },
    {
      "caseId": "b1a213f3cc37",
      "function": "calculateDividendTax",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "nonDividendTaxableIncome": 50269,
        "dividendIncome": 5000
      },
      "codeGave": 1518.75,
      "witnesses": [
        {
          "says": 1518.75,
          "reason": "Total income is 55,269, so the allowance is 12,570 and taxable non-dividend income is 37,699, leaving 1 of basic rate band, which the 500 dividend allowance uses up. The remaining 4,500 of dividends is taxed at the 2025/26 higher rate of 33.75%, giving 1,518.75, and the README says no rounding is ap",
          "quote": "The dividend allowance is tax-free but still occupies band space, which can push dividends above it into a higher rate band.",
          "source": "library README, `calculateDividendTax`"
        },
        {
          "says": 1518.75,
          "reason": "Taxable non-dividend income is 50,269 − 12,570 = 37,699, leaving £1 of the £37,700 basic band, which the £500 dividend allowance fills and exceeds. The remaining £4,500 of dividends is all taxed at the 2025/26 higher rate of 33.75%, giving 1,518.75.",
          "quote": "The dividend allowance is tax-free but still occupies band space, which can push dividends above it into a higher rate band.",
          "source": "library README, `calculateDividendTax`"
        },
        {
          "says": 1518.75,
          "reason": "After the £12,570 personal allowance, non-dividend income uses £37,699 of the £37,700 basic band, leaving £1. The £500 dividend allowance covers that £1 plus £499 of higher band, so £4,500 is taxed at the 2025/26 higher dividend rate of 33.75%, giving £1,518.75 unrounded.",
          "quote": "The dividend allowance is tax-free but still occupies band space, which can push dividends above it into a higher rate band.",
          "source": "library README, `calculateDividendTax`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/95"
    },
    {
      "caseId": "bb026678088a",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at the order of events",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2023/24",
        "grossAnnualProfit": 50270
      },
      "codeGave": 3393,
      "witnesses": [
        {
          "says": 3393,
          "reason": "For 2023/24 the profit of £50,270 equals the Upper Profits Limit, so 9% applies to 50,270 − 12,570 = 37,700, giving 3,393, with nothing charged at 2%.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 3393,
          "reason": "For 2023 to 2024 the Lower Profits Limit is £12,570, the Upper Profits Limit is £50,270 and the rate between them is 9%. Profit of £50,270 gives (50270 − 12570) × 9% = 3393, with nothing above the upper limit.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 3393,
          "reason": "For 2023/24 the Lower Profits Limit is £12,570, the Upper Profits Limit is £50,270 and the rate between them is 9%. Profit of 50270 sits exactly at the upper limit, so (50270 - 12570) x 9% = 3393, with nothing charged at 2%.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/96"
    },
    {
      "caseId": "0080e14b8866",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25",
        "grossAnnualProfit": 50270
      },
      "codeGave": 2262,
      "witnesses": [
        {
          "says": 2262,
          "reason": "For 2024 to 2025 the Lower Profits Limit is £12,570 and the Upper Profits Limit is £50,270, so a profit of 50,270 is charged 6% on 37,700, which is 2,262. Nothing falls above the upper limit, and the README says no rounding is applied.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 2262,
          "reason": "For 2024/25, profit of £50,270 is at the Upper Profits Limit, so 6% applies to the amount above the £12,570 Lower Profits Limit: 37,700 × 6% = 2262, with nothing charged at the 2% rate.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 2262,
          "reason": "For 2024/25 the Lower Profits Limit is £12,570, the Upper Profits Limit is £50,270 and the rate between them is 6%. Profit of 50270 sits exactly at the upper limit, so the result is (50270 − 12570) × 6% = 2262, with nothing charged at the 2% rate.",
          "quote": "Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/97"
    },
    {
      "caseId": "11bef5d8f0cb",
      "function": "calculateApprenticeshipLevy",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "annualPayBill": 3000200
      },
      "codeGave": 1,
      "witnesses": [
        {
          "says": 1,
          "reason": "The default year is 2026/27, with a 0.5% charge on the annual pay bill and a £15,000 allowance that reduces the levy itself: 0.5% of 3,000,200 is 15,001, less 15,000 leaves 1. This reading also fits the README's statement that only pay bills over £3,000,000 have a levy to pay.",
          "quote": "Employers who are not connected to another company or charity will have an annual allowance that reduces the amount of Apprenticeship Levy you have to pay. Apprenticeship Levy is charged at a percentage of your annual pay bill.",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Apprenticeship Levy"
        },
        {
          "says": 1,
          "reason": "The £15,000 allowance reduces the levy itself, so 0.5% of £3,000,200 (£15,001) minus £15,000 is £1 for the default 2026/27 year. The README's looser wording about the pay bill above £15,000 would conflict with its own statement that only pay bills over £3,000,000 incur a levy.",
          "quote": "Employers who are not connected to another company or charity will have an annual allowance that reduces the amount of Apprenticeship Levy you have to pay.",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2026-to-2027, Apprenticeship Levy"
        },
        {
          "says": 1,
          "reason": "0.5% of 3,000,200 is 15,001, and the £15,000 allowance reduces the levy itself (as excerpt 5 says), leaving 1. This reading fits the rule that only pay bills over £3,000,000 owe a levy; the default tax year 2026/27 uses these rates.",
          "quote": "The levy is 0.5% of the pay bill above the £15,000 annual allowance.",
          "source": "library README, `calculateApprenticeshipLevy`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/98"
    },
    {
      "caseId": "82d5f1de178e",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at kinds of people",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25",
        "grossAnnualProfit": 50271
      },
      "codeGave": 2262.02,
      "witnesses": [
        {
          "says": 2262.02,
          "reason": "For 2024/25, profits between £12,570 and £50,270 are charged at 6% (37,700 × 0.06 = 2262) and the £1 above £50,270 at 2% (0.02), giving 2262.02. The README says rounding is not included in the raw calculations.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 2262.02,
          "reason": "For 2024/25, 6% applies to £50,270 − £12,570 = £37,700 (£2,262), and 2% applies to the £1 above the Upper Profits Limit (£0.02). Excerpt 3 indicates the raw result is not rounded.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 2262.02,
          "reason": "For 2024/25 the table gives 6% on profits between £12,570 and £50,270 and 2% above: 37,700 × 0.06 = 2,262 plus 1 × 0.02 = 0.02, total 2262.02. Excerpt 3 says the library applies no rounding.",
          "quote": "Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/99"
    },
    {
      "caseId": "2316db3525e5",
      "function": "calculateIncomeTax",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "cumulativePaye": {
          "monthNumber": 6,
          "cumulativeGrossIncome": 43662,
          "cumulativeTaxPaid": 1000
        }
      },
      "codeGave": 6475.400000000001,
      "witnesses": [
        {
          "says": 6475.4,
          "reason": "The month 6 allowance is 12,570 × 6/12 = 6,285, so taxable income is 37,377, within the £37,700 basic band (the README's month 1 examples show the band is not pro-rated). Tax at 20% is 7,475.40, less 1,000 already paid = 6,475.40; the README's month 6 tapering example appears to use an un-pro-rated ",
          "quote": "This cumulative mode implements HMRC PAYE rules where personal allowances are pro-rated monthly",
          "source": "library README, `calculateIncomeTax`"
        },
        {
          "says": 6475.4,
          "reason": "The allowance is 12,570 × 6/12 = 6,285, leaving 37,377 taxable, all within the 37,700 basic band, so tax is 7,475.40 less 1,000 paid. The band is left unprorated because the README examples (1,790.50 on £10,000 and 16,041 on £60,000 in month 1) only work with the full annual band.",
          "quote": "This cumulative mode implements HMRC PAYE rules where personal allowances are pro-rated monthly and handles high earner tapering",
          "source": "library README, `calculateIncomeTax`"
        },
        {
          "says": 6475.4,
          "reason": "Country defaults to England/NI/Wales. Pro-rated allowance is 12570 × 6/12 = 6285, so cumulative taxable income is 43662 − 6285 = 37377, all inside the un-pro-rated 37,700 basic band at 20% (as Example 1's 1790.5 confirms) = 7475.40. Cumulative mode returns that month's tax only, so 7475.40 − 1000 al",
          "quote": "personal allowances are pro-rated monthly",
          "source": "library README, `calculateIncomeTax`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/100"
    },
    {
      "caseId": "6b2f88beac10",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at the order of events",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "grossAnnualProfit": 500000000.005
      },
      "codeGave": 10001256.6001,
      "witnesses": [
        {
          "says": 10001256.6001,
          "reason": "The tax year defaults to 2026/27, so the charge is 6% of (50,270 - 12,570) = 2,262 plus 2% of (500,000,000.005 - 50,270) = 9,998,994.6001, totalling 10,001,256.6001. The README says rounding is not included in the raw calculations.",
          "quote": "| Rate above Upper Profits Limit | 2% | 2% | 2% | 2% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 10001256.6001,
          "reason": "The default tax year is 2026/27, so the charge is 6% of 37,700 (2,262) plus 2% of the profit above 50,270 (9,998,994.6001). No rounding is applied, since the README says these are raw calculations.",
          "quote": "| Rate above Upper Profits Limit | 2% | 2% | 2% | 2% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 10001256.6001,
          "reason": "With no taxYear the default is 2026/27 (excerpt 4), and excerpt 5 gives 6% between £12,570 and £50,270 and 2% above. That is 2,262 + 9,998,994.6001 = 10,001,256.6001, left unrounded per the quoted rule; exact floating-point digits may differ slightly.",
          "quote": "A formatter/rounder function is not included as to separate that concern from the raw tax calculations.",
          "source": "library README, Formatting and rounding output"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/101"
    },
    {
      "caseId": "56bb53ac09a6",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "grossAnnualProfit": 50271
      },
      "codeGave": 2262.02,
      "witnesses": [
        {
          "says": 2262.02,
          "reason": "The tax year defaults to 2026/27, so profits from £12,570 to £50,270 are charged at 6% (37,700 × 0.06 = 2,262) and the £1 above £50,270 at 2% (0.02). The README says no rounding is applied, giving 2262.02.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 2262.02,
          "reason": "The default year is 2026/27, so 6% applies to £50,270 − £12,570 = £37,700 (£2,262) and 2% to the £1 above the upper limit (£0.02). The README says no rounding function is included, so the result is left unrounded.",
          "quote": "| Rate between Lower Profits Limit to the Upper Profits Limit | 6% | 6% | 6% | 9% |\n| Rate above Upper Profits Limit | 2% | 2% | 2% | 2% |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 2262.02,
          "reason": "No tax year is given, so the default 2026/27 applies (excerpt 4): 6% on profits from £12,570 to £50,270 is 2262, plus 2% on the £1 above is 0.02, with no rounding applied (excerpt 3).",
          "quote": "Self-employed people pay a lower rate of Class 4 National Insurance on profits above the Upper Profits Limit",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/102"
    },
    {
      "caseId": "3fe4899f8d28",
      "function": "calculateApprenticeshipLevy",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at dates and years",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2024/25",
        "annualPayBill": 0
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "The annual pay bill is 0, which is not over £3,000,000, so there is no levy to pay and the numeric result is 0.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        },
        {
          "says": 0,
          "reason": "An annual pay bill of 0 is not over £3,000,000, so there is no levy to pay.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        },
        {
          "says": 0,
          "reason": "A pay bill of 0 is not over £3,000,000 (and is below the £15,000 allowance), so there is no levy to pay and the result is 0.",
          "quote": "Only employers with a pay bill over £3,000,000 will have a levy to pay.",
          "source": "library README, `calculateApprenticeshipLevy`"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/103"
    },
    {
      "caseId": "141125963bee",
      "function": "calculateClass4NationalInsurance",
      "status": "test added to the code",
      "foundBy": "an AI scout looking at kinds of people",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2026/27",
        "grossAnnualProfit": 12569
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "For 2026 to 2027 Class 4 is only paid on profits above £12,570. A profit of £12,569 is below that limit, so the result is 0.",
          "quote": "Lower Profits Limit Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit | £12,570 | £12,570 | £12,570 | £12,570 |",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 0,
          "reason": "For 2026/27 the Lower Profits Limit is £12,570, and a profit of £12,569 is not above it, so no Class 4 contribution is due.",
          "quote": "Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        },
        {
          "says": 0,
          "reason": "For 2026/27 the Lower Profits Limit is £12,570 and Class 4 is only charged on profits above it. A profit of £12,569 is below the limit, so no Class 4 NI is due.",
          "quote": "Self-employed people pay Class 4 National Insurance on profits above the Lower Profits Limit | £12,570",
          "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.2 Class 4"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/104"
    },
    {
      "caseId": "b2243c088045",
      "function": "calculateEmployeeNationalInsurance",
      "status": "test added to the code",
      "foundBy": "the fixed edge-value rules",
      "whyItStopped": "the proven test passed SonarQube and was merged",
      "input": {
        "taxYear": "2025/26",
        "grossAnnualIncome": 11908
      },
      "codeGave": 0,
      "witnesses": [
        {
          "says": 0,
          "reason": "With the defaults (category A, weekly pay), £11,908 a year is £229 a week, which is below the 2025/26 primary threshold of £242 per week (and below £12,570 a year). All earnings fall in the 0% band, so the contribution is 0.",
          "quote": "| A | 0% | 8% | 2% |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Employee (primary) contribution rates"
        },
        {
          "says": 0,
          "reason": "With the defaults of weekly pay and category A, £11,908 a year is £229 a week, below the 2025/26 primary threshold of £242. Earnings up to the primary threshold are charged at 0% for category A, so the contribution is 0.",
          "quote": "| Primary threshold | £242 per week £1,048 per month £12,570 per year |",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        },
        {
          "says": 0,
          "reason": "With the default category A and weekly pay frequency, £11,908 a year is £229 a week, below the 2025/26 primary threshold of £242 a week. Category A earnings up to the primary threshold are charged at 0%, so no employee NI is due.",
          "quote": "Primary threshold | £242 per week £1,048 per month £12,570 per year",
          "source": "https://www.gov.uk/guidance/rates-and-thresholds-for-employers-2025-to-2026, Class 1 National Insurance thresholds"
        }
      ],
      "link": "https://github.com/AtharvaMaskar/hmrc-income-tax/pull/105"
    }
  ],
  "noRule": [
    {
      "function": "calculatePersonalAllowance",
      "count": 1,
      "examples": [
        {
          "caseId": "ae90badd9305",
          "function": "calculatePersonalAllowance",
          "status": "no written rule",
          "foundBy": "the fixed edge-value rules",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2025/26",
            "taxableAnnualIncome": 100001
          },
          "codeGave": 12570,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "Income is only £1 above the £100,000 limit, and the rule reduces the allowance by £1 for every £2 above it. The excerpts do not say whether a partial £2 reduces it proportionally (12569.5) or not at all (12570), and the README's rounding note covers output formatting, not this step."
            },
            {
              "says": "not enough information",
              "reason": "The excerpts give a £12,570 allowance reduced by £1 for every £2 above £100,000, but do not say whether an incomplete £2 (here £1 of excess) is ignored (12570) or reduced proportionally (12569.5). The README's note that no rounder is included does not clearly settle how this taper step is calculated"
            },
            {
              "says": "not enough information",
              "reason": "The excerpts give a £12,570 allowance reduced by £1 for every £2 over £100,000, but do not say whether a single £1 of excess gives a 50p reduction (12569.5) or none until a full £2 is reached (12570)."
            }
          ]
        }
      ]
    },
    {
      "function": "calculateIncomeTax",
      "count": 10,
      "examples": [
        {
          "caseId": "13804009b0b3",
          "function": "calculateIncomeTax",
          "status": "no written rule",
          "foundBy": "an AI scout looking at dates and years",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2023/24",
            "country": "England/NI/Wales",
            "taxableAnnualIncome": 137710,
            "personalAllowance": 12570
          },
          "codeGave": 42516,
          "witnesses": [
            {
              "says": 42516,
              "reason": "Using the supplied personal allowance of 12,570 as given (excerpt 2 says a provided value is used), income after allowances is 137,710 - 12,570 = 125,140, exactly the top of the higher rate band. Tax is 37,700 x 20% = 7,540 plus 87,440 x 40% = 34,976, with no additional rate tax, for a total of 42,5",
              "quote": "| Higher rate | 40% | £37,701 to £125,140 | £37,701 to £125,140 | £37,701 to £125,140 | £37,701 to £125,140 |",
              "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, England, Northern Ireland and Wales"
            },
            {
              "says": "not enough information",
              "reason": "The excerpts don't say whether, outside cumulative PAYE mode, the supplied personalAllowance is used unchanged or tapered to zero, or whether taxableAnnualIncome is before or after that allowance. These choices give different totals for this input."
            },
            {
              "says": "not enough information",
              "reason": "The excerpts do not say how the standard (non-cumulative) mode treats a supplied personalAllowance of 12570 when income is above the £100,000 taper limit, nor whether the bands apply to income after that supplied allowance or to a tapered one. Different plausible readings give different totals (for "
            }
          ]
        },
        {
          "caseId": "4e016461a67e",
          "function": "calculateIncomeTax",
          "status": "no written rule",
          "foundBy": "the fixed edge-value rules",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2025/26",
            "taxableAnnualIncome": 150000,
            "personalAllowance": 12570
          },
          "codeGave": 48046.5,
          "witnesses": [
            {
              "says": 48046.5,
              "reason": "The supplied allowance of 12,570 is used as given (the comment sits in the cumulative-mode signature, but I read it as covering the same parameter here), leaving 137,430 after allowances. With the default country and the 2025/26 bands in excerpts 6 and 8, tax is 37,700 at 20% (7,540) + 87,440 at 40%",
              "quote": "personalAllowance?: number, // Optional: if provided, uses this value; otherwise auto-calculates with tapering",
              "source": "library README, `calculateIncomeTax`"
            },
            {
              "says": "not enough information",
              "reason": "The excerpts don't say how the annual (non-cumulative) mode uses a supplied personalAllowance of 12570 when income is 150000: whether it is applied as given or tapered to zero. The \"if provided, uses this value\" comment is only in the cumulative PAYE signature, and the two readings give different to"
            },
            {
              "says": "not enough information",
              "reason": "The excerpts give the 2025/26 bands and the taper rule, but do not say whether a supplied personalAllowance of 12570 is used as-is or tapered to zero at 150000 in non-cumulative mode, nor whether the additional-rate threshold applies before or after the allowance. Those readings give different total"
            }
          ]
        },
        {
          "caseId": "9696c63d0372",
          "function": "calculateIncomeTax",
          "status": "no written rule",
          "foundBy": "an AI scout looking at kinds of people",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "cumulativePaye": {
              "monthNumber": 1,
              "cumulativeGrossIncome": 100002,
              "cumulativeTaxPaid": 0
            }
          },
          "codeGave": 27433.2,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "The excerpts conflict on the allowance for income above £100,000. The prose says personal allowances are pro-rated monthly (about 32041.83 here), but the month 6 £110,000 example only works with the full, un-pro-rated tapered allowance of £7,570 (which would give 27433.2 here), and no rule says whic"
            },
            {
              "says": "not enough information",
              "reason": "The README says allowances are pro-rated monthly with tapering, but its month 6 example (total 17391) only works if the tapered allowance of £7,570 is applied in full, not pro-rated. The excerpts therefore don't settle how the tapered allowance applies to £100,002 in month 1."
            },
            {
              "says": "not enough information",
              "reason": "Excerpt 2 says cumulative mode pro-rates the personal allowance monthly and handles tapering, but never states how the two combine for income just over £100,000 in month 1. Plausible readings give different totals (about 27433.2 versus 32042.2), so the value is not settled."
            }
          ]
        }
      ]
    },
    {
      "function": "calculateEmployeeNationalInsurance",
      "count": 7,
      "examples": [
        {
          "caseId": "5708dbfab953",
          "function": "calculateEmployeeNationalInsurance",
          "status": "no written rule",
          "foundBy": "an AI scout looking at the order of events",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "grossAnnualIncome": 60000,
            "taxYear": "2023/24",
            "payFrequency": "annual"
          },
          "codeGave": 3964.6,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "At £60,000 the result depends on the annual Upper Earnings Limit for 2023/24, but the excerpts give only weekly (£967) and monthly (£4,189) limits and say the annual thresholds don't match these exactly because of rounding. The annual primary threshold (£12,570) is also stated only for 2026/27."
            },
            {
              "says": "not enough information",
              "reason": "With annual pay frequency and £60,000 income, the result depends on the annual Upper Earnings Limit for 2023/24. The excerpts give only weekly and monthly limits, and they say the annual figures are rounded differently, so it cannot be derived from them."
            },
            {
              "says": "not enough information",
              "reason": "The excerpts give the 2023/24 default rate (10% all year) and weekly and monthly thresholds, but no annual Upper Earnings Limit for any year and no annual Primary Threshold for 2023/24. With £60,000 above the upper limit, the annual-basis result cannot be worked out from the excerpts alone."
            }
          ]
        },
        {
          "caseId": "d6cc6a73cd9f",
          "function": "calculateEmployeeNationalInsurance",
          "status": "no written rule",
          "foundBy": "the fixed edge-value rules",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2023/24",
            "grossAnnualIncome": 30000,
            "rateBasis": {
              "date": "2023-04-06"
            },
            "niCategory": "S"
          },
          "codeGave": 0,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "The excerpts say all freeport and investment zone letters are supported, but never say what category S means or which employee rate applies to it. The standard, reduced, deferred and 0% rates would each give a different result, so the value is not settled."
            },
            {
              "says": "not enough information",
              "reason": "The excerpts never say what category \"S\" covers or what employee rate it carries, so the contribution for this input cannot be determined."
            },
            {
              "says": "not enough information",
              "reason": "The excerpts give the 2023/24 thresholds and the rates in force on 6 April 2023, and describe categories A, B, C, H, M and J, but nowhere say what employee rate applies to category S, so the result cannot be derived."
            }
          ]
        },
        {
          "caseId": "deec88af918f",
          "function": "calculateEmployeeNationalInsurance",
          "status": "no written rule",
          "foundBy": "an AI scout looking at dates and years",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2024/25",
            "grossAnnualIncome": 12576,
            "payFrequency": "weekly",
            "rateBasis": {
              "date": "2024-04-05"
            }
          },
          "codeGave": "an error: rateBasis.date 2024-04-05 is outside tax year 2024/25 (2024-04-06 to 2025-04-05)",
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "The date 2024-04-05 falls just before the 2024/25 tax year (6 April to 5 April), and excerpt 2 says an out-of-range date throws an error, so no numeric result is established. The same excerpt also says that for other tax years both options give the same result as the default (which would be 0 here),"
            },
            {
              "says": "not enough information",
              "reason": "Excerpt 2 says a rateBasis date must fall within the tax year, \"otherwise an error is thrown\", and 2024-04-05 is before 2024/25 begins on 6 April. The rules therefore point to an error rather than a numeric result, so there is no value to report."
            },
            {
              "says": "not enough information",
              "reason": "quote is empty"
            }
          ]
        }
      ]
    },
    {
      "function": "calculateClass3NationalInsurance",
      "count": 2,
      "examples": [
        {
          "caseId": "1b597eab0f1e",
          "function": "calculateClass3NationalInsurance",
          "status": "no written rule",
          "foundBy": "an AI scout looking at amounts",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2025/26"
          },
          "codeGave": 923,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "The excerpts give the 2025 to 2026 weekly Class 3 rate (£17.75) and say the function returns the annual cost, but they never state how many weeks the function uses to annualise it (52, 53 or 365/7). The value is therefore not settled without an assumption."
            },
            {
              "says": 923,
              "reason": "The 2025 to 2026 weekly rate is £17.75, and the function returns the annual cost. The monthly payment schedule in the same excerpt covers 52 weeks in a year (eight 4-week and four 5-week payments), so 17.75 × 52 = 923.",
              "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
              "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
            },
            {
              "says": 923,
              "reason": "The 2025 to 2026 weekly Class 3 rate is £17.75 and the function returns the annual cost, so 17.75 × 52 = 923. The 52-week multiplier is not stated outright; it is inferred from the 2026 to 2027 Direct Debit schedule, which totals 52 weeks.",
              "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
              "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
            }
          ]
        },
        {
          "caseId": "bee7b91abdb5",
          "function": "calculateClass3NationalInsurance",
          "status": "no written rule",
          "foundBy": "an AI scout looking at amounts",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2023/24"
          },
          "codeGave": 907.4,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "The 2023/24 weekly rate is £17.45 and the function returns the annual cost, but no excerpt states how many weeks (52, 53 or 365/7) are used to annualise it, so the exact number is not settled."
            },
            {
              "says": 907.4,
              "reason": "The 2023 to 2024 rate is £17.45 per week, and the function returns the annual cost. A 52-week year is inferred from the 2026 to 2027 Direct Debit payments, which total £956.80 (52 × £18.40), giving 52 × £17.45 = £907.40.",
              "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
              "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
            },
            {
              "says": 907.4,
              "reason": "The 2023 to 2024 column gives a weekly Class 3 rate of £17.45, and the function returns the annual cost, so 52 weeks x 17.45 = 907.40. The 52-week multiplier is not stated outright; it is inferred from the 2026 to 2027 direct debit table, whose 4- and 5-week months total 52 weeks.",
              "quote": "| Class 3 rate | £18.40 | £17.75 | £17.45 | £17.45 |",
              "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 4. Class 3 National Insurance (voluntary)"
            }
          ]
        }
      ]
    },
    {
      "function": "calculatePensionAnnualAllowance",
      "count": 5,
      "examples": [
        {
          "caseId": "698aff03bc56",
          "function": "calculatePensionAnnualAllowance",
          "status": "no written rule",
          "foundBy": "an AI scout looking at amounts",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "totalAnnualIncome": 300000,
            "annualAllowanceCarryForward": -50000
          },
          "codeGave": -10000,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "Tapering applies because income of £300,000 exceeds both the £200,000 and £260,000 limits, but no excerpt states the rate at which the allowance is reduced. The excerpts also do not settle whether a negative carry forward is applied as given, clamped to 0 or rejected."
            },
            {
              "says": "not enough information",
              "reason": "Income of £300,000 exceeds both tapering limits, but no excerpt gives the rate at which the allowance is reduced. The excerpts also don't say how a negative carry-forward is treated (applied as given or set to 0)."
            },
            {
              "says": "not enough information",
              "reason": "The excerpts never state the taper reduction rate, so the tapered allowance for 300000 income cannot be derived. They also do not say whether a negative carry forward is used as given or treated as 0."
            }
          ]
        },
        {
          "caseId": "5c1e71857ad1",
          "function": "calculatePensionAnnualAllowance",
          "status": "no written rule",
          "foundBy": "an AI scout looking at amounts",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "totalAnnualIncome": 199999.99,
            "employeeDcPensionContributions": 0.02,
            "employerDcPensionContributions": 80000
          },
          "codeGave": 50000,
          "witnesses": [
            {
              "says": 60000,
              "reason": "totalAnnualIncome is documented as already including salary-sacrificed income, so the 0.02 employee contribution should not be added again and threshold income is at most £199,999.99, which is not over £200,000. No taper applies, so the default 2026/27 allowance of £60,000 stands with no carry forwa",
              "quote": "Tapering only applies when threshold income is over £200,000 and adjusted income is over the adjusted income limit",
              "source": "library README, `calculatePensionAnnualAllowance`"
            },
            {
              "says": "not enough information",
              "reason": "The excerpts give the £200,000 threshold limit but no formula for threshold income, in particular whether the £0.02 of employee contributions is added to total income (which already includes salary-sacrificed income). That choice decides whether tapering applies to this input, and so changes the ava"
            },
            {
              "says": "not enough information",
              "reason": "The excerpts say tapering depends on threshold income exceeding £200,000 but never define how threshold or adjusted income is computed from the inputs, nor the taper rate. With income of 199999.99 and a 0.02 employee contribution, the result turns on that missing formula."
            }
          ]
        },
        {
          "caseId": "16bc038baf49",
          "function": "calculatePensionAnnualAllowance",
          "status": "no written rule",
          "foundBy": "an AI scout looking at amounts",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2025/26",
            "totalAnnualIncome": 210000,
            "retrospectivePensionPaymentsTaxRelief": 10000,
            "employerDcPensionContributions": 90000,
            "employeeDcPensionContributions": 0
          },
          "codeGave": 60000,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "Tapering depends on whether threshold income is over £200,000, but the excerpts never define how threshold income or adjusted income is computed, including whether the £10,000 relief-at-source amount is deducted from £210,000. They also do not give the taper rate, so the allowance could be the full "
            },
            {
              "says": "not enough information",
              "reason": "The excerpts give the £200,000 threshold limit and taper limits but never define how threshold income is calculated, including whether the £10,000 relief-at-source amount is deducted from £210,000. That decides whether tapering applies, and the taper rate is not stated either."
            },
            {
              "says": "not enough information",
              "reason": "The excerpts give the £200,000 threshold limit, £260,000 adjusted income limit and £60,000 allowance, but not how threshold income or adjusted income are computed from the inputs, nor the taper rate. Whether the £10,000 relief is deducted decides if threshold income is exactly £200,000 (no taper) or"
            }
          ]
        }
      ]
    },
    {
      "function": "calculateCorporationTax",
      "count": 3,
      "examples": [
        {
          "caseId": "5b40090f0e24",
          "function": "calculateCorporationTax",
          "status": "no written rule",
          "foundBy": "an AI scout looking at amounts",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2023/24",
            "profits": 50000.01
          },
          "codeGave": 9500.00265,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "Profits of £50,000.01 fall just inside the marginal relief band (£50,000 to £250,000), but no excerpt gives the marginal relief fraction or formula. They only describe a \"gradual increase\" in rate, so the exact tax cannot be determined."
            },
            {
              "says": "not enough information",
              "reason": "Profits of 50000.01 fall in the marginal relief band for 2023/24, but no excerpt gives the Marginal Relief fraction or formula. The excerpts give only the 19% and 25% rates and the thresholds, and say the increase is gradual, which does not fix the exact amount."
            },
            {
              "says": "not enough information",
              "reason": "Profits of £50,000.01 in 2023/24 fall just inside the marginal relief band, but the excerpts never state the marginal relief formula or fraction, so the exact tax amount cannot be derived from them."
            }
          ]
        },
        {
          "caseId": "de7be9b86b97",
          "function": "calculateCorporationTax",
          "status": "no written rule",
          "foundBy": "an AI scout looking at amounts",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2024/25",
            "profits": 249999.99
          },
          "codeGave": 62499.99735,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "The excerpts say marginal relief applies between £50,000 and £250,000 and give the 19% and 25% rates, but none states the marginal relief fraction or formula, so the exact tax on £249,999.99 cannot be derived."
            },
            {
              "says": "not enough information",
              "reason": "The profits fall in the marginal relief band for 2024/25, but no excerpt gives the marginal relief formula or fraction needed to compute the tax. The excerpts only say relief gives a gradual increase between the 19% and 25% rates."
            },
            {
              "says": "not enough information",
              "reason": "Profits of £249,999.99 in 2024/25 fall in the marginal relief band between £50,000 and £250,000, but no excerpt gives the marginal relief formula or fraction, so the exact tax cannot be derived."
            }
          ]
        },
        {
          "caseId": "468246aa6b12",
          "function": "calculateCorporationTax",
          "status": "no written rule",
          "foundBy": "an AI scout looking at amounts",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2025/26",
            "profits": -0.01
          },
          "codeGave": 0,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "The excerpts give rates for taxable profits but never say how negative profits (a loss) are handled: the result could be 0, -0.0019, or an error. None of the rules settles which applies to -0.01."
            },
            {
              "says": "not enough information",
              "reason": "The excerpts give rates for profits, such as 19% for £50,000 or less, but do not say how a negative profit (a loss) is handled. It could return zero, a negative tax or an error, and nothing settles which."
            },
            {
              "says": "not enough information",
              "reason": "The excerpts describe rates for positive profit bands but never say how negative profits are handled (clamped to zero, taxed at 19% giving a negative value, or rejected), so the result cannot be determined."
            }
          ]
        }
      ]
    },
    {
      "function": "calculateDividendTax",
      "count": 1,
      "examples": [
        {
          "caseId": "07cfc24db102",
          "function": "calculateDividendTax",
          "status": "no written rule",
          "foundBy": "an AI scout looking at amounts",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2026/27",
            "nonDividendTaxableIncome": 150000,
            "dividendIncome": 500.75
          },
          "codeGave": 0.295125,
          "witnesses": [
            {
              "says": 0.295125,
              "reason": "Income of £150,500.75 tapers the personal allowance to zero and puts all dividends in the additional rate band. After the £500 dividend allowance, £0.75 is taxed at 39.35% = 0.295125, left unrounded because the README says rounding is kept separate from the raw calculations.",
              "quote": "| Additional rate | 39.35% | 39.35% | 39.35% | 39.35% |",
              "source": "https://www.gov.uk/government/publications/rates-and-allowances-income-tax/income-tax-rates-and-allowances-current-and-past, Dividends"
            },
            {
              "says": 0.295125,
              "reason": "Total income of 150,500.75 removes the personal allowance and puts the dividends in the additional rate band. After the £500 dividend allowance, £0.75 is taxed at 39.35%, giving 0.295125, unrounded because the library applies no rounding.",
              "quote": "| Additional rate | 39.35% |",
              "source": "https://www.gov.uk/tax-on-dividends, How much tax you pay"
            },
            {
              "says": "not enough information",
              "reason": "quote is empty"
            }
          ]
        }
      ]
    },
    {
      "function": "calculateEmployerNationalInsurance",
      "count": 2,
      "examples": [
        {
          "caseId": "84298e396e18",
          "function": "calculateEmployerNationalInsurance",
          "status": "no written rule",
          "foundBy": "an AI scout looking at the order of events",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2023/24",
            "grossAnnualIncome": 25000,
            "niCategory": "N",
            "payFrequency": "monthly",
            "rateBasis": {
              "date": "2024-01-06"
            }
          },
          "codeGave": 0.5520000000002511,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "The README says category N attracts 0% employer NI up to £25,000/year, but the GOV.UK tables mark the Investment Zones threshold and rate as \"Not applicable\" for 2023 to 2024. The excerpts do not say whether the function then applies the relief anyway, charges the standard 13.8% above the secondary "
            },
            {
              "says": "not enough information",
              "reason": "The README says category N gets 0% employer NI up to £25,000/year, but GOV.UK marks investment zone thresholds and rates \"Not applicable\" for 2023/24. The excerpts do not say how the function treats category N that year, or which monthly threshold (£2,083 or £25,000/12) it would use."
            },
            {
              "says": "not enough information",
              "reason": "Category N is an investment zone category, but the thresholds and rates tables list the Investment Zones Upper Secondary Threshold as \"Not applicable\" for 2023 to 2024. The excerpts do not say whether the function then applies the relief anyway, falls back to standard rates, or rejects the input, so"
            }
          ]
        },
        {
          "caseId": "5f652c9d201a",
          "function": "calculateEmployerNationalInsurance",
          "status": "no written rule",
          "foundBy": "an AI scout looking at dates and years",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2026/27",
            "grossAnnualIncome": 50270,
            "niCategory": "X",
            "payFrequency": "annual",
            "rateBasis": "blended"
          },
          "codeGave": 0,
          "witnesses": [
            {
              "says": "not enough information",
              "reason": "Category X is accepted by the signature, but the employer rate table in excerpt 7 has no row for X and no other excerpt states what rate or treatment applies to it, so the result cannot be determined."
            },
            {
              "says": "not enough information",
              "reason": "The input uses category X, but the rate table and the other excerpts give no rate or rule for that letter. Saying it attracts no employer contributions would rely on outside knowledge."
            },
            {
              "says": "not enough information",
              "reason": "The employer contribution rates table lists category letters A through Z but has no row for category X, and no excerpt says how category X is treated, so the result cannot be determined from the excerpts."
            }
          ]
        }
      ]
    },
    {
      "function": "calculateClass2NationalInsurance",
      "count": 1,
      "examples": [
        {
          "caseId": "dee518c0fbfd",
          "function": "calculateClass2NationalInsurance",
          "status": "no written rule",
          "foundBy": "an AI scout looking at dates and years",
          "whyItStopped": "the written rules do not settle the value",
          "input": {
            "taxYear": "2023/24"
          },
          "codeGave": 179.4,
          "witnesses": [
            {
              "says": 179.4,
              "reason": "Excerpt 2 says that if profit is omitted Class 2 is assumed payable, and that 2023/24 returns the annual flat-rate amount. The 2023 to 2024 rate is £3.45 per week, so taking a year as 52 weeks (the excerpts do not state the week count) gives 3.45 × 52 = 179.4.",
              "quote": "| Rate per week | £3.65 | £3.50 | £3.45 | £3.45 |",
              "source": "https://www.gov.uk/government/publications/rates-and-allowances-national-insurance-contributions/rates-and-allowances-national-insurance-contributions, 3.1 Class 2"
            },
            {
              "says": "not enough information",
              "reason": "With profit omitted, Class 2 is assumed payable, and the 2023/24 weekly rate is £3.45. The excerpts never say how many weeks make up the annual flat-rate amount (or give that annual figure), so the result isn't settled."
            },
            {
              "says": 179.4,
              "reason": "With profit omitted, Class 2 is assumed payable, so 2023/24 returns the annual flat-rate amount. Excerpt 5 gives £3.45 per week for 2023 to 2024; the excerpts do not state the weeks multiplier, so I assumed 52 weeks, giving 179.4.",
              "quote": "if omitted, assumes Class 2 is payable",
              "source": "library README, `calculateClass2NationalInsurance`"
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
        "people",
        "order"
      ]
    },
    {
      "function": "calculateIncomeTax:cumulative",
      "angles": [
        "time",
        "order"
      ]
    },
    {
      "function": "calculateEmployeeNationalInsurance",
      "angles": [
        "time",
        "people"
      ]
    },
    {
      "function": "calculateEmployerNationalInsurance",
      "angles": [
        "people",
        "order"
      ]
    },
    {
      "function": "calculateClass2NationalInsurance",
      "angles": [
        "people",
        "order"
      ]
    },
    {
      "function": "calculateClass3NationalInsurance",
      "angles": [
        "people",
        "order"
      ]
    },
    {
      "function": "calculateStudentLoanRepayments",
      "angles": [
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculatePensionAnnualAllowance",
      "angles": [
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateCorporationTax",
      "angles": [
        "time",
        "people",
        "order"
      ]
    },
    {
      "function": "calculateApprenticeshipLevy",
      "angles": [
        "people",
        "order"
      ]
    },
    {
      "function": "calculateDividendTax",
      "angles": [
        "time",
        "people",
        "order"
      ]
    }
  ],
  "leftOut": [
    {
      "what": "calculateApprenticeshipLevy 2022/23",
      "count": 2
    },
    {
      "what": "calculateApprenticeshipLevy 2023/24",
      "count": 1
    },
    {
      "what": "calculateClass2NationalInsurance 2022/23",
      "count": 3
    },
    {
      "what": "calculateClass3NationalInsurance 2022/23",
      "count": 2
    },
    {
      "what": "calculateClass4NationalInsurance 2022/23",
      "count": 4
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
      "count": 2
    },
    {
      "what": "calculateEmployerNationalInsurance 2022/23",
      "count": 5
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
      "what": "calculateIncomeTax 2023/24",
      "count": 1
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
  "errors": [
    "Structured output failed validation: $.suggestions is required; $.input is not allowed"
  ]
}
```

</details>
