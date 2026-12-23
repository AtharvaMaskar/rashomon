import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { TESTS } from "../src/basin-run.ts";
import { redacted } from "../src/night.ts";
import { COMPARISONS } from "../src/page.ts";
import { loadRun, nightDir } from "../src/runs.ts";

test("the night folder is beside the crew, or inside any other checkout", () => {
  assert.equal(nightDir("/p/.night/crew"), "/p/.night");
  assert.equal(nightDir("/p/rashomon"), "/p/rashomon/.night");
});

test("a run is one of the folder's json files, never a path", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "rashomon-runs-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  writeFileSync(join(dir, "first.json"), '{"hours":1}');
  writeFileSync(join(dir, "notes.txt"), "");
  assert.deepEqual(loadRun("first", dir), { name: "first", config: { hours: 1 } });
  for (const name of ["second", "first.json", "./first", `../${dir}/first`, "notes", undefined]) {
    assert.throws(() => loadRun(name, dir), /unknown run; known runs in .*: first$/, String(name));
  }
  assert.throws(() => loadRun("first", join(dir, "absent")), /\(none\)/);
});

test("keys are replaced in a logged message", () => {
  assert.equal(redacted("a-key and b-key and a-key", ["a-key", "b-key"]), "[key] and [key] and [key]");
  assert.equal(redacted("plain", ["", ""]), "plain");
});

test("the page shows the folders the two tests write", () => {
  assert.deepEqual(
    COMPARISONS.map((folder) => folder.split("/").at(-1)),
    [TESTS["1"]!.folder, TESTS["2"]!.folder],
  );
});
