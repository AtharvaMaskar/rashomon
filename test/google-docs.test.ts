import assert from "node:assert/strict";
import { test } from "node:test";
import { excerptsFromDoc, loadGoogleDoc } from "../src/google-docs.ts";

const id = "1AbCdEfGhIjKlMnOpQrStUvWx";
const link = `https://docs.google.com/document/d/${id}/edit?tab=t.0`;

const markdown = `Intro about refunds.

# Fees

A late fee is 1\\.5%. ![][image1]

## Refunds

Refunds take 5 days. A refund is never partial. ![x](data:image/png;base64,AAAA)

# Contact

Email us.

[image1]: <data:image/png;base64,iVBORw0KGgo=>
`;

function fake(...responses: Response[]) {
  const asked: string[] = [];
  const fetch = (async (url: string, init?: RequestInit) => {
    assert.equal(init?.redirect, "manual");
    asked.push(url);
    return responses.shift()!;
  }) as typeof globalThis.fetch;
  return { asked, fetch };
}

const redirect = (location: string) => new Response(null, { status: 307, headers: { location } });
const good = () =>
  new Response(markdown, {
    headers: { "content-type": "text/markdown", "content-disposition": "attachment; filename*=UTF-8''Fee%20rules.md" },
  });

test("loads a shared document through an allowed redirect, without its images", async () => {
  const { asked, fetch } = fake(redirect("https://doc-0s.googleusercontent.com/x"), good());
  const doc = await loadGoogleDoc(link, { fetch });
  assert.deepEqual(asked, [
    `https://docs.google.com/document/d/${id}/export?format=md`,
    "https://doc-0s.googleusercontent.com/x",
  ]);
  assert.equal(doc.title, "Fee rules");
  assert.equal(doc.url, `https://docs.google.com/document/d/${id}/edit`);
  assert.doesNotMatch(doc.markdown, /base64|image1/);
  assert.match(doc.markdown, /late fee is 1\\\.5%/);
});

test("says a private document is not shared", async () => {
  for (const response of [
    redirect("https://accounts.google.com/ServiceLogin"),
    new Response("<html></html>", { headers: { "content-type": "text/html; charset=utf-8" } }),
    new Response("", { status: 401 }),
  ]) {
    await assert.rejects(loadGoogleDoc(link, fake(response)), /not shared.*Anyone with the link/);
  }
});

test("refuses redirects elsewhere and endless ones", async () => {
  for (const location of [
    "https://example.com/x",
    "http://docs.google.com/x",
    "https://evilgoogleusercontent.com/x",
    "https://docs.google.com:8443/x",
  ]) {
    const { asked, fetch } = fake(redirect(location));
    await assert.rejects(loadGoogleDoc(link, { fetch }), /Refused a redirect/);
    assert.equal(asked.length, 1);
  }
  const { asked, fetch } = fake(...Array.from({ length: 7 }, () => redirect("/again")));
  await assert.rejects(loadGoogleDoc(link, { fetch }), /too many/);
  assert.equal(asked.length, 6);
});

test("never fetches a link that is not a Google document", async () => {
  for (const bad of [
    "not a link",
    `http://docs.google.com/document/d/${id}/edit`,
    `https://example.com/document/d/${id}/edit`,
    `https://docs.google.com.example.com/document/d/${id}/edit`,
    `https://docs.google.com/spreadsheets/d/${id}/edit`,
    "https://docs.google.com/document/d/short/edit",
  ]) {
    const { asked, fetch } = fake();
    await assert.rejects(loadGoogleDoc(bad, { fetch }), /Not a Google Docs link/);
    assert.equal(asked.length, 0);
  }
});

test("stops reading past 2 MB", async () => {
  const big = new Response("a".repeat(2 * 1024 * 1024 + 1));
  await assert.rejects(loadGoogleDoc(link, fake(big)), /larger than 2 MB/);
});

test("returns matching sections word for word, most matches first, within the limit", async () => {
  const doc = await loadGoogleDoc(link, fake(good()));
  const excerpts = excerptsFromDoc(doc, ["REFUND"]);
  assert.deepEqual(
    excerpts.map((e) => e.heading),
    ["Refunds", "Fee rules"],
  );
  for (const e of excerpts) {
    assert.ok(doc.markdown.includes(e.text));
    assert.equal(e.source, doc.url);
  }
  assert.deepEqual(excerptsFromDoc(doc, ["1.5%"]).map((e) => e.heading), ["Fees"]);
  assert.deepEqual(excerptsFromDoc(doc, ["refund"], 30).map((e) => e.heading), ["Fee rules"]);
  assert.deepEqual(excerptsFromDoc(doc, ["warranty"]), []);
  assert.deepEqual(excerptsFromDoc(doc, [""]), []);
});
