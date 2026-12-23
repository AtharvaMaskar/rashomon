# Rashomon

**Chaos Monkey breaks your servers to see if they survive. Rashomon sends a swarm to break your business rules, while you sleep.**

Our entry for the [Night Shift hackathon](https://www.wemakedevs.org/hackathons/nightshift), December 2026. Written with [Tirion](https://github.com/tirioncode/tirion), run on [Omega](https://github.com/future-agi/omega), checked by [SonarQube Cloud](https://sonarcloud.io/project/overview?id=AtharvaMaskar_rashomon).

## What it has found

In its first 30-minute rehearsal the swarm found a real bug in a published UK tax library. For someone in Scotland with no tax-free allowance:

| Yearly income | Income tax, says the library |
|---|---|
| £12,570 | £0 |
| £12,571 | £2,474.53 |

One more pound of income adds almost £2,500 of tax. A scout team suggested the case. Three witnesses, working from the official rules, each answered £2,474.33 for the first row. Tirion wrote a fix, and [the pull request](https://github.com/AtharvaMaskar/hmrc-income-tax/pull/5) waits for a person. The log is in [`runs/rehearsal-1`](runs/rehearsal-1).

A second one came from the next rehearsal. The library charges an employee in National Insurance category Z £0 on a salary of £30,000; GOV.UK's table says 2% above the threshold, which is £348.32. Our plain boundary rules raised the case, but the crew filed it under "no written rule", because a fault of ours hid the needed rule from the witnesses. We found it by reading the cases, fixed the fault and asked again: all three witnesses then agreed. That second check ran outside the published logs.

**See it:** [the Rashomon website](https://rashomon-site-production.up.railway.app). Its files are in [`site/`](site/).

## The 6-hour run

On 2026-12-23 the crew ran by itself from 3:00 PM to 9:15 PM IST, 6 hours 15 minutes, and nobody touched it. The [timestamped log](runs/night-1/log.jsonl) and its [morning report](runs/night-1/report.md) are unedited.

| Result | Cases |
|---|---|
| A new test, merged after SonarQube passed it | 85 |
| The written rules don't settle the answer | 32 |
| A possible fix, waiting for a person | 3 |
| Failed: no planted bug made the new test fail, so it was not used | 3 |
| Skipped: an earlier run had already opened its pull request | 2 |
| **Finished** | **125** |

- **Pull the plug:** our watchdog killed the crew twice at random moments, and both landed in the middle of a merge. It was back in about 5 seconds each time and carried on from the same step.
- **Budget:** it spent US$23.81 of its US$25. At 8:39 PM it had too little left to start another case safely, so it took no new ones and waited 36 minutes for the end. Earlier it also paused, about 75 minutes in all, to spread its money over the night. The log shows every pause.
- **The possible fixes:** two are the same faulty line in Scottish income tax, found from two different cases. The third is a missing 2% rate in National Insurance. AI agents found them and no tax expert has confirmed them.

## The problem

Code makes decisions that nobody made. A price becomes -50 because a 100% discount met a coupon. Nobody chose that. Nobody wrote a test for it either, because nobody thought of the case.

This happens more when AI writes the code: it fills the gaps and does not tell you.

Rashomon looks for these cases at night. In the morning it tells you what it found and asks about what it cannot settle. The name comes from the film in which several witnesses tell different stories of one event.

## How one night works

Rashomon repeats this until the hours are up:

1. **Find awkward cases.** Four scout teams search at the same time, each in a different place. Plain code adds cases at known limits, such as an income of exactly £100,000.
2. **Run the real code** on the case, in a sandbox.
3. **Ask three witnesses** what the written rules say the answer should be. Each one answers alone. They never see the code, its result or its tests. Each must quote the rule it used, or say "not enough information".
4. **Compare**, with plain code:

| The witnesses | The code | What Rashomon does |
|---|---|---|
| agree | gives the same value | Tirion writes a test. It merges itself if every check passes. |
| agree | gives another value | Tirion writes a possible fix. It **waits for a person**. |
| disagree | (any) | Saves a question for the morning. |
| one or more says "not enough information" | (any) | Lists the case as a gap in the written rules. |

If the witnesses and the code agree on an odd value, such as a negative amount, no test is written. A person is asked.

Agreement between witnesses is **a clue, not proof**. A person decides.

More detail: [how it works](docs/how-it-works.md).

## Who does what

| Who | Job | Sees the code? |
|---|---|---|
| 4 scout teams (Claude Sonnet 5.6) | Suggest up to 5 awkward inputs per call. Each call has one angle (money, time, people or order) and one chaos move, such as a size nobody planned for or two limits met at once. | Yes |
| 3 witnesses (Claude Opus 5.6, Sonnet 5.6, Fable 5.2) | Say what the written rules require | **No** |
| Tirion | Writes every test and every fix | Yes |
| Plain code, no AI | Chooses where scouts look, adds boundary cases, compares, checks tests, opens and merges pull requests, collects the report's facts and checks its wording | - |
| 1 report writer (Claude Opus 5.6) | Puts those facts into plain words. It has no tools. If its text fails the checks, plain code writes the report. | No |

There is no manager agent. Plain code passes the work along.

Omega runs the agents and runs each case as a workflow. The three witnesses are parallel steps in it.

## The research behind it

| Source | What it says | What we built from it |
|---|---|---|
| [Agent Management Science](https://agent-sciences.org/blog/ams/) | Agents that read each other can settle on the same wrong idea, an "idea basin" | Witnesses answer alone. Scouts share a list of facts (inputs already tried), not opinions. |
| | Explore in parallel, and let someone else judge | Four scout teams on a map of 60 squares; plain code compares the answers |
| [Scaling Laws for Autoresearch Agents](https://nonlinearity.net/autoresearch-scaling/) | A long chat holds an agent to its old ideas; a fresh start from saved notes frees it | Every scout call starts fresh, with the saved list |
| | Adding a central coordinator did not help | No manager agent |
| [Lachesis](https://p-b-p-b.github.io/blog/2026/lachesis-part-1/) | A clean result means something only if the check can catch a planted bug | A test must catch a planted bug before it can merge |

We also tested some of these ideas ourselves, and not all of them held up here: see [what we measured](#what-we-measured).

## What a person must decide

The morning report has these parts: **Done, Needs your approval, Needs your answer, Went wrong, Not checked, Numbers.** You must:

- approve or reject each possible fix. Rashomon never merges one;
- answer the questions where the witnesses disagreed. The report shows at most five and counts the rest;
- look at matching results that are odd, and at pull requests that did not pass a check;
- decide whether to write down a missing rule.

## How it stays safe

- **The code under test is boxed in.** When Rashomon runs a function, macOS's sandbox gives it no network, no environment variables, no way to write files or start programs, and no access to your home folder apart from what it needs to run. Tests that Tirion wrote also run without network or access to the rest of your home folder.
- **Keys are kept back.** Rashomon removes the Claude, SonarQube and GitHub keys from its environment before it starts any other program.
- **A test must earn its merge.** It must pass on the real code and fail when we plant a bug that changes this case's result. SonarQube must pass the exact commit. The project's own checks must pass; if none run, its whole test suite must pass here. The pull request must add that one test file and nothing else.
- **Fixes wait for a person.** Before a fix is offered, its test must fail on the old code, pass on the new code, and the whole test suite must still pass.
- **The crew works to a budget.** We gave our 6-hour run US$25. Plain code enforces it, not a prompt:
  - Every paid call, by Claude or Tirion, is written to a spending file, so the total survives a kill and restart.
  - No new case starts unless at least US$1 is left, plus 50 cents kept for the morning report.
  - The money is spread over the night. When the crew gets ahead of that pace, it does free work: it plants bugs and records which ones your existing tests miss, and scouts are shown those. When that is done too, it waits, and the log says `idle: waiting for budget`.
- **One repository only.** Rashomon refuses to push or merge anywhere except the repository in the settings.

The [limits](#known-limits) below say where these protections stop.

## Pull the plug

Kill it at any moment and start it again with the same command. It continues from the last saved step.

- Each finished step is saved to its own file before the next one starts. Finished steps are not repeated.
- Work cut off in the middle is done again. A model call cut off by the kill may be paid for twice.
- One case has one branch and one pull request. Rashomon looks for an existing pull request before it opens one.
- The watchdog starts the night again about 5 seconds after a crash.

Our tests kill a real process while the witnesses answer, while Tirion's step runs, and just after a pull request opens. In those tests the witnesses, Tirion and GitHub are replaced by stand-ins.

## Set it up

You need a **Mac** (the sandbox is macOS only), Node 22.18 or later, git, the [GitHub CLI](https://cli.github.com), Tirion with a model connected, a Claude API key, and a SonarQube Cloud token.

The example checks [our fork](https://github.com/AtharvaMaskar/hmrc-income-tax) of a UK tax library. To let Rashomon open pull requests, use a fork of your own and import it into SonarQube Cloud.

**1. Get Rashomon**

```sh
git clone https://github.com/AtharvaMaskar/rashomon
cd rashomon
npm ci
cp .env.example .env      # then fill in the two keys
gh auth login
gh auth setup-git
```

**2. Get the library, and a second copy for planted bugs**

```sh
mkdir -p .night/logs
git clone https://github.com/<you>/hmrc-income-tax .night/target
cd .night/target
git checkout 113b7e09b2aaf0cae80d96188942091dcab5093c
yarn install --frozen-lockfile
yarn build
git config user.name "<you>"
git config user.email "<your GitHub noreply address>"
cd ../..
cp -R .night/target .night/survey
```

Rashomon refuses to publish unless that address ends in `@users.noreply.github.com`, so your private address stays private.

**3. Write the settings** in `.night/my-night.json`:

```json
{
  "target": {
    "repo": "<you>/hmrc-income-tax",
    "projectKey": "<your SonarQube project key>",
    "dir": ".night/target",
    "modulePath": "lib/index.js",
    "commit": "113b7e09b2aaf0cae80d96188942091dcab5093c"
  },
  "stateDir": ".night/my-night/state",
  "logFile": ".night/logs/my-night.jsonl",
  "spendFile": ".night/logs/my-night-spend.jsonl",
  "limitUsd": 5,
  "hours": 1,
  "publish": false,
  "targetSrcDir": ".night/target",
  "surveyDir": ".night/survey",
  "seed": 1
}
```

| Field | Meaning |
|---|---|
| `target.repo` | The GitHub repository that gets pull requests, as `owner/name` |
| `target.projectKey` | That repository's SonarQube Cloud project |
| `target.dir` | Your built copy of the library |
| `target.modulePath` | The built file to load, inside `target.dir` |
| `target.commit` | The full 40-character commit to check |
| `stateDir` | Where progress and the report are saved |
| `logFile` | The log: one JSON line per event, only ever added to. Its folder must exist. |
| `spendFile` | What each paid call cost. Its folder must exist. |
| `limitUsd` | The spending limit in US dollars |
| `hours` | How long the night lasts, by the clock. Time spent stopped counts too. |
| `publish` | `false`: check cases, but write no tests or fixes and open no pull requests. Start with this. |
| `targetSrcDir` | The folder that holds the library's `src`, which the scouts read |
| `surveyDir` | The second copy, used only for planted bugs. It must not be `target.dir`. |
| `seed` | A whole number that sets the order of boundary cases |

**To check a library of your own,** also give `functions` (what to call, and its inputs) and `documents` (your written rules, each a `file` or a shared `link`, such as a Google Doc that anyone with the link can read). There is an example in [`examples/shop`](examples/shop). `node src/connect.ts --run <name>` then clones the repository and fills in the paths and the commit.

Paths are relative to the folder where you run the command. Git ignores the `.night` folder, which holds your settings and working files.

**4. Run it**

```sh
caffeinate -i node --env-file=.env src/watchdog.ts --run my-night
```

`caffeinate -i` is part of macOS and stops the Mac falling asleep while idle. Keep the lid open.

In another terminal, open the page at <http://127.0.0.1:4173>:

```sh
node src/page.ts --run my-night
```

The page shows the crew as a small town: scouts walk to the part of the code they are testing, witnesses think in separate mills, and Tirion carries each test to SonarQube's gate. Tabs hold the findings, the report and the log. The page runs only on your own computer. The report is also saved as `report.md` in `stateDir` when the night ends.

To test recovery, let the watchdog kill the night at random moments, here every 5 to 15 minutes:

```sh
node --env-file=.env src/watchdog.ts --run my-night --kill-every 5-15
```

Check Rashomon itself with `npm run check` and `npm test`.

## What we measured

**Our swarm designs did not beat an ordinary swarm that had the same map and shared list. They did beat a plain swarm that had only a message board.** We expected scout teams that work apart to beat an ordinary swarm, where agents share everything and choose where to look. We wrote the rules before each test and published the raw data.

| Average of 3 runs | Test 1: ordinary | Test 1: ours | Test 2: ordinary | Test 2: ours, new design |
|---|---|---|---|---|
| Different situations reached (more is better) | 85 | 85.67 | **90.33** | 83.67 |
| Repeated suggestions (less is better) | **2.3%** | 11.7% | **1.8%** | 2.7% |

- **Test 1:** a tie on the main measure. The ordinary swarm did better on the other three.
- **Test 2:** by the rule we set beforehand, our new design did not win. It did visit all 15 entries of the library in every run; the ordinary swarm visited 13.
- **Test 3:** should witnesses see each other's answers? It made no difference to shared mistakes. Three small models gave the same wrong answer in 16.7% of cases, alone or not. The three models we use answered 54 of 54 correctly when alone, on ordinary amounts, so for them the test could not tell.
- **Test 4:** our design against a plain swarm with only a message board. We chose this opponent after losing twice, and it gets less help than the first one. Ours did better on the rule we set beforehand: 3.5% repeats against 18.6%, 83.67 situations against 75.67, and 15 functions visited against 11.33.

The night still uses the design from test 2. Before that test we said we would change only if the ordinary swarm reached at least 10% more situations. It reached 8% more. We also want every part of the library visited. The tests used three teams; the night uses four, all calling at once. We have not compared that version.

Three runs are a demonstration, not statistical proof. Full write-ups: [swarms](docs/swarm-comparison.md), [witnesses](docs/witness-comparison.md). Raw data: [`runs/`](runs/).

## Known limits

- **The witnesses can be wrong together.** All three are Claude models and may share mistakes.
- **Bad rules give bad answers.** Witnesses know only the rules they are given. One source is the library's own README, which may contain the same mistake as its code.
- **It has only run a whole night on one library.** For that one, the functions, their limits and the rules are listed by hand in [`src/targets/hmrc.ts`](src/targets/hmrc.ts) and [`src/rule-library.ts`](src/rule-library.ts). Another library needs its own list of functions and its own rule documents in the settings. We have tried that only on a small example shop. Notion and Jira are not connected.
- **Only calculation code.** It does not check code that uses a database, a network or another service.
- **It runs on macOS only.**
- **The sandbox hides your home folder, not the whole disk.** Files elsewhere stay readable, but nothing can be sent out.
- **The free planted-bug work has a weaker sandbox.** It runs the library's own tests with the network blocked, but those tests can read and write your files. Use a library you trust.
- **Tirion runs outside our sandbox**, under its own workspace setting. Afterwards we reject its work if it changed any file it was not asked to change.
- **The spending limit is not exact.** No new paid case starts within $1 of the limit, but a case already started may finish above it. A call cut off by a kill may be missing from the total. Costs come from prices written in the code and from Tirion's own estimate. Set a limit in your Claude account too.
- **"Already seen" is approximate.** Situations are told apart by single limits, so two cases that differ only in a combined total can count as one.

## Tools and AI we used

- **Tirion 0.6.0** (with Claude Sonnet 5.6) wrote most of the program and its tests, from our specs. During the night, it also writes every test and fix.
- **Omega 1.9.0** (`@future-agi/omega-core`) runs the scouts, the witnesses and each case's workflow.
- **SonarQube Cloud** checks this repository and every pull request the crew opens.
- **Claude Code** did the research and planning, wrote the specs, reviewed the code, joined the separately built parts, wrote the page's town and pixel design, made small fixes, wrote the documentation, and made the demo video. Most commit messages say which of the two wrote the change.

## Credits and licences

- Rashomon: [MIT](LICENSE).
- [Omega](https://github.com/future-agi/omega) (Apache-2.0): the case workflow is adapted from cookbook recipe 39, crash-safe workflow, and the scout from recipe 07, structured extraction. Each file names its source.
- [SavingTool/hmrc-income-tax](https://github.com/SavingTool/hmrc-income-tax) (MIT), copyright its authors: the library we check. Its README is among our rules.
- [AI Town](https://github.com/a16z-infra/ai-town) (MIT, copyright a16z-infra): the page's map, characters, windmills and fonts. Its own sources are named in [`src/town/CREDITS.md`](src/town/CREDITS.md).
- GOV.UK pages in [`rules/hmrc`](rules/hmrc/SOURCES.md): contains public sector information licensed under the [Open Government Licence v3.0](https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/).
- Ideas only, no code copied: [Agent Management Science](https://agent-sciences.org/blog/ams/) (agents that settle too early on one idea), [Scaling Laws for Autoresearch Agents](https://nonlinearity.net/autoresearch-scaling/) and [Lachesis](https://p-b-p-b.github.io/blog/2026/lachesis-part-1/) (a clean test means something only if it can catch a planted bug).

Rashomon is not connected with HMRC, GOV.UK or Netflix, whose Chaos Monkey gave us the comparison. Its output is not tax advice.
