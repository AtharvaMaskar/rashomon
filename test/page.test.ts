import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { runInNewContext } from "node:vm";
import { createPage, data } from "../src/page.ts";

async function serve(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "page-"));
  const state = join(dir, "state");
  const comparison = join(dir, "comparison");
  const extra = { logFile: join(dir, "log.jsonl"), witness: join(dir, "witness") };
  const second = join(dir, "second");
  const fourth = join(dir, "fourth");
  mkdirSync(state);
  const server = createPage(state, [comparison, second, fourth], extra);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => {
    server.close();
    rmSync(dir, { recursive: true, force: true });
  });
  const { port } = server.address() as AddressInfo;
  // node:http, because fetch does not let a test set the Host header.
  const get = (path: string, host = `127.0.0.1:${port}`, method = "GET") =>
    new Promise<{ status: number; headers: IncomingHttpHeaders; body: string }>((resolve, reject) => {
      request({ host: "127.0.0.1", port, path, method, headers: { host } }, (response) => {
        let body = "";
        response.setEncoding("utf8");
        response.on("data", (chunk) => (body += chunk));
        response.on("end", () => resolve({ status: response.statusCode!, headers: response.headers, body }));
      })
        .on("error", reject)
        .end();
    });
  return { state, comparison, fourth, ...extra, port, get };
}

test("/data gives null for every missing file", async (t) => {
  const { get } = await serve(t);
  const data = JSON.parse((await get("/data")).body);
  for (const part of ["progress", "report", "witness", "restarts", "events"]) assert.equal(data[part], null, part);
  // Test 4 is not listed without its summary
  assert.deepEqual(data.tests, [1, 2].map((n) => ({ n, summary: null, suggestions: null })));
  assert.deepEqual(data.cases, []);
  assert.equal(data.functions.length, 15);
  assert.equal(data.angles.length, 4);
});

test("/data is read fresh and a half-written file gives null", async (t) => {
  const { state, comparison, get } = await serve(t);
  await get("/data");
  mkdirSync(comparison);
  for (const id of ["aaa", "bbb", "unfinished"]) mkdirSync(join(state, "cases", id), { recursive: true });
  writeFileSync(join(state, "progress.json"), '{"startedAt":1}');
  writeFileSync(join(state, "cases", "aaa", "outcome.json"), '{"status":"gap"}');
  writeFileSync(join(state, "cases", "bbb", "outcome.json"), '{"status":');
  writeFileSync(join(state, "cases", "aaa", "source.json"), '{"source":"swarm","team":"team-2"}');
  writeFileSync(join(comparison, "summary.json"), "[1]");
  writeFileSync(join(comparison, "suggestions.jsonl"), '{"swarm":"apart","run":1,"call":1,"input":{"a":1}}\n{"swarm":"ap');
  const data = JSON.parse((await get("/data")).body);
  assert.deepEqual(data.progress, { startedAt: 1 });
  assert.deepEqual(data.cases, [
    { id: "aaa", record: { status: "gap" }, source: { source: "swarm", team: "team-2" } },
    { id: "bbb", record: null, source: null },
  ]);
  assert.deepEqual(data.tests[0], { n: 1, summary: null, suggestions: [{ swarm: "apart", run: 1, call: 1 }] });
});

test("/data counts restarts in the log and reads tests 3 and 4 once they have a summary", async (t) => {
  const { logFile, witness, fourth, get } = await serve(t);
  const events = ["restarted", "started", "restarted", "watchdog: child ended", "restarted"];
  writeFileSync(logFile, `${events.map((event) => JSON.stringify({ event })).join("\n")}\n{"eve`);
  for (const folder of [witness, fourth]) {
    mkdirSync(folder);
    writeFileSync(join(folder, "summary.json"), '{"a":1}');
  }
  const data = JSON.parse((await get("/data")).body);
  assert.equal(data.restarts, 2); // the one before the latest start belongs to an earlier night
  assert.equal(data.events.length, 5);
  assert.deepEqual(data.witness, { a: 1 });
  assert.deepEqual(data.tests.map((x: { n: number }) => x.n), [1, 2, 4]);
});

