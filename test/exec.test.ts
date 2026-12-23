import assert from "node:assert/strict";
import { test } from "node:test";
import { exec } from "../src/exec.ts";

const options = { cwd: process.cwd(), env: {}, timeoutMs: 10_000 };
const node = (code: string, more = {}) => exec(process.execPath, ["-e", code], { ...options, ...more });

test("returns output, exit code and pid, and passes input", async () => {
  let pid = 0;
  const result = await node("process.stdin.pipe(process.stdout); process.stderr.write('e'); process.exitCode = 3", {
    input: "hello",
    onSpawn: (value: number) => (pid = value),
  });
  assert.deepEqual(result, { code: 3, stdout: "hello", stderr: "e", timedOut: false });
  assert.ok(pid > 0);
});

test("a timeout kills the whole process group", async () => {
  const result = await node(
    `const c = require("node:child_process").spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], { stdio: "inherit" });
     console.log(c.pid); setInterval(() => {}, 1000)`,
    { timeoutMs: 1000 },
  );
  assert.equal(result.timedOut, true);
  const grandchild = Number(result.stdout);
  assert.ok(grandchild > 0);
  await new Promise((resolve) => setTimeout(resolve, 200));
  assert.throws(() => process.kill(grandchild, 0));
});

test("output is capped at 5 MB", async () => {
  const result = await node("process.stdout.write('x'.repeat(6 * 1024 * 1024))");
  assert.equal(result.stdout.length, 5 * 1024 * 1024);
});

test("a missing command rejects", async () => {
  await assert.rejects(exec("/no/such/command", [], options));
});
