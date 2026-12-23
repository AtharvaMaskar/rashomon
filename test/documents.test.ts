import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { loadDocuments, type CustomFn } from "../src/documents.ts";
import { parseConfig, readLog, runNight, type NightDeps } from "../src/night.ts";
import { rulesFor } from "../src/rule-library.ts";
import { HMRC } from "../src/targets/hmrc.ts";
import { newSurvey } from "../src/survey.ts";
import type { WitnessRequest } from "../src/types.ts";
import { buildPrompt } from "../src/witness.ts";
import { finished, makeConfig } from "./fixtures/night.ts";

const link = "https://docs.google.com/document/d/1AbCdEfGhIjKlMnOpQrStUvWx/edit";
const fn = (id: string, about: string[]): CustomFn => ({
  id,
  fn: id,
  signature: `${id}(input: { income: number }): number`,
  sourceFile: "src/tax.ts",
  field: "",
  params: { income: { kind: "number", limits: [100] } },
  base: { income: 50 },
  about,
});

function setup(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), "rashomon-documents-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const documentsDir = join(root, "documents");
  mkdirSync(documentsDir);
  const write = (name: string, text: string) => writeFileSync(join(documentsDir, name), text);
  return { root, documentsDir, write, stateDir: join(root, "state") };
}

const google = (markdown: string) => {
  const asked: string[] = [];
  const fetch = (async (url: string) => {
    asked.push(url);
    return new Response(markdown, { headers: { "content-type": "text/markdown" } });
  }) as typeof globalThis.fetch;
  return { asked, fetch };
};

test("the example's settings are accepted", () => {
  const file = join(import.meta.dirname, "../examples/shop/settings.example.json");
  assert.doesNotThrow(() => parseConfig(JSON.parse(readFileSync(file, "utf8"))));
});

test("settings errors name the entry and the field", (t) => {
  const { root } = setup(t);
  const good = fn("a", ["tax"]);
  const docs = [{ name: "Rules", file: "rules.md" }];
  const bad: [object, RegExp][] = [
    [{ functions: [good] }, /given together/],
    [{ documents: docs }, /given together/],
    [{ functions: [], documents: docs }, /functions must be/],
    [{ functions: [good, good], documents: docs }, /functions\[1\] \(a\): id is used twice/],
    [{ functions: [{ ...good, fn: "a b" }], documents: docs }, /\(a\): fn /],
    [{ functions: [{ ...good, signature: "" }], documents: docs }, /signature/],
    [{ functions: [{ ...good, sourceFile: "src/../../x.ts" }], documents: docs }, /sourceFile/],
    [{ functions: [{ ...good, sourceFile: "/etc/passwd" }], documents: docs }, /sourceFile/],
    [{ functions: [{ ...good, field: 1 }], documents: docs }, /field/],
    [{ functions: [{ ...good, params: { income: { kind: "text" } } }], documents: docs }, /params\.income\.kind/],
    [{ functions: [{ ...good, params: { income: { kind: "number", limits: ["1"] } } }], documents: docs }, /limits/],
    [{ functions: [{ ...good, params: { income: { kind: "choice", values: [] } } }], documents: docs }, /values/],
    [{ functions: [{ ...good, base: { income: 1, extra: 2 } }], documents: docs }, /base .*extra/],
    [{ functions: [{ ...good, about: [] }], documents: docs }, /about/],
    [{ functions: [{ ...good, abuot: [] }], documents: docs }, /unknown field abuot/],
    [{ functions: [good], documents: [{ name: "Rules" }] }, /documents\[0\] \(Rules\): give either/],
    [{ functions: [good], documents: [{ name: "Rules", file: "../x.md" }] }, /file must be/],
    [{ functions: [good], documents: [{ name: "Rules", file: "x.pdf" }] }, /file must be/],
    [{ functions: [good], documents: [{ name: "a\nb", file: "x.md" }] }, /name/],
  ];
  for (const [more, error] of bad) assert.throws(() => parseConfig({ ...makeConfig(root), ...more }), error);
  assert.doesNotThrow(() => parseConfig({ ...makeConfig(root), functions: [good], documents: docs }));
});

