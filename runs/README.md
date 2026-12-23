# runs/

Records of real runs. The logs are written by the crew and never edited.

## Commands

No command takes a file path. A run is a config file `<name>.json` in the night folder, and `--run <name>` picks it. The night folder is `<project>/.night` when the crew is checked out at `<project>/.night/crew`, and `.night` in the repository otherwise. The config's fields are those of `Config` in [`src/night.ts`](../src/night.ts).

```sh
node src/night.ts --run <name>
node src/watchdog.ts --run <name> [--kill-every <min>-<max>]
node src/page.ts --run <name> [--port <n>]          # shows both tests below beside the run
node src/basin-run.ts --test <1|2> --run <name>     # writes the test's folder here; code from the run's targetSrcDir
node src/live.ts --run <name> [--minutes <n>]       # publishes the page's data while the run works
```

`src/live.ts` only reads the run. Every `n` minutes (default 5, at least 3) it commits `data.json` to the `live-data` branch of `AtharvaMaskar/rashomon`, from its own clone in the night folder (`live-data/`), and it ends once the finished run's snapshot is pushed. It publishes nothing that holds a home folder path, an API key or a private e-mail address, and says so on the console. A copy of `src/page.html` served from any address other than this machine shows that branch, view only.

## Records

- `rehearsal-1/`: the first 30-minute rehearsal, 2026-12-23, with three deliberate kills, on older code than the long run. `log.jsonl` is the timestamped log, `spend.jsonl` what each paid call cost, `report.md` the crew's own report. That version did not count what its 7 scout calls cost, so the spending shown is slightly low.
- `rehearsal-2/`: the second rehearsal, 20 minutes, 2026-12-23, with four scout teams at once and two deliberate kills. Its case `6ad693c854bc` is filed as "no written rule" because of a fault of ours: the witnesses were not shown a section they needed. The library's answer there looks wrong; see the README.
- `swarm-comparison-4/`: test 4, our second design against a plain swarm with a message board. `messages.jsonl` holds the board. There is no spending file: see the write-up.
- `witness-comparison/`: test 3, witnesses answering alone against witnesses who read each other (see [the write-up](../docs/witness-comparison.md)).


- `basin-comparison/`: test 1, the ordinary swarm against our first design (see [the write-up](../docs/swarm-comparison.md)).
  - `suggestions.jsonl`: the raw log, one JSON line per suggested input, and one line closing each model call.
  - `summary.json`: the measures of every run and their averages, computed from the log.
  - `summary.md`: the same figures as a table.
