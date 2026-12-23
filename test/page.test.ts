import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { runInNewContext } from "node:vm";
import { createPage } from "../src/page.ts";

async function serve(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "page-"));
  const state = join(dir, "state");
  const comparison = join(dir, "comparison");
  mkdirSync(state);
  const server = createPage(state, [comparison]);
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
  return { state, comparison, port, get };
}

test("/data gives null for every missing file", async (t) => {
  const { get } = await serve(t);
  const data = JSON.parse((await get("/data")).body);
  for (const part of ["progress", "report"]) assert.equal(data[part], null, part);
  assert.deepEqual(data.tests, [{ summary: null, suggestions: null }]);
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
  assert.deepEqual(data.tests, [{ summary: null, suggestions: [{ swarm: "apart", run: 1, call: 1 }] }]);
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
async function render(data: unknown) {
  class Node {
    tag: string;
    attrs: Record<string, unknown> = {};
    children: (Node | string)[] = [];
    listeners: Record<string, (event: unknown) => void> = {};
    value = "";
    hidden = false;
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
    document: { getElementById: byId, createElement: (tag: string) => new Node(tag), activeElement: null },
    matchMedia: () => ({ matches: false }),
    location: { hash: "" },
    addEventListener: () => {},
    scrollTo: () => {},
    scrollX: 0,
    scrollY: 0,
    setTimeout: () => 0,
    clearInterval: () => {},
    fetch: async () => ({ ok: true, text: async () => JSON.stringify(data) }),
    console,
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
  const view = () => byId("swarms").text;
  assert.match(view(), /Test 1 +Test 2/);
  assert.match(view(), /Rashomon working apart found more regions than the ordinary swarm \(85\.67 against 85\), had more repeats \(11\.7% against 2\.3%\) and visited fewer functions \(1 against 2\), on average/);
  assert.match(view(), /Ordinary swarm: sharing ideas/);
  byId("test").listeners.change!({ target: { value: "1" } });
  assert.match(view(), /Rashomon's second design found fewer regions than the ordinary swarm \(80 against 90\), had the same share of repeats \(2\.0% against 2\.0%\) and visited as many functions \(15 against 15\)/);
  assert.match(view(), /Rashomon, second design/);
  assert.doesNotMatch(view(), /sharing ideas|working apart/);
});

test("the night view reads what the night writes", async () => {
  const progress = {
    startedAt: 1_000_000, endsAt: 8_200_000, updatedAt: 4_600_000, finishedAt: 4_600_000,
    counts: { checked: 2 }, spend: { totalUsd: 1.5, limitUsd: 10 },
    teams: { "team-1": { targetId: "a", angle: "money", dry: 0 } },
    coverage: [{ targetId: "a", angle: "money", tries: 3, keys: 2 }],
    events: [{ at: "2026-12-23T01:00:00.000Z", event: "next square", team: "team-1", to: { targetId: "a", angle: "time" } }],
  };
  const byId = await render({ functions: ["a"], angles: ["money"], tests: [], progress, cases: [], report: null });
  const view = byId("tonight").text;
  for (const said of ["1 h 0 min", "$1.50 of $10.00", "Checked: 2", "Team team-1: a, money", "next square, team team-1, to a time"]) {
    assert.ok(view.includes(said), said);
  }
});

test("the page puts the swarm beside the boundary rules and links a case to its team", async () => {
  const square = { targetId: "a", angle: "money", dry: 0 };
  const teams = Object.fromEntries([1, 2, 3, 4].map((n) => [`team-${n}`, square]));
  const side = (cases: number) => ({ cases, matches: 1, disagreements: 0, questions: 2 });
  const progress = { teams, bySource: { swarm: side(7), boundary: side(3) } };
  const cases = [{ id: "aaa", record: { status: "gap" }, source: { source: "swarm", team: "team-3", why: "a reason" } }];
  const byId = await render({ functions: [], angles: [], tests: [], progress, cases, report: null });
  const tonight = byId("tonight").text;
  for (const said of ["Team team-1: a", "Team team-4: a", "Swarm Boundary rules", "cases 7 3"]) {
    assert.ok(tonight.includes(said), `${said} in ${tonight}`);
  }
  assert.ok(byId("tonight").find("side-team-3"));
  assert.match(byId("cases").text, /Found by +team team-3 +: a reason/);
});

test("page.html writes no markup from text and loads nothing from outside", () => {
  const html = readFileSync(new URL("../src/page.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  for (const found of html.matchAll(/https?:\/\/[^\s"'`)]*/g)) assert.ok(found[0].startsWith("https://github.com/"), found[0]);
  assert.doesNotMatch(html, /["'(=]\/\/\w/);
});
