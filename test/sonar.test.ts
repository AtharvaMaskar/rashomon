import assert from "node:assert/strict";
import { test } from "node:test";
import { waitForGate } from "../src/sonar.ts";

function gate(status: (call: number) => string, sha = "head") {
  let calls = 0;
  const fake = (async (url: string) => {
    if (url.includes("project_pull_requests")) {
      return Response.json({ pullRequests: [{ key: "7", commit: { sha } }] });
    }
    const value = status(++calls);
    if (value === "DROP") throw new Error("connection dropped");
    return Response.json({ projectStatus: { status: value } });
  }) as typeof fetch;
  return waitForGate({
    projectKey: "p",
    pullRequest: 7,
    token: "t",
    headSha: "head",
    timeoutMs: 60_000,
    fetch: fake,
    sleep: async () => {},
  });
}

test("NONE forever gives UNKNOWN", async () => {
  assert.equal(await gate(() => "NONE"), "UNKNOWN");
});

test("OK for another commit is not accepted", async () => {
  assert.equal(await gate(() => "OK", "older"), "UNKNOWN");
});

test("a dropped connection then OK gives OK", async () => {
  assert.equal(await gate((call) => (call === 1 ? "DROP" : "OK")), "OK");
});

test("ERROR for the head commit is returned", async () => {
  assert.equal(await gate(() => "ERROR"), "ERROR");
});