test("/data reduces the log to the town's fields and /log.jsonl is the file byte for byte", async (t) => {
  const { logFile, get } = await serve(t);
  assert.equal((await get("/log.jsonl")).status, 404);
  const lines = [
    { at: "t", event: "swarm round", teams: { "team-1": { targetId: "a", angle: "money" } } },
    { at: "t", event: "next square", team: "team-1", from: { targetId: "a", angle: "money" }, to: { targetId: "b", angle: "time" } },
    { at: "t", event: "case finished", caseId: "c", status: "gap", reason: "secret words", why: "more" },
  ];
  const whole = `${lines.map((l) => JSON.stringify(l)).join("\r\n")}\n{"cut £`;
  writeFileSync(logFile, whole);
  const data = JSON.parse((await get("/data")).body);
  assert.deepEqual(data.log, [
    { at: "t", event: "swarm round", team: "team-1", function: "a", angle: "money" },
    { at: "t", event: "next square", team: "team-1", function: "b", angle: "time" },
    { at: "t", event: "case finished", caseId: "c", status: "gap" },
  ]);
  assert.equal(data.logTotal, 3);
  const file = await get("/log.jsonl");
  assert.equal(file.status, 200);
  assert.equal(file.body, whole);
});

test("/data lists a run's own functions and the case the night is on", async (t) => {
  const { state } = await serve(t);
  writeFileSync(join(state, "night.json"), '{"current":{"id":"c","targetId":"priceOrder","input":{"price":1},"attempts":0}}');
  const own = data(state, [], { functions: [{ id: "priceOrder", fn: "priceOrder" }], project: "shop" });
  assert.deepEqual(own.functions, ["priceOrder"]);
  assert.equal(own.project, "shop");
  assert.deepEqual(own.current, { id: "c", targetId: "priceOrder", input: { price: 1 }, origin: undefined });
});

test("the page allows only its own inline style and script", async (t) => {
  const { port, get } = await serve(t);
  const page = await get("/", `localhost:${port}`);
  assert.equal(page.status, 200);
  const nonce = /script-src 'nonce-([^']+)'/.exec(String(page.headers["content-security-policy"]))![1]!;
  assert.ok(page.body.includes(`<script nonce="${nonce}">`));
  assert.ok(page.body.includes(`<style nonce="${nonce}">`));
  assert.ok(!page.body.includes("__NONCE__"));
});

test("unknown paths and writes are 404, a wrong Host is refused", async (t) => {
  const { port, get } = await serve(t);
  for (const path of ["/nope", "/data/", "/page.html", "/../package.json", "/data?file=x"]) {
    assert.equal((await get(path)).status, 404, path);
  }
  assert.equal((await get("/data", undefined, "POST")).status, 404);
  for (const host of ["evil.example", `evil.example:${port}`, "127.0.0.1", `127.0.0.1:${port + 1}`]) {
    assert.equal((await get("/data", host)).status, 403, host);
  }
});

/** Runs the page's script over `data` with just enough of a DOM, and returns the views. */
async function render(data: unknown, hostname = "127.0.0.1", browser: Record<string, unknown> = {}) {
  class Node {
    tag: string;
    attrs: Record<string, unknown> = {};
    children: (Node | string)[] = [];
    listeners: Record<string, (event: unknown) => void> = {};
    value = "";
    hidden = false;
    style: Record<string, string> = {};
    constructor(tag: string) { this.tag = tag; }
    setAttribute(name: string, value: unknown) { this.attrs[name] = value; }
    addEventListener(name: string, run: (event: unknown) => void) { this.listeners[name] = run; }
    append(...children: (Node | string)[]) { this.children.push(...children); }
    replaceChildren(...children: (Node | string)[]) { this.children = children; }
    contains() { return false; }
    querySelectorAll() { return []; }
    get text(): string { return this.children.map((c) => (typeof c === "string" ? c : c.text)).join(" "); }
    find(id: string): Node | undefined {
      if (this.attrs.id === id) return this;
      for (const c of this.children) {
        const found = typeof c === "string" ? undefined : c.find(id);
        if (found) return found;
      }
      return undefined;
    }
  }
  const roots = new Map<string, Node>();
  const byId = (id: string) => {
    const inside = [...roots.values()].map((n) => n.find(id)).find(Boolean);
    return inside ?? roots.get(id) ?? roots.set(id, new Node("div")).get(id)!;
  };
  const html = readFileSync(new URL("../src/page.html", import.meta.url), "utf8");
  runInNewContext(/<script[^>]*>([\s\S]*)<\/script>/.exec(html)![1]!, {
    document: { getElementById: byId, createElement: (tag: string) => new Node(tag), createElementNS: (_: string, tag: string) => new Node(tag), activeElement: null },
    setInterval: () => 1,
    matchMedia: () => ({ matches: false }),
    location: { hash: "", hostname },
    addEventListener: () => {},
    scrollTo: () => {},
    scrollX: 0,
    scrollY: 0,
    setTimeout: () => 0,
    clearInterval: () => {},
    fetch: async () => ({ ok: true, text: async () => JSON.stringify(data) }),
    console,
    ...browser,
  });
  await new Promise((done) => setImmediate(done));
  return byId;
}