test("documents are saved once, with a header, and reused after a restart", async (t) => {
  const { write, documentsDir, stateDir } = setup(t);
  write("local.txt", "Tax is 10%.\n");
  const { asked, fetch } = google("# Tax\n\nTax is 20%.\n");
  const settings = [{ name: "Main rules", link }, { name: "Notes", file: "local.txt" }];
  const first = await loadDocuments(settings, { stateDir, restarted: false, documentsDir, fetch });
  assert.deepEqual(readdirSync(join(stateDir, "documents")).sort(), ["1-Main-rules.md", "2-Notes.md"]);
  const saved = readFileSync(join(stateDir, "documents/1-Main-rules.md"), "utf8");
  assert.match(saved, /^name: Main rules\nlink: https:\S+\nfetched: \S+\nsha256: [0-9a-f]{64}\n---\n# Tax/);

  write("local.txt", "Tax is 99%.\n");
  const again = await loadDocuments(settings, { stateDir, restarted: true, documentsDir, fetch });
  assert.equal(asked.length, 1);
  assert.deepEqual(again.used, first.used);
  assert.deepEqual(again.sectionsFor(fn("f", ["tax"])), first.sectionsFor(fn("f", ["tax"])));

  writeFileSync(join(stateDir, "documents/2-Notes.md"), "changed");
  await assert.rejects(loadDocuments(settings, { stateDir, restarted: true, documentsDir, fetch }), /"Notes".*changed/);
  assert.equal(asked.length, 1);
});

test("a document that cannot be read says its name and why", async (t) => {
  const { write, documentsDir, stateDir } = setup(t);
  write("empty.md", " \n");
  write("big.md", "x".repeat(2 * 1024 * 1024 + 1));
  const load = (setting: { name: string; link?: string; file?: string }) =>
    loadDocuments([setting], { stateDir, restarted: false, documentsDir });
  await assert.rejects(load({ name: "A", link: "https://example.com/x" }), /"A": Not a Google Docs link/);
  await assert.rejects(load({ name: "B", file: "empty.md" }), /"B": the document is empty/);
  await assert.rejects(load({ name: "C", file: "big.md" }), /"C": .*larger than 2 MB/);
  await assert.rejects(load({ name: "D", file: "none.md" }), /"D": there is no file none\.md/);
});

test("sections are chosen by whole words, best match first, and given by document priority", async (t) => {
  const { write, documentsDir, stateDir } = setup(t);
  const filler = (n: number) => "x".repeat(n);
  write("a.md", `Intro.\n\n# Fees\n\nA LATE fee applies.\n\n# Relates\n\nOnly relates.\n`);
  write("b.txt", "A late late fee, with no headings.");
  const settings = [{ name: "A", file: "a.md" }, { name: "B", file: "b.txt" }];
  const small = await loadDocuments(settings, { stateDir, restarted: false, documentsDir });
  // all fit: every section, word for word
  const all = small.sectionsFor(fn("f", ["late"]));
  assert.deepEqual(all.map((e) => e.heading), ["A", "Fees", "Relates", "B"]);
  assert.equal(all[1]!.text, "# Fees\n\nA LATE fee applies.");
  assert.equal(all[0]!.source, "A, a.md");
  assert.deepEqual(small.sectionsFor(fn("g", ["lat"])), []);
  // the function's own name counts too
  assert.equal(small.sectionsFor(fn("relates", ["nothing"])).length, 4);

  write("a.md", `# One\n\nlate ${filler(11_000)}\n\n# Two\n\nlate late late ${filler(11_000)}\n\n# Other\n\nno\n`);
  const leftOut: [string, number][] = [];
  const big = await loadDocuments(settings, {
    stateDir,
    restarted: false,
    documentsDir,
    onLeftOut: (id, n) => leftOut.push([id, n]),
  });
  assert.deepEqual(big.sectionsFor(fn("f", ["late"])).map((e) => e.heading), ["Two", "B"]);
  big.sectionsFor(fn("f", ["late"]));
  assert.deepEqual(leftOut, [["f", 1]]);
});

test("only ranked excerpts add the priority sentence, and the HMRC request is unchanged", () => {
  const t = HMRC[0]!;
  const request: WitnessRequest = { fn: t.fn, signature: t.signature, input: t.base, field: "", excerpts: rulesFor(t, t.base) };
  const before = [
    `Function: ${t.fn}`,
    `Signature: ${t.signature}`,
    `Input (JSON): ${JSON.stringify(t.base)}`,
    "Field asked for: the whole result",
    "Excerpts:",
    ...request.excerpts.map((e, i) => `[${i + 1}] ${e.source}, "${e.heading}"\n${e.text}`),
  ].join("\n\n");
  assert.equal(buildPrompt(request), before);
  const ranked = { ...request, excerpts: request.excerpts.map((e) => ({ ...e, ranked: true })) };
  const sentence = "If two excerpts conflict, the one with the lower number wins.\n\n";
  assert.equal(buildPrompt(ranked), before.replace("Excerpts:", `${sentence}Excerpts:`));
});

test("a private link stops the run before a paid call", async (t) => {
  const { root } = setup(t);
  let paid = 0;
  const config = makeConfig(root, { functions: [fn("a", ["tax"])], documents: [{ name: "Secret", link }] });
  const fetch = (async () =>
    new Response(null, { status: 307, headers: { location: "https://accounts.google.com/x" } })) as typeof globalThis.fetch;
  const deps: Partial<NightDeps> = {
    fetch,
    scout: async () => (paid++, []),
    runCase: async (args) => (paid++, finished(args)),
  };
  await assert.rejects(runNight(config, deps), /document "Secret": This document is not shared/);
  assert.equal(paid, 0);
});

test("a night with its own documents runs only functions with rules and reports the documents", async (t) => {
  const { root, write, documentsDir } = setup(t);
  write("rules.md", "# Tax\n\nTax is 10% of income.\n");
  const config = makeConfig(root, {
    functions: [fn("taxed", ["tax"]), fn("unknown", ["parking"])],
    documents: [{ name: "Rules", file: "rules.md" }],
  });
  const clock = { at: 1_000_000 };
  const given: string[] = [];
  const deps: Partial<NightDeps> = {
    documentsDir,
    now: () => clock.at,
    sleep: async (ms) => void (clock.at += ms),
    online: async () => true,
    scout: async () => [],
    surveyStep: async () => ({ ...newSurvey(), done: true }),
    runCase: async (args) => {
      clock.at += 10 * 60_000;
      given.push(`${args.fn.fn} ${args.rules!.map((e) => e.source)}`);
      return finished(args);
    },
  };
  const state = await runNight(config, deps);
  assert.ok(given.length > 0);
  assert.ok(given.every((g) => g === "taxed Rules, rules.md"));
  assert.deepEqual(state.noRules, ["unknown"]);
  const report = readFileSync(join(root, "state/report.md"), "utf8");
  assert.match(report, /## The rules don't say\n(.*\n)*- `unknown`: no rules found in the documents/);
  assert.match(report, /Rules used:\n\n- `Rules`: `rules\.md`, fetched \S+, sha256 [0-9a-f]{12}\n/);
  assert.equal(readLog(config.logFile).filter((e) => e.event === "no rules held").length, 0);

  // nothing to check at all: the run ends without a call, and says so
  const none = await runNight(
    { ...config, stateDir: join(root, "none"), functions: [fn("unknown", ["parking"])] },
    deps,
  );
  assert.equal(none.results.length, 0);
});
