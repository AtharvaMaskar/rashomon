# runs/

Records of real runs. The logs are written by the crew and never edited.

- `basin-comparison/`: test 1, the ordinary swarm against our first design (see [the write-up](../docs/swarm-comparison.md)).
  - `suggestions.jsonl`: the raw log, one JSON line per suggested input, and one line closing each model call.
  - `summary.json`: the measures of every run and their averages, computed from the log.
  - `summary.md`: the same figures as a table.
