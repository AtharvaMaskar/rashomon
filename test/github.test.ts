import assert from "node:assert/strict";
import { test } from "node:test";
import type { Exec, ExecResult } from "../src/exec.ts";
import { findPr, mergePr, openPrOnce } from "../src/github.ts";

const repo = "me/fork";
const pr = { number: 7, state: "OPEN", url: "https://github.com/me/fork/pull/7" };
const reply = (stdout = "", code = 0): ExecResult => ({ code, stdout, stderr: "", timedOut: false });
const open = (run: Exec, more = {}) =>
  openPrOnce({ repo, allowedRepo: repo, workdir: "/work", branch: "rashomon/a", title: "t", body: "b", files: ["src/a.test.ts"], run, ...more });

function fake(answer: (line: string) => ExecResult) {
  const lines: string[] = [];
  const run: Exec = async (command, args) => {
    lines.push([command, ...args].join(" "));
    return answer(lines.at(-1)!);
  };
  return { run, lines };
}

test("an existing PR means no push and no create", async () => {
  const { run, lines } = fake(() => reply(JSON.stringify([pr])));
  assert.deepEqual(await open(run), pr);
  assert.equal(lines.length, 1);
});

test("a new PR commits only the caller's files and stays in the fork", async () => {
  let created = false;
  const { run, lines } = fake((line) => {
    if (line.startsWith("gh pr list")) return reply(JSON.stringify(created ? [pr] : []));
    if (line.startsWith("gh pr create")) created = true;
    if (line.includes("remote get-url")) return reply("https://github.com/me/fork.git\n");
    if (line.includes("--abbrev-ref")) return reply("rashomon/a\n");
    if (line.startsWith("git status")) return reply("?? src/a.test.ts\0 M src/tax.ts\0?? src/b.test.ts\0");
    return reply();
  });
  assert.deepEqual(await open(run), pr);
  assert.ok(lines.includes("git --literal-pathspecs commit -m t -- src/a.test.ts"));
  assert.ok(lines.some((line) => line.startsWith("gh pr create --repo me/fork --base main")));
  assert.ok(!lines.some((line) => line.includes("--force") || line.includes("tax.ts") || line.includes("b.test.ts")));
});

test("an origin that is another repository is never pushed to", async () => {
  const { run, lines } = fake((line) =>
    reply(line.startsWith("gh") ? "[]" : "https://github.com/upstream/fork.git\n"),
  );
  await assert.rejects(open(run), /origin/);
  assert.ok(!lines.some((line) => line.startsWith("git push")));
});

test("a wrong repo throws before any command", async () => {
  const { run, lines } = fake(() => reply());
  const wrong = { allowedRepo: repo, run };
  await assert.rejects(findPr("upstream/fork", "b", wrong));
  await assert.rejects(findPr("me/fork;x", "b", { allowedRepo: "me/fork;x", run }));
  await assert.rejects(open(run, { repo: "upstream/fork" }));
  await assert.rejects(mergePr({ repo: "upstream/fork", number: 7, headSha: "a".repeat(40), ...wrong }));
  assert.equal(lines.length, 0);
});

test("merging an already merged PR succeeds; any other failure does not", async () => {
  const merge = (state: string) => {
    const { run, lines } = fake((line) =>
      line.startsWith("gh pr merge") ? reply("", 1) : reply(JSON.stringify({ state })),
    );
    return { lines, result: mergePr({ repo, allowedRepo: repo, number: 7, headSha: "a".repeat(40), run }) };
  };
  const merged = merge("MERGED");
  await merged.result;
  assert.equal(merged.lines[0], `gh pr merge 7 --repo me/fork --squash --match-head-commit ${"a".repeat(40)}`);
  await assert.rejects(merge("OPEN").result);
});
