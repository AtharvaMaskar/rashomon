# Rashomon night report

32 cases: 6 done, 1 need approval, 0 need an answer, 25 with no rule, 0 failed.
Spent $3.05 of $4.00; the target's tests missed 16 of 53 planted bugs.

## Done
- case 242f426ededb (calculatePersonalAllowance, from team-1) calculatePersonalAllowance `{"taxYear":"2024/25","country":"Scotland","taxableAnnualIncome":100001.999999}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/2
- case dc6e4f899acf (calculatePersonalAllowance, from team-1) calculatePersonalAllowance `{"taxYear":"2025/26","taxableAnnualIncome":-50000}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/3
- case 9df7a76a86eb (calculateEmployerNationalInsurance, from boundary) calculateEmployerNationalInsurance `{"taxYear":"2025/26","grossAnnualIncome":30000,"rateBasis":"blended"}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/4
- case 1cd79010984b (calculateIncomeTax:cumulative, from team-3) calculateIncomeTax `{"taxYear":"2025/26","cumulativePaye":{"monthNumber":6,"cumulativeGrossIncome":15000,"cumulativeTaxPaid":2500}}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/6
- case aa56b40af8d1 (calculateStudentLoanRepayments, from boundary) calculateStudentLoanRepayments `{"taxYear":"2025/26","grossAnnualIncome":26065,"studentLoanPlanNo":2}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/7
- case 10f5ba5f3981 (calculateEmployerNationalInsurance, from team-2) calculateEmployerNationalInsurance `{"taxYear":"2025/26","grossAnnualIncome":5000}`: merged, `the proven test passed SonarQube and was merged` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/8

## Needs your approval
- case aab480921e6e (calculateIncomeTax, from team-2) calculateIncomeTax `{"country":"Scotland","taxableAnnualIncome":12570,"personalAllowance":0}`: `the code differs from what the witnesses agreed; a person must decide on the possible fix (SonarQube gate OK)`; the code returned `{"total":0,"incomeTaxType":"Scotland","breakdown":{"starterRateTax":0,"basicRateTax":0,"intermediateRateTax":0,"higherRateTax":0,"advancedRateTax":0,"topRateTax":0}}` https://github.com/AtharvaMaskar/hmrc-income-tax/pull/5

## Needs your answer
Nothing.

## Went wrong
Nothing.

## Not checked
- never tried: calculatePersonalAllowance, angles time, people, order
- never tried: calculateIncomeTax, angles money, people, order
- never tried: calculateIncomeTax:cumulative, angles money, time, order
- never tried: calculateEmployeeNationalInsurance, angles money, time, people
- never tried: calculateEmployeeNationalInsurance:dated, angles time, people, order
- never tried: calculateEmployerNationalInsurance, angles time, people, order
- never tried: calculateEmployerNationalInsurance:dated, angles time, people, order
- never tried: calculateClass2NationalInsurance, angles money, time, people, order
- never tried: calculateClass3NationalInsurance, angles money, time, people, order
- never tried: calculateClass4NationalInsurance, angles money, time, people, order
- never tried: calculateStudentLoanRepayments, angles money, time, people, order
- never tried: calculatePensionAnnualAllowance, angles money, time, people, order
- never tried: calculateCorporationTax, angles money, time, people, order
- never tried: calculateApprenticeshipLevy, angles money, time, people, order
- never tried: calculateDividendTax, angles money, time, people, order
- case 22f4235c742b (calculateIncomeTax, from boundary) calculateIncomeTax `{"taxYear":"2024/25","taxableAnnualIncome":30000,"personalAllowance":12570}`: no written rule found, `the written rules do not settle the value`
- case 996eb4115a37 (calculatePersonalAllowance, from team-1) calculatePersonalAllowance `{"taxYear":"2025/26","taxableAnnualIncome":125139.99}`: no written rule found, `the written rules do not settle the value`
- case 13096c657efa (calculateIncomeTax, from team-2) calculateIncomeTax `{"taxYear":"2023/24","country":"Scotland","taxableAnnualIncome":50270,"personalAllowance":12570}`: no written rule found, `the written rules do not settle the value`
- case 0af1b79df9be (calculateIncomeTax, from team-2) calculateIncomeTax `{"taxYear":"2022/23","country":"Scotland","taxableAnnualIncome":162570,"personalAllowance":0}`: no written rule found, `the written rules do not settle the value`
- case 806b43547c89 (calculateIncomeTax, from team-2) calculateIncomeTax `{"taxYear":"2022/23","taxableAnnualIncome":156000,"personalAllowance":0}`: no written rule found, `the written rules do not settle the value`
- case 05593920f727 (calculateIncomeTax, from team-2) calculateIncomeTax `{"taxYear":"2023/24","taxableAnnualIncome":137710,"personalAllowance":12570}`: no written rule found, `the written rules do not settle the value`
- case 572a3a224f82 (calculateEmployerNationalInsurance:dated, from boundary) calculateEmployerNationalInsurance `{"taxYear":"2023/24","grossAnnualIncome":25012,"rateBasis":{"date":"2023-04-06"}}`: no written rule found, `the written rules do not settle the value`
- case 12fe9831e5be (calculateIncomeTax:cumulative, from team-3) calculateIncomeTax `{"taxYear":"2023/24","country":"Scotland","cumulativePaye":{"monthNumber":6,"cumulativeGrossIncome":30000,"cumulativeTaxPaid":1000}}`: no written rule found, `the written rules do not settle the value`
- case 35332e476108 (calculateIncomeTax:cumulative, from team-3) calculateIncomeTax `{"taxYear":"2025/26","personalAllowance":15700,"cumulativePaye":{"monthNumber":3,"cumulativeGrossIncome":110000,"cumulativeTaxPaid":10000}}`: no written rule found, `the written rules do not settle the value`
- case e17dfb840b9b (calculateIncomeTax:cumulative, from team-3) calculateIncomeTax `{"taxYear":"2025/26","country":"Scotland","cumulativePaye":{"monthNumber":1,"cumulativeGrossIncome":100002,"cumulativeTaxPaid":0}}`: no written rule found, `the written rules do not settle the value`
- case 683f84482242 (calculateIncomeTax:cumulative, from team-3) calculateIncomeTax `{"taxYear":"2025/26","personalAllowance":-5000,"cumulativePaye":{"monthNumber":6,"cumulativeGrossIncome":30000,"cumulativeTaxPaid":3000}}`: no written rule found, `the written rules do not settle the value`
- case 6f4ad3f2c650 (calculateEmployerNationalInsurance:dated, from boundary) calculateEmployerNationalInsurance `{"taxYear":"2023/24","grossAnnualIncome":9101,"rateBasis":{"date":"2023-04-06"}}`: no written rule found, `the written rules do not settle the value`
- case 9f52223405c6 (calculateEmployeeNationalInsurance, from team-4) calculateEmployeeNationalInsurance `{"taxYear":"2022/23","grossAnnualIncome":60000,"niCategory":"B"}`: no written rule found, `the written rules do not settle the value`
- case 444206f38f7d (calculateEmployeeNationalInsurance, from team-4) calculateEmployeeNationalInsurance `{"taxYear":"2022/23","grossAnnualIncome":30000,"payFrequency":"annual"}`: no written rule found, `the written rules do not settle the value`
- case 7c30e1518da8 (calculateEmployeeNationalInsurance, from team-4) calculateEmployeeNationalInsurance `{"taxYear":"2022/23","grossAnnualIncome":12000,"payFrequency":"monthly","rateBasis":"blended"}`: no written rule found, `the written rules do not settle the value`
- and 10 more with no written rule
- 639 boundary cases were skipped

## Numbers
- hours really running: 0.48
- restarts: 3, gaps of 55 seconds in total
- cases: 32
- repeats caught: 1
- teams moved for repeats: 0
- spend: $3.05 of $4.00
- planted bugs: 53, missed: 16
- Situations are told apart by single limits, so two cases that differ only in a combined total can count as the same.

The witnesses' agreement is a clue, not proof. All three are Claude models (claude-opus-5-6, claude-sonnet-5-6, claude-fable-5-2) and may share mistakes.
