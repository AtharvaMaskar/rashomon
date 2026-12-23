# runs/

Records of real runs. The logs are written by the crew and never edited.

## Commands

No command takes a file path. A run is a config file `<name>.json` in the night folder, and `--run <name>` picks it. The night folder is `<project>/.night` when the crew is checked out at `<project>/.night/crew`, and `.night` in the repository otherwise. The config's fields are those of `Config` in [`src/night.ts`](../src/night.ts).

```sh
node src/connect.ts --run <name>               # prepares a run from a GitHub repository, once
node src/github.ts --check --run <name>        # what the GitHub token can read; writes nothing
node src/night.ts --run <name>
node src/report-writer.ts --run <name>             # writes a finished run's report again, into <stateDir>/report-new.md
node src/watchdog.ts --run <name> [--kill-every <min>-<max>]
node src/page.ts --run <name> [--port <n>]          # shows both tests below beside the run
node src/basin-run.ts --test <1|2> --run <name>     # writes the test's folder here; code from the run's targetSrcDir
node src/live.ts --run <name> [--minutes <n>]       # publishes the page's data while the run works
```

## The morning report

When the night ends, one agent (`claude-opus-5-6`, no tools) writes the words of `<stateDir>/report.md` from the facts alone; the program writes the facts, tables and links. The program checks the words (numbers, cases, links, banned words, lengths), asks once more if they fail, and otherwise uses its own. $0.50 of `limitUsd` is held back for this from the start. The answer is saved in `<stateDir>/writer.json`, so a restart does not pay again. While the night runs, `report.md` holds the program's short version.

`report-writer.ts` pays for a new call if the limit still has room, adds it to the spending file, and leaves `report.md` alone.

`src/live.ts` only reads the run. Every `n` minutes (default 5, at least 3) it commits `data.json` and the whole log as `log.jsonl` (left out if it breaks the rules below) to the `live-data` branch of `AtharvaMaskar/rashomon`, from its own clone in the night folder (`live-data/`), and it ends once the finished run's snapshot is pushed. It publishes nothing that holds a home folder path, an API key or a private e-mail address, and says so on the console. A copy of `src/page.html` served from any address other than this machine shows that branch, view only.

The idea of showing agents as people in a town comes from [AI Town](https://github.com/a16z-infra/ai-town) (MIT), and so do the page's map, characters and fonts: see [`src/town/CREDITS.md`](../src/town/CREDITS.md).

## Your own project

Two optional settings point the crew at another library and its rules. Give both or neither; without them it checks the HMRC library. [`examples/shop`](../examples/shop) is a small example.

`functions` lists what to check. Each entry has the fields of those in [`src/targets/hmrc.ts`](../src/targets/hmrc.ts), and `about`:

| Field | Meaning |
|---|---|
| `id` | A name of its own for this entry |
| `fn` | The function that `target.modulePath` exports |
| `signature` | Its signature, as the scouts and witnesses read it |
| `sourceFile` | Its source, relative to the target folder and inside it |
| `field` | The dotted path of the result that is compared; `""` for the whole result |
| `params` | Each input, by dotted path: `{"kind": "number", "limits": [..]}` or `{"kind": "choice", "values": [..]}`, either with `"optional": true`. Boundary cases are made from `limits` and `values`. |
| `base` | An ordinary input, using only those params |
| `about` | Words or short phrases that mark this function's rule sections |

`documents` lists the written rules, **the most important first**: where two conflict, witnesses follow the earlier one. Each is `{"name", "link"}`, a Google Docs link that anyone with the link can view, or `{"name", "file"}`, the name of a `.md` or `.txt` file in `.night/documents` (no path).

- Every document is read once, when the run starts, and saved in `<stateDir>/documents`. A restart uses that copy. To use a changed document, start with a new `stateDir`.
- A document that cannot be read stops the run before any paid call, and says why. The watchdog keeps trying, so stop it and fix the document or the settings.
- A section (from one heading to the next) belongs to a function when it holds one of its `about` phrases or its name, as whole words. A function with no such section is not run and is listed under "The rules don't say". Otherwise it gets every section if all come to under 20,000 characters, and if not, its own sections, best match first, up to 20,000.
- The report's "Rules used" list, under "The numbers", names each document, when it was fetched and its hash.

One limit: writing tests and planting bugs need jest in the target.

## Connecting a repository

For `connect.ts`, the config needs no paths:

```json
{
  "target": { "repo": "owner/name", "projectKey": "owner_name", "modulePath": "dist/index.js" },
  "commitAs": { "name": "Your Name", "email": "123+you@users.noreply.github.com" },
  "limitUsd": 10, "hours": 1, "publish": false, "seed": 1
}
```

It clones the `main` branch into `<night folder>/<name>/`, installs from the lockfile without install scripts, runs the build script in the sandbox (no network, no keys), checks that `modulePath` loads, makes the survey copy, and writes the paths, the commit and `changedFiles` back into the config. It stops if the run folder exists.

`changedFiles` are the files changed on `main` in the 24 hours before the newest commit. Functions in them are checked first.

## GitHub token

Set `RASHOMON_GITHUB_TOKEN` to use a fine-grained token for the checked repository only (permissions: see [`.env.example`](../.env.example)). Only `gh` and `git push` receive it. Without it, the computer's own GitHub login is used. `connect.ts` never uses it, so it clones public repositories, or what the computer's git can already read.

## Records

- `night-1/`: **the 6-hour run**, 2026-12-23, 3:00 PM to 9:15 PM IST, unattended, with two deliberate kills. `log.jsonl`, `spend.jsonl` and `report.md` are copied unedited, and `SHA256SUMS` holds their checksums. Times in the log are UTC, so 3:00 PM IST is 09:30. The results are in the [README](../README.md#the-6-hour-run).
- `rehearsal-3/`: the last rehearsal before it, 2026-12-23.
- `rehearsal-1/`: the first 30-minute rehearsal, 2026-12-23, with three deliberate kills, on older code than the long run. `log.jsonl` is the timestamped log, `spend.jsonl` what each paid call cost, `report.md` the crew's own report. That version did not count what its 7 scout calls cost, so the spending shown is slightly low.
- `rehearsal-2/`: the second rehearsal, 20 minutes, 2026-12-23, with four scout teams at once and two deliberate kills. Its case `6ad693c854bc` is filed as "no written rule" because of a fault of ours: the witnesses were not shown a section they needed. The library's answer there looks wrong; see the README.
- `swarm-comparison-4/`: test 4, our second design against a plain swarm with a message board. `messages.jsonl` holds the board. There is no spending file: see the write-up.
- `witness-comparison/`: test 3, witnesses answering alone against witnesses who read each other (see [the write-up](../docs/witness-comparison.md)).


- `basin-comparison/`: test 1, the ordinary swarm against our first design (see [the write-up](../docs/swarm-comparison.md)).
  - `suggestions.jsonl`: the raw log, one JSON line per suggested input, and one line closing each model call.
  - `summary.json`: the measures of every run and their averages, computed from the log.
  - `summary.md`: the same figures as a table.
