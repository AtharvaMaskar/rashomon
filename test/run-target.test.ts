import assert from "node:assert/strict";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createServer, type AddressInfo } from "node:net";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { runTarget } from "../src/run-target.ts";
import type { Json } from "../src/types.ts";

const modulePath = fileURLToPath(new URL("./fixtures/run-target/target.js", import.meta.url));
const run = (fn: string, input: Json = null, timeoutMs?: number) => runTarget({ modulePath, fn, input, timeoutMs });
const value = (v: Json) => ({ status: "value", value: v });

test("returns the result, with NaN, Infinity and undefined as null", async () => {
  assert.deepEqual(await run("double", { n: 21 }), value({ doubled: 42, nan: null, inf: null, missing: [null] }));
  assert.deepEqual(await run("nothing"), value(null));
});

test("a thrown error is an error result", async () => {
  assert.deepEqual(await run("fail"), { status: "error", message: "boom" });
});

test("a missing function or module is an error result", async () => {
  assert.deepEqual(await run("nope"), { status: "error", message: "nope is not an exported function" });
  const missing = await runTarget({ modulePath: `${modulePath}.missing`, fn: "double", input: null });
  assert.equal(missing.status, "error");
});

test("an infinite loop times out", async () => {
  assert.deepEqual(await run("loop", null, 1000), { status: "timeout" });
});

test("output over 1 MB is an error result", async () => {
  assert.deepEqual(await run("big", { length: 2_000_000 }), { status: "error", message: "result is larger than 1 MB" });
});

test("fake JSON on stdout is ignored", async () => {
  assert.deepEqual(await run("print"), value("real"));
});

test("the parent's environment is not visible", async (t) => {
  process.env.SECRET_FOR_TEST = "hidden";
  t.after(() => delete process.env.SECRET_FOR_TEST);
  assert.deepEqual(await run("secret"), value(null));
});

test("cannot open a TCP connection", async (t) => {
  const server = createServer((socket) => socket.end());
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  t.after(() => server.close());
  assert.deepEqual(await run("tcp", { port: (server.address() as AddressInfo).port }), value("EPERM"));
});

test("cannot write a file", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "rashomon-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "written");
  assert.deepEqual(await run("write", { path }), value("EPERM"));
  assert.equal(existsSync(path), false);
});

test("cannot read a file in the home folder", async (t) => {
  const caches = join(homedir(), "Library", "Caches");
  mkdirSync(caches, { recursive: true });
  const dir = mkdtempSync(join(caches, "rashomon-test-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const path = join(dir, "private");
  writeFileSync(path, "private");
  assert.deepEqual(await run("read", { path }), value("EPERM"));
});

test("cannot start another program", async () => {
  assert.deepEqual(await run("run"), value("EPERM"));
});
