# How it works

A night is a loop. It picks a case, takes the case through twelve steps, saves the result, and picks the next.

```mermaid
flowchart TD
    S["4 scout teams, at the same time"] --> Q["Waiting cases"]
    B["Boundary rules, no AI"] --> R
    Q --> R["Run the real code in a sandbox"]
    R --> E["Pick the written rules"]
    E --> W1["Witness 1"]
    E --> W2["Witness 2"]
    E --> W3["Witness 3"]
    W1 --> C{"Compare, no AI"}
    W2 --> C
    W3 --> C
    C -- "agree, code matches" --> T["Tirion writes a test"]
    C -- "agree, code differs" --> F["Tirion writes a possible fix and a test"]
    C -- "disagree" --> A["Question for the morning"]
    C -- "not enough information" --> G["Gap in the rules"]
    T --> P["Check the test with a planted bug"]
    P --> O["Pull request, then SonarQube and CI"]
    O -- "all pass" --> M["Merge"]
    F --> PF["Test fails on the old code, whole suite passes on the new"]
    PF --> OF["Pull request, then SonarQube"]
    OF --> H["A person decides"]
```

If a check fails, nothing is merged. The case goes to the report with the reason.

## Where the swarm looks

The library has 12 functions that we check, called in 15 ways. We look at each from four angles:

- **money:** odd combinations of amounts;
- **time:** tax years and rates that change part-way;
- **people:** country, category and circumstances;
- **order:** what was already paid, or what happened before.

That makes a map of 60 squares.

**A round.** Four scout teams are called at the same time, each on its own square. A scout sees the function's code, its written rules, the latest 150 inputs suggested by all teams, and planted bugs that the existing tests missed. Each call also gets one **chaos move**: extreme sizes, two limits at once, values that contradict each other, values left out, or one step either side of an edge. It suggests up to five inputs, each with a reason. Plain code drops any input that does not fit the function, or that no written rule covers.

**New or repeat.** Plain code describes each input by where it falls: below, at or above each known limit, whole pennies or not, and which options it uses. An input that falls in the same place as an earlier one is a repeat, and is not run.

**Moving on.** After each successful call, plain code sends the team to the least explored square that no other team holds. Scouts do not choose, so they cannot all gather in one place. Our tests of this idea are in [swarm-comparison.md](swarm-comparison.md). It did not beat an ordinary swarm.

**Order of work.** Cases from the four teams are taken in turns. Plain code first runs the real function on each waiting input, which is free, and moves results that look suspicious to the front. After every four swarm cases comes one boundary case. When no swarm cases wait, a new round starts. So about four in five cases come from the swarm while it keeps finding new ones. Each case records whether it came from the swarm or the boundary rules, and which team, angle and reason. The report compares the two.

## The steps of a case

A case is named by a hash of the library's commit, the function, the input and the part of the result we compare. The same case always gets the same name.

Each step saves its result to its own file in the case's folder (`stateDir/cases/<case>/`). Omega also saves a checkpoint, which says where to continue.

| Step | What it does | What is saved | If it is killed here |
|---|---|---|---|
| `run_target` | Runs the real function in the sandbox, for at most 5 seconds | The value, the error or "timeout" | Runs again |
| `excerpts` | Picks the written rules for this function, year and country. Removes any excerpt that contains this same case as a worked example. | The excerpts, word for word | Picks them again |
| `witness_1`, `witness_2`, `witness_3` | Each asks one model, all at the same time | The exact question, and the answer with its quote | Saved answers are kept. Only the others are asked again, and those calls may be paid for twice. |
| `compare` | Decides: match, differs, disagree or no rule. Marks odd results. | The outcome | Compares again |
| `write_test` | Makes a fresh copy of the library. Tirion writes one test, or a fix and a test. | A fingerprint of each changed file; for a fix, the new source | The old Tirion process is stopped and a fresh copy is made. After five interruptions the case gives up. |
| `prove_test` | Shows that the test can fail (see below) | Pass or fail, and which planted bug it caught | A planted bug left behind is removed, and the step runs again |
| `open_pr` | Commits, pushes and opens the pull request | Its number, address and commit | An existing pull request for the case is used, so there is no second one |
| `gate` | Waits for SonarQube's answer on that exact commit | OK, ERROR or no answer | Asks again |
| `merge` | Waits for CI, checks the pull request again, merges | Merged, or why not | If it is already merged, nothing more is done |
| `record` | Writes the case's result | `outcome.json` | Written again from the saved steps |

A case that the comparison ends early still passes through the later steps, which only note that they were skipped.

A file is written under a temporary name and then renamed. A kill during writing leaves the old file whole.

### What counts as an answer

A witness must give the number of the excerpt it used and copy the words exactly. Plain code checks that those words are in one of the excerpts it was given. If they are not, the witness is asked once more. If the words are still not there, the answer becomes "not enough information".

All three must agree. Two numbers agree when they are less than half a penny apart. If any witness lacks information, the case is a gap, even if the other two agree.

### What a test must show

**A test for matching code** must pass on the real code. Then plain code plants small bugs one at a time, such as `>` instead of `>=`. It uses only bugs that change this case's result. The test must fail on one of them.

**A fix** needs three things: its test fails on the old code, the test passes on the new code, and the library's whole test suite passes on the new code. The pull request then waits. No path in the code merges a fix.

In both cases the changed files must still have the same fingerprints after the tests ran. This stops a test that rewrites itself.

## When the whole night is killed

The watchdog runs the night as a separate process. If the night ends for any reason except success, the watchdog waits 5 seconds and starts it again. After five quick crashes in a row it waits 5 minutes.

If the watchdog is killed too, run the same command again.

A Tirion or test process that was already running may live on after a kill. When its case starts again, Rashomon stops it first.

| Killed during | What happens |
|---|---|
| A case | The same case continues from its last saved step. |
| A scout round | The whole round runs again, because its results are saved together. No suggestion is added twice. |
| The planted-bug survey | The original file is put back first. |
| A long wait | The night checks the clock and the money, then continues. |

- A case that stops the night six times without finishing is marked as failed, so one bad case cannot block the night. A case with ordinary errors is tried three times.
- Spending is saved call by call, so the limit still holds after a restart.
- The night's end is fixed when it first starts. Time spent stopped is not added back. A case in progress at the end is finished first. The report shows the hours really running, the number of restarts and the length of the gaps.

## Money and pace

Before each new paid case, two things must be true: at least $1 is left, and spending is less than $2 ahead of an even pace over the night. A scout round also needs $0.40 to fit inside that pace.

If not, the night does free work: it plants bugs in the second copy of the library and records which ones the existing tests miss. When that is finished, it waits for the pace to catch up and logs that it is idle.

## What is written down

- **The log:** one JSON line per event, with the time. Lines are only added.
- **The spending file:** one line per paid call.
- **The report:** plain code collects the facts from the saved files and the log. One Claude model with no tools puts them into plain words, and plain code checks its text. The tables and links always come from plain code.
- **The page:** reads those files and cannot change them.