const mean = (regions: number, repeatShare: number, functions?: number) => ({ mean: { regions, repeatShare, functions }, runs: [] });
const call = (swarm: string, targetId: string) => ({ swarm, run: 1, call: 1, targetId, angle: "money", isNew: true });

test("the chooser switches tests, and each heading follows its own numbers", async () => {
  // test 1's summary holds no function count: it is counted from the calls
  const first = {
    summary: {
      swarms: {
        apart: { mean: { regions: 85.67, repeatShare: 0.117 }, runs: [{ run: 1 }] },
        together: { mean: { regions: 85, repeatShare: 0.023 }, runs: [{ run: 1 }] },
      },
    },
    suggestions: [call("apart", "a"), call("together", "a"), call("together", "b")],
  };
  const second = { summary: { swarms: { together: mean(90, 0.02, 15), guided: mean(80, 0.02, 15) } }, suggestions: [] };
  const byId = await render({ functions: [], angles: [], tests: [first, second], progress: null, cases: [], report: null });
  const view = () => byId("how").text;
  assert.match(view(), /Test 1 +Test 2/);
  assert.match(view(), /Rashomon working apart found more different situations than the ordinary swarm \(85\.67 against 85\), had more repeats \(11\.7% against 2\.3%\) and visited fewer functions \(1 against 2\), on average/);
  assert.match(view(), /Ordinary swarm: sharing ideas/);
  byId("test").listeners.change!({ target: { value: "1" } });
  assert.match(view(), /Rashomon's second design found fewer different situations than the ordinary swarm \(80 against 90\), had the same share of repeats \(2\.0% against 2\.0%\) and visited as many functions \(15 against 15\)/);
  assert.match(view(), /Rashomon, second design/);
  assert.doesNotMatch(view(), /sharing ideas|working apart/);
});

const at = (second: number) => new Date(Date.UTC(2026, 11, 23, 1, 0, second)).toISOString();

type Town = {
  dark: { at: number; onPurpose: boolean } | null;
  answersFor: string | null;
  lights: boolean[];
  envelopes: boolean[];
  parcel: { caseId: string; place: string } | null;
  letters: { caseId: string }[];
  carried: { step: string } | null;
  scouts: ({ fn: string } | null)[];
};

/** The page's own pure function, loaded from between its two marker comments. */
function townState(lines: object[], upTo = Infinity, cases: object[] = []): Town {
  const html = readFileSync(new URL("../src/page.html", import.meta.url), "utf8");
  const code = /\/\/ town state: start\n([\s\S]*)\/\/ town state: end/.exec(html)![1]!;
  // through JSON, so that the values belong to this realm
  return JSON.parse(JSON.stringify(runInNewContext(`${code}; townState`)(lines, upTo, cases)));
}

const step = (second: number, name: string, event = "step-start", caseId = "c") => ({ at: at(second), event, step: name, caseId, ok: true });
const done = (second: number, status: string) => ({ at: at(second), event: "case finished", caseId: "c", status });

test("town: lights and envelopes follow the witnesses, and no answer shows before compare", () => {
  const lines = [step(1, "witness_1"), step(2, "witness_1", "step-end"), step(3, "compare")];
  const during = townState(lines, Date.parse(at(1)));
  assert.deepEqual([during.lights[0], during.envelopes[0], during.answersFor], [true, false, null]);
  const sealed = townState(lines, Date.parse(at(2)));
  assert.deepEqual([sealed.lights[0], sealed.envelopes[0], sealed.answersFor], [false, true, null]);
  assert.equal(townState(lines).answersFor, "c");
});

test("town: a kill darkens it and a restart lights it and says what was saved", () => {
  const lines = [
    { at: at(0), event: "swarm round", team: "team-2", function: "a" },
    step(1, "gate", "step-end"),
    { at: at(2), event: "watchdog: deliberate kill (chaos)" },
    { at: at(3), event: "watchdog: child ended" },
    { at: at(9), event: "restarted", secondsSinceLast: 8 },
    { at: at(10), event: "resume", caseId: "c" },
  ];
  assert.deepEqual(townState(lines, Date.parse(at(3))).dark, { at: Date.parse(at(2)), onPurpose: true });
  const back = townState(lines);
  assert.equal(back.dark, null);
  assert.equal(back.carried!.step, "gate");
  assert.equal(back.scouts[1]!.fn, "a");
});

test("town: a merged case ends past SonarQube's check, a stopped one does not", () => {
  const steps = [step(1, "open_pr"), step(2, "gate"), step(3, "merge")];
  assert.equal(townState([...steps, done(4, "merged")]).parcel!.place, "through");
  const stopped = townState([...steps, done(4, "needs-approval")]);
  assert.equal(stopped.parcel!.place, "stopped");
  assert.equal(stopped.letters.length, 1);
  // the steps of a case that had nothing to send are passed through without a parcel
  const gap = [{ id: "c", record: { status: "gap", outcome: "no-rule" } }];
  assert.equal(townState([...steps, done(4, "gap")], Infinity, gap).parcel, null);
});

test("Live says in words what the run did", async () => {
  const input = { taxableAnnualIncome: 30000, taxYear: "2025/26" };
  const log = [step(1, "witness_1"), step(2, "witness_2")];
  const view = {
    functions: ["calculateIncomeTax", "calculateIncomeTax:cumulative"], angles: [], tests: [], cases: [], report: null,
    current: { id: "c", targetId: "calculateIncomeTax", input, origin: { source: "swarm", team: "team-2" } },
    progress: { counts: { gap: 16, merged: 1 } }, log, logTotal: 2, kills: { n: 2, recovered: 2 },
  };
  const byId = await render(view);
  const text = `${byId("stage").text} ${byId("live").text}`; // the town and its dialogue box, then the panel
  for (const said of [
    "a tax calculator", "Three witnesses are working out what the rules say about Income tax (yearly taxable income £30,000, tax year 2025/26). They can't see the code.",
    "Three witnesses answered  (now)", "17 situations checked", "1 new test added to the code", "0 fixes waiting for you", "2 deliberate shutdowns, both recovered",
  ]) {
    assert.ok(text.includes(said), `${said} in ${text}`);
  }
  assert.doesNotMatch(text, /calculateIncomeTax\b.*cumulative|boundary|\bgap\b/);

  const over = await render({ ...view, project: "shop", progress: { startedAt: 0, finishedAt: 22 * 60_000 } });
  assert.match(over("live").text, /nobody thought about in shop,/);
  assert.match(over("stage").text, /The night is over\. It ran for 22 minutes\./);
});

test("the town's pictures and fonts are served, and nothing else from its folder", async (t) => {
  const { get } = await serve(t);
  for (const name of ["map.png", "folk.png", "windmill.png", "campfire.png", "waterfall.png", "vcr_osd_mono.ttf", "upheaval_pro.ttf"]) {
    assert.equal((await get(`/town/${name}`)).status, 200, name);
  }
  for (const path of ["/town/CREDITS.md", "/town/../page.ts", "/town/%2e%2e/page.ts"]) assert.equal((await get(path)).status, 404, path);
});

test("Findings puts each case in its group, in words, with only a GitHub link", async () => {
  const found = (id: string, status: string, outcome: string, prUrl: string, answers: number[]) => ({
    id,
    record: {
      status, outcome, prUrl,
      case: { fn: "calculateClass2NationalInsurance", input: { grossAnnualProfit: 12570 }, field: "total" },
      real: { status: "value", value: { total: 0 } },
      answers: answers.map((value) => ({ status: "answer", value, quote: "<b>the rule</b>" })),
    },
    source: { source: "swarm", team: "team-2", why: "at the limit" },
  });
  const cases = [
    found("one", "needs-approval", "differs", "https://github.com/o/r/pull/1", [179.4, 179.4, 179.4]),
    found("two", "needs-approval", "differs", "javascript:alert(1)", [5, 5, 5]),
    found("ask", "question", "split", "", [1, 2, 1]),
  ];
  const byId = await render({ functions: [], angles: [], tests: [], progress: null, cases, report: null });
  const view = () => byId("findings").text;
  for (const said of ["Possible bugs (2)", "Questions (1)", "Confirmed (0)", "The rules don't say (0)", "the code gives £0, the witnesses say £179.4.", "the witnesses answered £1 and £2."]) {
    assert.ok(view().includes(said), `${said} in ${view()}`);
  }
  for (const [id, linked] of [["one", true], ["two", false]] as const) {
    byId("findings").find(`case-${id}`)!.listeners.click!({});
    assert.match(view(), /What the code gave +£0 +What each witness said.*<b>the rule<\/b>.*What happened next.*Raw data/);
    assert.equal(byId("findings").find(`pr-${id}`) !== undefined, linked);
  }
});

test("Swarm tests adds the plain design's one column and words test 3 from its numbers", async () => {
  const fourth = { n: 4, summary: { swarms: { plain: mean(80, 0.2, 9), guided: mean(90, 0.02, 15) } }, suggestions: [{ ...call("plain", "a"), angle: undefined }, { swarm: "plain", run: 1, call: 1, status: "ok" }] };
  const round = (count: number) => ({ allSameWrong: { count, of: 10 } });
  const witness = { groups: { A: { rounds: { sealed: round(1), shared: round(3) } } }, notRun: { A: 1 } };
  const byId = await render({ functions: ["a"], angles: ["money"], tests: [fourth], witness, progress: null, cases: [], report: null });
  const view = byId("how").text;
  assert.match(view, /Test 3/);
  assert.match(view, /10\.0% \(1 of 10\) sealed and 30\.0% \(3 of 10\) shared, so higher when shared, which supports keeping them apart/);
  assert.match(view, /incomplete/);
  assert.match(view, /Plain swarm: message board +What is worked out +Different situations +A +1/);
  assert.match(view, /found more different situations than the plain swarm/);
});

test("away from this machine the page reads the public data and says how old it is", async () => {
  const seen: unknown[] = [];
  const waits: number[] = [];
  let again = () => {};
  let down = false;
  const old = { functions: [], angles: [], tests: [], progress: null, cases: [], report: null, publishedAt: new Date(Date.now() - 25 * 60_000).toISOString() };
  const byId = await render(old, "atharvamaskar.github.io", {
    fetch: async (url: string, options: object) => {
      seen.push([url, { ...options }]);
      return { ok: !down, text: async () => JSON.stringify(old) };
    },
    setTimeout: (run: () => void, ms: number) => {
      again = run;
      waits.push(ms);
    },
  });
  assert.deepEqual(seen, [["https://raw.githubusercontent.com/AtharvaMaskar/rashomon/live-data/data.json", { cache: "no-store", credentials: "omit" }]]);
  assert.deepEqual(waits, [60_000]);
  const said = () => (byId("public") as unknown as { textContent: string }).textContent;
  assert.match(said(), /^Public copy, view only\. Last update .+, 25 minutes ago\. No news for 25 minutes$/);
  const report = byId("report").text;
  down = true;
  again();
  await new Promise((done) => setImmediate(done));
  assert.match((byId("stale") as unknown as { textContent: string }).textContent, /showing the last data/);
  assert.equal(byId("report").text, report);
  assert.match(said(), /25 minutes ago/);

  const done = await render({ ...old, progress: { finishedAt: 1 } }, "example.org");
  assert.match((done("public") as unknown as { textContent: string }).textContent, /ago\. The run has finished$/);
  const local = await render(old, "localhost");
  assert.equal((local("public") as unknown as { textContent?: string }).textContent, undefined);
});

test("page.html writes no markup from text and loads nothing from outside", () => {
  const html = readFileSync(new URL("../src/page.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  // the one outside address: the data of the public copy
  const liveData = "https://raw.githubusercontent.com/AtharvaMaskar/rashomon/live-data/data.json";
  const svg = "http://www.w3.org/2000/svg"; // a name the browser knows, never fetched
  for (const found of html.matchAll(/https?:\/\/[^\s"'`)]*/g)) assert.ok(found[0] === liveData || found[0] === svg || found[0].startsWith("https://github.com/"), found[0]);
  assert.doesNotMatch(html, /["'(=]\/\/\w/);
});
