import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { request, type IncomingHttpHeaders } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { createPage } from "../src/page.ts";

async function serve(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), "page-"));
  const state = join(dir, "state");
  const comparison = join(dir, "comparison");
  mkdirSync(state);
  const server = createPage(state, comparison);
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
  for (const part of ["night", "progress", "report", "summary", "suggestions"]) assert.equal(data[part], null, part);
  assert.deepEqual(data.cases, []);
  assert.equal(data.functions.length, 15);
  assert.equal(data.angles.length, 4);
});

test("/data is read fresh and a half-written file gives null", async (t) => {
  const { state, comparison, get } = await serve(t);
  await get("/data");
  mkdirSync(comparison);
  mkdirSync(join(state, "aaa"));
  mkdirSync(join(state, "bbb"));
  mkdirSync(join(state, "unfinished"));
  writeFileSync(join(state, "night.json"), '{"startedAt":');
  writeFileSync(join(state, "progress.json"), '{"spend":1}');
  writeFileSync(join(state, "aaa", "outcome.json"), '{"status":"gap"}');
  writeFileSync(join(state, "bbb", "outcome.json"), '{"status":');
  writeFileSync(join(comparison, "summary.json"), "[1]");
  writeFileSync(join(comparison, "suggestions.jsonl"), '{"swarm":"apart","run":1,"call":1,"input":{"a":1}}\n{"swarm":"ap');
  const data = JSON.parse((await get("/data")).body);
  assert.equal(data.night, null);
  assert.equal(data.summary, null);
  assert.deepEqual(data.progress, { spend: 1 });
  assert.deepEqual(data.cases, [{ id: "aaa", record: { status: "gap" } }, { id: "bbb", record: null }]);
  assert.deepEqual(data.suggestions, [{ swarm: "apart", run: 1, call: 1 }]);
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

test("page.html writes no markup from text and loads nothing from outside", () => {
  const html = readFileSync(new URL("../src/page.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /innerHTML|outerHTML|insertAdjacentHTML|document\.write/);
  for (const found of html.matchAll(/https?:\/\/[^\s"'`)]*/g)) assert.ok(found[0].startsWith("https://github.com/"), found[0]);
  assert.doesNotMatch(html, /["'(=]\/\/\w/);
});
