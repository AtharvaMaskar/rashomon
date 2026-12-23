# Rashomon night report

17 cases: 6 done, 0 need approval, 0 need an answer, 11 with no rule, 0 failed.
Spent $3.03 of $5.00; the target's tests missed 0 of 0 planted bugs.

## Done
- case 79118f8ba0af (calculatePersonalAllowance, from team-1) calculatePersonalAllowance `{"taxableAnnualIncome":125139.99}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/9
- case 5cb577adcb90 (calculateIncomeTax, from boundary) calculateIncomeTax `{"taxYear":"2025/26","taxableAnnualIncome":14877,"personalAllowance":12570}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/10
- case 67894229d9d9 (calculatePersonalAllowance, from team-1) calculatePersonalAllowance `{"taxableAnnualIncome":-25000.5,"taxYear":"2024/25","country":"Scotland"}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/11
- case aacbc51112f5 (calculateEmployeeNationalInsurance, from team-4) calculateEmployeeNationalInsurance `{"taxYear":"2023/24","niCategory":"B","grossAnnualIncome":40000}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/12
- case 34445721e53e (calculateIncomeTax, from boundary) calculateIncomeTax `{"taxYear":"2025/26","taxableAnnualIncome":12570,"personalAllowance":12570}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/13
- case 93cf455b1aad (calculateIncomeTax:cumulative, from team-3) calculateIncomeTax `{"taxYear":"2024/25","country":"Scotland","cumulativePaye":{"monthNumber":8,"cumulativeGrossIncome":20000,"cumulativeTaxPaid":4000}}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/14

## Needs your approval
Nothing.

## Needs your answer
Nothing.

## Went wrong
Nothing.

## Not checked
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
- case 58567e74015e (calculateIncomeTax, from team-2) calculateIncomeTax `{"taxYear":"2022/23","country":"Scotland","taxableAnnualIncome":50000,"personalAllowance":12570}`: no written rule found, `the written rules do not settle the value`
- case c1c1fe2e0400 (calculateIncomeTax:cumulative, from team-3) calculateIncomeTax `{"taxYear":"2025/26","country":"Scotland","cumulativePaye":{"monthNumber":1,"cumulativeGrossIncome":15000,"cumulativeTaxPaid":0}}`: no written rule found, `the written rules do not settle the value`
- case 9f52223405c6 (calculateEmployeeNationalInsurance, from team-4) calculateEmployeeNationalInsurance `{"taxYear":"2022/23","niCategory":"B","grossAnnualIncome":60000}`: no written rule found, `the written rules do not settle the value`
- case 9fe93fc6c9d4 (calculatePersonalAllowance, from team-1) calculatePersonalAllowance `{"taxableAnnualIncome":100002.000000001,"taxYear":"2022/23","country":"England/NI/Wales"}`: no written rule found, `the written rules do not settle the value`
- case 6a01724783b0 (calculateIncomeTax, from team-2) calculateIncomeTax `{"taxYear":"2023/24","country":"Scotland","taxableAnnualIncome":137710,"personalAllowance":0}`: no written rule found, `the written rules do not settle the value`
- case ac9291b8e1ae (calculateIncomeTax:cumulative, from team-3) calculateIncomeTax `{"taxYear":"2025/26","personalAllowance":15700,"cumulativePaye":{"monthNumber":6,"cumulativeGrossIncome":110000,"cumulativeTaxPaid":20000}}`: no written rule found, `the written rules do not settle the value`
- case 2324cce83426 (calculateEmployeeNationalInsurance, from team-4) calculateEmployeeNationalInsurance `{"taxYear":"2022/23","niCategory":"A","payFrequency":"monthly","grossAnnualIncome":12576}`: no written rule found, `the written rules do not settle the value`
- case 6ad693c854bc (calculateEmployeeNationalInsurance, from boundary) calculateEmployeeNationalInsurance `{"taxYear":"2025/26","grossAnnualIncome":30000,"niCategory":"Z"}`: no written rule found, `the written rules do not settle the value`
- case 35c581a9abe8 (calculateIncomeTax, from team-2) calculateIncomeTax `{"taxYear":"2022/23","country":"England/NI/Wales","taxableAnnualIncome":162570,"personalAllowance":0}`: no written rule found, `the written rules do not settle the value`
- case bc2fb5a96eb3 (calculateIncomeTax:cumulative, from team-3) calculateIncomeTax `{"taxYear":"2025/26","cumulativePaye":{"monthNumber":3,"cumulativeGrossIncome":100002,"cumulativeTaxPaid":20000}}`: no written rule found, `the written rules do not settle the value`
- case 13804009b0b3 (calculateIncomeTax, from team-2) calculateIncomeTax `{"taxYear":"2023/24","country":"England/NI/Wales","taxableAnnualIncome":137710,"personalAllowance":12570}`: no written rule found, `the written rules do not settle the value`
- 4 suggested cases were skipped
- 644 boundary cases were skipped

## Numbers
- hours really running: 0.35
- restarts: 2, gaps of 83 seconds in total
- cases: 17

| | Swarm | Boundary rules |
| --- | --- | --- |
| cases | 14 | 3 |
| matches | 4 | 2 |
| disagreements | 0 | 0 |
| questions | 0 | 0 |

- repeats caught: 1
- teams moved for repeats: 0
- spend: $3.03 of $5.00
- planted bugs: 0, missed: 0
- Situations are told apart by single limits, so two cases that differ only in a combined total can count as the same.

The witnesses' agreement is a clue, not proof. All three are Claude models (claude-opus-5-6, claude-sonnet-5-6, claude-fable-5-2) and may share mistakes.
