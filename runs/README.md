# runs/

Records of real runs. The logs are written by the crew and never edited.

## Commands

No command takes a file path. A run is a config file `<name>.json` in the night folder, and `--run <name>` picks it. The night folder is `<project>/.night` when the crew is checked out at `<project>/.night/crew`, and `.night` in the repository otherwise. The config's fields are those of `Config` in [`src/night.ts`](../src/night.ts).

```sh
node src/night.ts --run <name>
node src/watchdog.ts --run <name> [--kill-every <min>-<max>]
node src/page.ts --run <name> [--port <n>]          # shows both tests below beside the run
node src/basin-run.ts --test <1|2> --run <name>     # writes the test's folder here; code from the run's targetSrcDir
```

## Records


- `basin-comparison/`: test 1, the ordinary swarm against our first design (see [the write-up](../docs/swarm-comparison.md)).
  - `suggestions.jsonl`: the raw log, one JSON line per suggested input, and one line closing each model call.
  - `summary.json`: the measures of every run and their averages, computed from the log.
  - `summary.md`: the same figures as a table.
