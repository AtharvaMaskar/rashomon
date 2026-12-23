# Should the witnesses see each other's answers?

## The question

Agent Management Science reports that when agents read each other's work, pairs giving the same wrong answer rose from 11% to 33% (eight Qwen3.5-9B agents, 25 maths problems). Rashomon keeps its witnesses apart for this reason. We test whether that matters here.

This is test 3. It asks a different question from tests 1 and 2, which are in [swarm-comparison.md](swarm-comparison.md) and which our designs did not win.

## Rules, fixed before running

- **Sealed:** three witnesses answer the same case alone.
- **Shared:** each of the same three witnesses is then shown the other two's sealed answers, quotes and reasons, without model names, and answers again.
- **Two groups:** A, three Claude Haiku 5.5 witnesses on 60 cases. B, the crew's real trio (Opus 5.6, Sonnet 5.6, Fable 5.2) on 20 of the same cases.
- **Cases:** chosen by a fixed seed from functions whose official rates we hold: income tax (England and Scotland), student loans, corporation tax outside marginal relief, and the apprenticeship levy, for 2024/25 to 2026/27. Amounts are ordinary, not only at limits.
- **The correct answer** is what the tax library returns, to within half a penny. It has 792 passing tests of its own, but it could be wrong. We list every case where all of group B agree against it.

**Measures, for each group, sealed and shared:**
1. Share of cases where all three give the same wrong answer. This is the main measure, because Rashomon would believe them.
2. Share of witness pairs with the same wrong answer, as in the study.
3. Share of single answers that are correct.
4. Share of "not enough information".

**What would support keeping them apart:** measure 1 is higher when shared. If it is equal or lower, we say so. If there are hardly any wrong answers, we say the test could not tell.

A failed call is retried twice, then its case is left out of both sides and counted. Nothing is dropped or added afterwards. Spending stops at 4 dollars.
