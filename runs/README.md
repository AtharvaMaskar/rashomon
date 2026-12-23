# runs/

Records of real runs. The logs are written by the crew and never edited.

## Commands

No command takes a file path. A run is a config file `<name>.json` in the night folder, and `--run <name>` picks it. The night folder is `<project>/.night` when the crew is checked out at `<project>/.night/crew`, and `.night` in the repository otherwise. The config's fields are those of `Config` in [`src/night.ts`](../src/night.ts).

```sh
node src/connect.ts --run <name>               # prepares a run from a GitHub repository, once
node src/github.ts --check --run <name>        # what the GitHub token can read; writes nothing
node src/night.ts --run <name>
node src/watchdog.ts --run <name> [--kill-every <min>-<max>]
node src/page.ts --run <name> [--port <n>]          # shows both tests below beside the run
node src/basin-run.ts --test <1|2> --run <name>     # writes the test's folder here; code from the run's targetSrcDir
```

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

- `rehearsal-1/`: the first 30-minute rehearsal, 2026-12-23, with three deliberate kills, on older code than the long run. `log.jsonl` is the timestamped log, `spend.jsonl` what each paid call cost, `report.md` the crew's own report. That version did not count what its 7 scout calls cost, so the spending shown is slightly low.
- `rehearsal-2/`: the second rehearsal, 20 minutes, 2026-12-23, with four scout teams at once and two deliberate kills. Its case `6ad693c854bc` is filed as "no written rule" because of a fault of ours: the witnesses were not shown a section they needed. The library's answer there looks wrong; see the README.
- `swarm-comparison-4/`: test 4, our second design against a plain swarm with a message board. `messages.jsonl` holds the board. There is no spending file: see the write-up.
- `witness-comparison/`: test 3, witnesses answering alone against witnesses who read each other (see [the write-up](../docs/witness-comparison.md)).


- `basin-comparison/`: test 1, the ordinary swarm against our first design (see [the write-up](../docs/swarm-comparison.md)).
  - `suggestions.jsonl`: the raw log, one JSON line per suggested input, and one line closing each model call.
  - `summary.json`: the measures of every run and their averages, computed from the log.
  - `summary.md`: the same figures as a table.
